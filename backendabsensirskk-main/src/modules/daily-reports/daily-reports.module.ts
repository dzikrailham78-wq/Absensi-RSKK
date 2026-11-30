import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DailyReport } from './entities/daily-report.entity';
import { EmployeeShift } from '../shifts/entities/employee-shift.entity';
import { StorageModule } from '../storage/storage.module';
import { DailyReportsController } from './daily-reports.controller';
import { AdminDailyReportsController } from './admin-daily-reports.controller';
import { DailyReportsService } from './daily-reports.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([DailyReport, EmployeeShift]),
    StorageModule,
  ],
  controllers: [DailyReportsController, AdminDailyReportsController],
  providers: [DailyReportsService],
  exports: [TypeOrmModule],
})
export class DailyReportsModule {}
