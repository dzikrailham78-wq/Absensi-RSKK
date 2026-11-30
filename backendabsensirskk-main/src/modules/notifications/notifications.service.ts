import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Employee } from '../employees/entities/employee.entity';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
  ) {}

  async updateFcmToken(employeeId: string, token: string): Promise<void> {
    const result = await this.employeeRepository.update(
      { id: employeeId },
      { fcmToken: token },
    );
    if (result.affected === 0) {
      throw new NotFoundException('Employee tidak ditemukan');
    }
  }
}
