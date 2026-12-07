import { Module } from '@nestjs/common';
import { InvoiceService } from './services/invoice/invoice.service';
import { InvoiceController } from './controllers/invoice/invoice.controller';
import {
  InvoiceItemRepository,
  InvoiceRepository,
} from 'src/database/repository';

@Module({
  providers: [InvoiceService, InvoiceRepository, InvoiceItemRepository],
  controllers: [InvoiceController],
})
export class InvoiceModule {}
