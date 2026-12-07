import { Injectable, Logger } from '@nestjs/common';
import { BaseRepository } from './base.repository';
import { Invoice } from '../entities';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class InvoiceRepository extends BaseRepository<Invoice> {
  protected readonly logger = new Logger(InvoiceRepository.name);

  constructor(
    @InjectRepository(Invoice)
    readonly invoiceRepository: Repository<Invoice>,
  ) {
    super(invoiceRepository);
  }
}
