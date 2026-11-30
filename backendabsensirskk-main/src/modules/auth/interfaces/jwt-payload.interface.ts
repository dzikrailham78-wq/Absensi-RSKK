import { EmployeeRole } from '../../employees/entities/employee.entity';

export interface JwtPayload {
  sub: string;
  role: EmployeeRole;
}
