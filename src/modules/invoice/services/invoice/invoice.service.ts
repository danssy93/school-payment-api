import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import {
  AcademicSessionRepository,
  ClassArmRepository,
  FeeCategoryRepository,
  FeeStructureRepository,
  InvoiceItemRepository,
  InvoiceRepository,
  StudentRepository,
  TermRepository,
} from 'src/database/repository';
import { GenerateInvoiceDto } from '../../dtos/invoice.dto';
import { AcademicSession, Invoice, Student, Term } from 'src/database/entities';
import AppError from 'src/common/error/AppError';
import { EnrollmentService } from 'src/modules/student/services/enrollment/enrollment.service';
import { In, IsNull, QueryRunner } from 'typeorm';
import { InvoiceStatus } from 'src/database/enums';
import { DiscountType } from 'src/database/enums/fees.enum';

@Injectable()
export class InvoiceService {
  protected readonly logger = new Logger(InvoiceService.name);

  constructor(
    private readonly invoiceRepository: InvoiceRepository,
    private readonly invoiceItemRepository: InvoiceItemRepository,
    private readonly studentRepository: StudentRepository,
    private readonly termRepository: TermRepository,
    private readonly sessionRepository: AcademicSessionRepository,
    private readonly enrollmentRepository: EnrollmentService,
    private readonly classArmRepository: ClassArmRepository,
    private readonly feeStructureRepository: FeeStructureRepository,
    private readonly feeDiscountRepository: FeeCategoryRepository,
  ) {}

  async generateInvoice(
    payload: GenerateInvoiceDto,
    user_id: string,
  ): Promise<Partial<Invoice>> {
    const student = await this.studentRepository.findOne({
      id: payload.student_id,
    });

    if (!student) {
      throw new AppError('Student not found', HttpStatus.NOT_FOUND);
    }

    const term = await this.termRepository.findOne({
      id: payload.term_id,
    });

    if (!term) {
      throw new AppError('Term not found', HttpStatus.NOT_FOUND);
    }

    const session = await this.sessionRepository.findOne({
      id: payload.session_id,
    });

    if (!session) {
      throw new AppError('Session not found', HttpStatus.NOT_FOUND);
    }

    const existingInvoice = await this.invoiceRepository.findOne({
      student_id: payload.student_id,
      term_id: payload.term_id,
      session_id: payload.session_id,
    });

    if (existingInvoice) {
      throw new AppError(
        'Invoice already exists for student in this term',
        HttpStatus.CONFLICT,
      );
    }

    const dueDate = new Date(payload.due_date);
    if (isNaN(dueDate.getTime())) {
      throw new AppError('Invalid due_date format', HttpStatus.BAD_REQUEST);
    }

    const enrollment = await this.enrollmentRepository.findOne(
      {
        student_id: student.id,
        session_id: session.id,
        is_active: true,
      },
      { relations: { class_arm: true } },
    );
    if (!enrollment) {
      throw new AppError(
        'Student has no active enrollment in this session',
        HttpStatus.BAD_REQUEST,
      );
    }
    const classArm = enrollment.class_arm;

    // 5. Fee structures: whole-class fees (arm is null) + fees for this specific arm
    const structures = await this.feeStructureRepository.findMany({
      where: [
        {
          class_id: classArm.class_id,
          term_id: term.id,
          session_id: session.id,
          is_active: true,
          class_arm_id: IsNull(),
        },
        {
          class_id: classArm.class_id,
          term_id: term.id,
          session_id: session.id,
          is_active: true,
          class_arm_id: classArm.id,
        },
      ],
      relations: { fee_category: true },
    });

    // Mandatory fees only for now (see note at the bottom)
    const mandatory = structures.filter((s) => s.fee_category?.is_mandatory);
    if (!mandatory.length) {
      throw new AppError(
        'No fee structures set up for this class and term',
        HttpStatus.NOT_FOUND,
      );
    }

    // 6. Discounts for this student on these fees
    const discounts = await this.feeDiscountRepository.findMany({
      where: {
        student_id: student.id,
        fee_structure_id: In(mandatory.map((s) => s.id)),
        is_active: true,
      },
    });
    const discountMap = new Map(discounts.map((d) => [d.fee_structure_id, d]));

    // 7. Build invoice items
    const round = (n: number) => Math.round(n * 100) / 100;

    const items = mandatory.map((s) => {
      const original = Number(s.amount);
      const discount = discountMap.get(s.id);

      let discountAmount = 0;
      if (discount) {
        discountAmount =
          discount.discount_type === DiscountType.PERCENTAGE
            ? (original * Number(discount.discount_value)) / 100
            : Number(discount.discount_value);
        discountAmount = Math.min(round(discountAmount), original);
      }

      return {
        fee_structure_id: s.id,
        fee_category_name: s.fee_category.name, // snapshot
        original_amount: original,
        discount_amount: discountAmount,
        payable_amount: round(original - discountAmount),
      };
    });

    const totalAmount = round(
      items.reduce((sum, i) => sum + i.payable_amount, 0),
    );

    // 8. Create invoice + items atomically
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const invoice_number = await this.generateInvoiceNumber(
        session,
        term,
        queryRunner,
      );

      const invoice = await this.invoiceRepository.create(
        {
          invoice_number,
          student_id: student.id,
          term_id: term.id,
          session_id: session.id,
          class_arm_id: classArm.id,
          total_amount: totalAmount,
          amount_paid: 0,
          status: InvoiceStatus.UNPAID,
          due_date: dueDate,
          generated_by: user_id,
        },
        queryRunner,
      );

      await this.invoiceItemRepository.createMany(
        items.map((i) => ({ ...i, invoice_id: invoice.id })),
        queryRunner,
      );

      await queryRunner.commitTransaction();
      return invoice.toPayload();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  private async generateInvoiceNumber(
    session: AcademicSession,
    term: Term,
    queryRunner: QueryRunner,
  ): Promise<string> {
    const termLabel = { first_term: 'T1', second_term: 'T2', third_term: 'T3' }[
      term.name
    ];
    const year = new Date(session.start_date).getFullYear();
    const key = `INV/${year}/${termLabel}`;

    const result = await queryRunner.query(
      `INSERT INTO invoice_number_sequences (id, prefix, current_number)
       VALUES (uuid_generate_v4(), $1, 1)
       ON CONFLICT (prefix)
       DO UPDATE SET current_number = invoice_number_sequences.current_number + 1
       RETURNING current_number`,
      [key],
    );

    return `${key}/${String(result[0].current_number).padStart(4, '0')}`;
  }
}
