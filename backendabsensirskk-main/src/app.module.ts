import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { envValidationSchema } from './config/env.validation';
import { typeOrmModuleOptionsFactory } from './config/typeorm-module.options';
import { HealthModule } from './modules/health/health.module';
import { EmployeesModule } from './modules/employees/employees.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { ShiftsModule } from './modules/shifts/shifts.module';
import { AttendancesModule } from './modules/attendances/attendances.module';
import { DailyReportsModule } from './modules/daily-reports/daily-reports.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { LeavesModule } from './modules/leaves/leaves.module';
import { SettingsModule } from './modules/settings/settings.module';
import { RolesModule } from './modules/roles/roles.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { JwtAuthGuard } from './modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from './modules/auth/guards/roles.guard';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: envValidationSchema,
      validationOptions: { abortEarly: false },
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: typeOrmModuleOptionsFactory,
    }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 60 }]),
    ScheduleModule.forRoot(),
    HealthModule,
    EmployeesModule,
    AuditModule,
    AuthModule,
    ShiftsModule,
    AttendancesModule,
    DailyReportsModule,
    NotificationsModule,
    LeavesModule,
    SettingsModule,
    RolesModule,
    DashboardModule,  
  ],
  providers: [
    ThrottlerGuard,
    { provide: APP_GUARD, useExisting: ThrottlerGuard },
    JwtAuthGuard,
    { provide: APP_GUARD, useExisting: JwtAuthGuard },
    RolesGuard,
    { provide: APP_GUARD, useExisting: RolesGuard },
  ],
})
export class AppModule {}
