import { Injectable, Logger } from '@nestjs/common';
import { BaseRepository } from './base.repository';
import { InvoiceItem } from '../entities';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class InvoiceItemRepository extends BaseRepository<InvoiceItem> {
  protected readonly logger = new Logger(InvoiceItemRepository.name);

  constructor(
    @InjectRepository(InvoiceItem)
    readonly invoiceItemRepository: Repository<InvoiceItem>,
  ) {
    super(invoiceItemRepository);
  }
}
