import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './database/database.module';
import { UserModule } from './modules/user/user.module';
import { AuthModule } from './modules/auth/auth.module';
import { ClassModule } from './modules/class/class.module';
import { StudentModule } from './modules/student/student.module';
import { SessionModule } from './modules/session/session.module';
import { AssignStaffModule } from './modules/assign_staff/bursar-class.module';
import { FeeModule } from './modules/fee/fee.module';
import { InvoiceModule } from './modules/invoice/invoice.module';
import { InvoiceController } from './module/invoice/controllers/invoice/invoice.controller';

@Module({
  imports: [
    DatabaseModule,
    UserModule,
    AuthModule,
    ClassModule,
    StudentModule,
    SessionModule,
    AssignStaffModule,
    FeeModule,
    InvoiceModule,
  ],
  controllers: [AppController, InvoiceController],
  providers: [AppService],
})
export class AppModule {}
