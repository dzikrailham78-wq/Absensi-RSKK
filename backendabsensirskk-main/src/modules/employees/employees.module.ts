import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Employee } from './entities/employee.entity';
import { ShiftCategory } from '../shifts/entities/shift-category.entity';
import { WorkLocation } from '../shifts/entities/work-location.entity';
import { Role } from '../roles/entities/role.entity';
import { AuditModule } from '../audit/audit.module';
import { StorageModule } from '../storage/storage.module';
import { EmployeesController } from './employees.controller';
import { MeController } from './me.controller';
import { EmployeesService } from './employees.service';

@Module({
  imports: [
      TypeOrmModule.forFeature([Employee, ShiftCategory, WorkLocation, Role]),
    AuditModule,
    StorageModule,
  ],
  controllers: [EmployeesController, MeController],
  providers: [EmployeesService],
  exports: [TypeOrmModule],
})
export class EmployeesModule {}