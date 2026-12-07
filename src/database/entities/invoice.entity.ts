import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { AbstractEntity } from './base.entity';
import { InvoiceStatus } from '../enums';
import { Student } from './student.entity';
import { Term } from './term.entity';
import { AcademicSession } from './session.entity';
import { ClassArm } from './classArm.entity';
import { User } from './user.entity';
import { InvoiceItem } from './invoiceItems.entity';

@Entity('invoices')
export class Invoice extends AbstractEntity {
  @Column({ type: 'varchar', length: 50, unique: true })
  invoice_number: string;

  @Column({ type: 'uuid' })
  student_id: string;

  @Column({ type: 'uuid' })
  term_id: string;

  @Column({ type: 'uuid' })
  session_id: string;

  @Column({ type: 'uuid' })
  class_arm_id: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  total_amount: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  amount_paid: number;

  @Column({ type: 'enum', enum: InvoiceStatus, default: InvoiceStatus.UNPAID })
  status: InvoiceStatus;

  @Column({ type: 'date' })
  due_date: Date;

  @Column({ type: 'uuid' })
  generated_by: string;

  @ManyToOne(() => Student, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'student_id' })
  student: Student;

  @ManyToOne(() => Term, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'term_id' })
  term: Term;

  @ManyToOne(() => AcademicSession, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'session_id' })
  session: AcademicSession;

  @ManyToOne(() => ClassArm, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'class_arm_id' })
  class_arm: ClassArm;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'generated_by' })
  generated_by_user: User;

  @OneToMany(() => InvoiceItem, (item) => item.invoice)
  items: InvoiceItem[];

  toPayload() {
    return {
      id: this.id,
      invoice_number: this.invoice_number,
      student_id: this.student_id,
      term_id: this.term_id,
      session_id: this.session_id,
      class_arm_id: this.class_arm_id,
      total_amount: this.total_amount,
      amount_paid: this.amount_paid,
      balance: Number(this.total_amount) - Number(this.amount_paid),
      status: this.status,
      due_date: this.due_date,
      generated_by: this.generated_by,
      created_at: this.created_at,
      updated_at: this.updated_at,
      deleted_at: this.deleted_at,
    };
  }
}
