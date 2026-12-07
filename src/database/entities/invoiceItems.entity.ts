import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { AbstractEntity } from './base.entity';
import { Invoice } from './invoice.entity';
import { FeeStructure } from './feeStructure.entity';

@Entity('invoice_items')
export class InvoiceItem extends AbstractEntity {
  @Column({ type: 'uuid' })
  invoice_id: string;

  @Column({ type: 'uuid' })
  fee_structure_id: string;

  @Column({ type: 'varchar', length: 255 })
  fee_category_name: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  original_amount: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  discount_amount: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  payable_amount: number;

  @ManyToOne(() => Invoice, (invoice) => invoice.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'invoice_id' })
  invoice: Invoice;

  @ManyToOne(() => FeeStructure, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'fee_structure_id' })
  fee_structure: FeeStructure;

  toPayload(): Partial<InvoiceItem> {
    return {
      id: this.id,
      invoice_id: this.invoice_id,
      fee_structure_id: this.fee_structure_id,
      fee_category_name: this.fee_category_name,
      original_amount: this.original_amount,
      discount_amount: this.discount_amount,
      payable_amount: this.payable_amount,
      created_at: this.created_at,
      updated_at: this.updated_at,
    };
  }
}
