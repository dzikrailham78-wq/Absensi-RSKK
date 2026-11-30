import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { Attendance } from '../attendances/entities/attendance.entity';
import { Employee } from '../employees/entities/employee.entity';
import { LeaveRequest } from '../leaves/entities/leave-request.entity';
import { DashboardQueryDto } from './dto/dashboard-query.dto';

export interface DashboardStats {
  period: {
    date: string | null;
    month: string | null;
    year: string | null;
  };
  totalAbsensi: number;
  tepatWaktu: number;
  terlambat: number;
  checkOut: number;
  pegawaiAktif: number;
  belumPulang: number;
  izinMenunggu: number;
  ratePercent: number;
  rateLabel: string;
  komposisi: {
    hadirPersen: number;
    terlambatPersen: number;
    pulangPersen: number;
  };
  generatedAt: string;
}

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Attendance)
    private readonly attendanceRepository: Repository<Attendance>,
    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
    @InjectRepository(LeaveRequest)
    private readonly leaveRepository: Repository<LeaveRequest>,
  ) {}

  async getStats(query: DashboardQueryDto): Promise<DashboardStats> {
    const qb = this.attendanceRepository
      .createQueryBuilder('attendance')
      .leftJoinAndSelect('attendance.employeeShift', 'employeeShift');

    this.applyPeriodFilter(qb, query);

    const attendances = await qb.getMany();

    const checkIns = attendances.filter((a) => a.type === 'in');
    const checkOuts = attendances.filter((a) => a.type === 'out');

    const tepatWaktu = checkIns.filter((a) => a.status === 'ontime').length;
    const terlambat = checkIns.filter((a) => a.status === 'late').length;

    const shiftIdsWithOut = new Set(checkOuts.map((a) => a.employeeShiftId));
    const belumPulang = checkIns.filter(
      (a) => !shiftIdsWithOut.has(a.employeeShiftId),
    ).length;

    const totalAbsensi = attendances.length;
    const checkOutCount = checkOuts.length;

    const [pegawaiAktif, izinMenunggu] = await Promise.all([
      this.employeeRepository.count({ where: { active: true } }),
      this.leaveRepository.count({ where: { status: 'PENDING' } }),
    ]);

    let ratePercent = 0;
    let rateLabel = 'Tepat Waktu (%)';

    if (query.date) {
      const distinctEmployeesIn = new Set(checkIns.map((a) => a.employeeId));
      const denom = Math.max(pegawaiAktif, 1);
      ratePercent = Math.round((distinctEmployeesIn.size / denom) * 100);
      rateLabel = 'Kehadiran Hari Ini';
    } else if (checkIns.length > 0) {
      ratePercent = Math.round((tepatWaktu / checkIns.length) * 100);
    }

    const hadirPersen =
      totalAbsensi > 0 ? Math.round((tepatWaktu / totalAbsensi) * 100) : 0;
    const terlambatPersen =
      totalAbsensi > 0 ? Math.round((terlambat / totalAbsensi) * 100) : 0;
    const pulangPersen =
      totalAbsensi > 0 ? Math.round((checkOutCount / totalAbsensi) * 100) : 0;

    return {
      period: {
        date: query.date ?? null,
        month: query.month ?? null,
        year: query.year ?? null,
      },
      totalAbsensi,
      tepatWaktu,
      terlambat,
      checkOut: checkOutCount,
      pegawaiAktif,
      belumPulang,
      izinMenunggu,
      ratePercent: Math.min(100, Math.max(0, ratePercent)),
      rateLabel,
      komposisi: { hadirPersen, terlambatPersen, pulangPersen },
      generatedAt: new Date().toISOString(),
    };
  }

  private applyPeriodFilter(
    qb: SelectQueryBuilder<Attendance>,
    query: DashboardQueryDto,
  ): void {
    if (query.date) {
      qb.andWhere('employeeShift.date = :date', { date: query.date });
      return;
    }
    if (query.year && query.month) {
      qb.andWhere("DATE_FORMAT(employeeShift.date, '%Y-%m') = :ym", {
        ym: `${query.year}-${String(query.month).padStart(2, '0')}`,
      });
      return;
    }
    if (query.year) {
      qb.andWhere('YEAR(employeeShift.date) = :year', {
        year: Number(query.year),
      });
      return;
    }
    if (query.month) {
      qb.andWhere('MONTH(employeeShift.date) = :month', {
        month: Number(query.month),
      });
    }
  }
}