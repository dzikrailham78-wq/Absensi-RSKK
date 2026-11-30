import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Attendance } from './entities/attendance.entity';
import { EmployeeShift } from '../shifts/entities/employee-shift.entity';
import { ShiftTemplate } from '../shifts/entities/shift-template.entity';
import { Employee } from '../employees/entities/employee.entity';
import { LeaveRequest } from '../leaves/entities/leave-request.entity';
import { StorageModule } from '../storage/storage.module';
import { AuditModule } from '../audit/audit.module';
import { AttendancesController } from './attendances.controller';
import { AdminAttendancesController } from './admin-attendances.controller';
import { AttendancesService } from './attendances.service';
import { AttendancesCronService } from './attendances-cron.service';
import { INTEGRITY_VERIFIER_PORT } from './integrity/integrity-verifier-port.interface';
import { NoopVerifier } from './integrity/noop-verifier';
import { GooglePlayIntegrityVerifier } from './integrity/google-play-integrity.verifier';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Attendance,
      EmployeeShift,
      Employee,
      ShiftTemplate,
      LeaveRequest,
    ]),
    StorageModule,
    AuditModule,
    ConfigModule,
  ],
  controllers: [AttendancesController, AdminAttendancesController],
  providers: [
    AttendancesService,
    AttendancesCronService,
    NoopVerifier,
    GooglePlayIntegrityVerifier,
    {
      provide: INTEGRITY_VERIFIER_PORT,
      inject: [ConfigService, NoopVerifier, GooglePlayIntegrityVerifier],
      useFactory: (
        configService: ConfigService,
        noop: NoopVerifier,
        google: GooglePlayIntegrityVerifier,
      ) =>
        configService.get<string>('PLAY_INTEGRITY_PACKAGE_NAME') &&
        process.env.GOOGLE_APPLICATION_CREDENTIALS
          ? google
          : noop,
    },
  ],
})
export class AttendancesModule {}
