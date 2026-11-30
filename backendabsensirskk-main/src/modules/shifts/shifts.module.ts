import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ShiftCategory } from './entities/shift-category.entity';
import { ShiftTemplate } from './entities/shift-template.entity';
import { WorkLocation } from './entities/work-location.entity';
import { EmployeeShift } from './entities/employee-shift.entity';
import { Employee } from '../employees/entities/employee.entity';
import { Attendance } from '../attendances/entities/attendance.entity';
import { AuditModule } from '../audit/audit.module';
import { CategoriesController } from './categories/categories.controller';
import { CategoriesService } from './categories/categories.service';
import { TemplatesController } from './templates/templates.controller';
import { TemplatesService } from './templates/templates.service';
import { LocationsController } from './locations/locations.controller';
import { LocationsService } from './locations/locations.service';
import { RosterController } from './roster/roster.controller';
import { MeShiftsController } from './roster/me-shifts.controller';
import { RosterService } from './roster/roster.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ShiftCategory,
      ShiftTemplate,
      WorkLocation,
      EmployeeShift,
      Employee,
      Attendance,
    ]),
    AuditModule,
  ],
  controllers: [
    CategoriesController,
    TemplatesController,
    LocationsController,
    RosterController,
    MeShiftsController,
  ],
  providers: [
    CategoriesService,
    TemplatesService,
    LocationsService,
    RosterService,
  ],
})
export class ShiftsModule {}
