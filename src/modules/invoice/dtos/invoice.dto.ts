import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, IsNotEmpty, IsDateString, IsEnum } from 'class-validator';
import { InvoiceStatus } from 'src/database/enums';

export class GenerateInvoiceDto {
  @ApiProperty({ example: 'uuid-of-student', required: true })
  @IsUUID('4', { message: 'student ID must be a valid UUID' })
  @IsNotEmpty({ message: 'student ID is required' })
  student_id: string;

  @ApiProperty({ example: 'uuid-of-term', required: true })
  @IsUUID('4', { message: 'term ID must be a valid UUID' })
  @IsNotEmpty({ message: 'term ID is required' })
  term_id: string;

  @ApiProperty({ example: 'uuid-of-session', required: true })
  @IsUUID('4', { message: 'session ID must be a valid UUID' })
  @IsNotEmpty({ message: 'session ID is required' })
  session_id: string;

  @ApiProperty({ example: '2024-11-30', required: true })
  @IsDateString({}, { message: 'Due date must be a valid date (YYYY-MM-DD)' })
  @IsNotEmpty({ message: 'Due date is required' })
  due_date: string;
}

export class BulkGenerateInvoiceDto {
  @ApiProperty({ example: 'uuid-of-class_arms', required: true })
  @IsUUID('4', { message: 'class_arms ID must be a valid UUID' })
  @IsNotEmpty({ message: 'class_arms ID is required' })
  class_arm_id: string;

  @ApiProperty({ example: 'uuid-of-term', required: true })
  @IsUUID('4', { message: 'term ID must be a valid UUID' })
  @IsNotEmpty({ message: 'term ID is required' })
  term_id: string;

  @ApiProperty({ example: 'uuid-of-session', required: true })
  @IsUUID('4', { message: 'session ID must be a valid UUID' })
  @IsNotEmpty({ message: 'session ID is required' })
  session_id: string;

  @ApiProperty({ example: '2024-11-30', required: true })
  @IsDateString({}, { message: 'Due date must be a valid date (YYYY-MM-DD)' })
  @IsNotEmpty({ message: 'Due date is required' })
  due_date: string;
}

export class UpdateInvoiceStatusDto {
  @IsNotEmpty({ message: 'session ID is required' })
  @IsEnum(InvoiceStatus, {
    message: `status must be one of: ${Object.values(InvoiceStatus).join(',')}`,
  })
  status: InvoiceStatus;
}
