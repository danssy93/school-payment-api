import { Entity, Column } from 'typeorm';
import { AbstractEntity } from './base.entity';

@Entity('invoice_number_sequences')
export class InvoiceNumberSequence extends AbstractEntity {
  @Column({ type: 'varchar', length: 30, unique: true })
  prefix: string;

  @Column({ type: 'integer', default: 0 })
  current_number: number;
}
