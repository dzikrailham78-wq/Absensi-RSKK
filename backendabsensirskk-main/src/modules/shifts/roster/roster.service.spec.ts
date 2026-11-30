import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { RosterService } from './roster.service';
import { EmployeeShift } from '../entities/employee-shift.entity';
import { Employee } from '../../employees/entities/employee.entity';
import { ShiftTemplate } from '../entities/shift-template.entity';
import { ShiftCategory } from '../entities/shift-category.entity';
import { Attendance } from '../../attendances/entities/attendance.entity';
import { AuditService } from '../../audit/audit.service';

describe('RosterService', () => {
  let rosterService: RosterService;
  let employeeShiftRepository: {
    find: jest.Mock;
    upsert: jest.Mock;
    insert: jest.Mock;
    findOne: jest.Mock;
    delete: jest.Mock;
    createQueryBuilder: jest.Mock;
  };
  let employeeRepository: { find: jest.Mock };
  let templateRepository: { find: jest.Mock };
  let categoryRepository: { findOne: jest.Mock };
  let attendanceRepository: { find: jest.Mock };
  let auditService: { record: jest.Mock };

  beforeEach(async () => {
    employeeShiftRepository = {
      find: jest.fn().mockResolvedValue([]),
      upsert: jest.fn(),
      insert: jest.fn(),
      findOne: jest.fn(),
      delete: jest.fn(),
      createQueryBuilder: jest.fn(),
    };
    employeeRepository = { find: jest.fn().mockResolvedValue([]) };
    templateRepository = { find: jest.fn().mockResolvedValue([]) };
    categoryRepository = { findOne: jest.fn() };
    attendanceRepository = { find: jest.fn().mockResolvedValue([]) };
    auditService = { record: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [
        RosterService,
        {
          provide: getRepositoryToken(EmployeeShift),
          useValue: employeeShiftRepository,
        },
        { provide: getRepositoryToken(Employee), useValue: employeeRepository },
        {
          provide: getRepositoryToken(ShiftTemplate),
          useValue: templateRepository,
        },
        {
          provide: getRepositoryToken(ShiftCategory),
          useValue: categoryRepository,
        },
        {
          provide: getRepositoryToken(Attendance),
          useValue: attendanceRepository,
        },
        { provide: AuditService, useValue: auditService },
      ],
    }).compile();

    rosterService = moduleRef.get(RosterService);
  });

  describe('generate', () => {
    it('rejects when category does not exist', async () => {
      categoryRepository.findOne.mockResolvedValue(null);

      await expect(
        rosterService.generate(
          { categoryId: '1', from: '2026-08-01', to: '2026-08-05' },
          'admin1',
          null,
        ),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('rejects when category scheduling_mode is not fixed', async () => {
      categoryRepository.findOne.mockResolvedValue({
        id: '1',
        schedulingMode: 'rostered',
      });

      await expect(
        rosterService.generate(
          { categoryId: '1', from: '2026-08-01', to: '2026-08-05' },
          'admin1',
          null,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects when the range exceeds the max generate window', async () => {
      categoryRepository.findOne.mockResolvedValue({
        id: '1',
        schedulingMode: 'fixed',
      });

      await expect(
        rosterService.generate(
          { categoryId: '1', from: '2026-01-01', to: '2026-12-31' },
          'admin1',
          null,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects when the category has zero active templates', async () => {
      categoryRepository.findOne.mockResolvedValue({
        id: '1',
        schedulingMode: 'fixed',
      });
      templateRepository.find.mockResolvedValue([]);

      await expect(
        rosterService.generate(
          { categoryId: '1', from: '2026-08-01', to: '2026-08-05' },
          'admin1',
          null,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects when the category has more than one active template', async () => {
      categoryRepository.findOne.mockResolvedValue({
        id: '1',
        schedulingMode: 'fixed',
      });
      templateRepository.find.mockResolvedValue([{ id: 't1' }, { id: 't2' }]);

      await expect(
        rosterService.generate(
          { categoryId: '1', from: '2026-08-01', to: '2026-08-05' },
          'admin1',
          null,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('skips dates that already have a roster entry and only inserts the rest', async () => {
      categoryRepository.findOne.mockResolvedValue({
        id: '1',
        schedulingMode: 'fixed',
      });
      templateRepository.find.mockResolvedValue([{ id: 't1' }]);
      employeeRepository.find.mockResolvedValue([{ id: 'e1' }, { id: 'e2' }]);
      employeeShiftRepository.find.mockResolvedValue([
        { employeeId: 'e1', date: '2026-08-03' },
      ]);

      const result = await rosterService.generate(
        { categoryId: '1', from: '2026-08-03', to: '2026-08-07' },
        'admin1',
        null,
      );

      expect(result.employeeCount).toBe(2);
      expect(result.businessDayCount).toBe(5);
      expect(result.skippedExistingCount).toBe(1);
      expect(result.createdCount).toBe(9);
      expect(employeeShiftRepository.insert).toHaveBeenCalledTimes(1);
      expect(auditService.record).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'roster.generate' }),
      );
    });
  });

  describe('bulkAssign', () => {
    it('upserts on a duplicate (employeeId, date) and reports it as a reassign in the audit log', async () => {
      employeeRepository.find.mockResolvedValue([
        { id: 'e1', active: true, categoryId: 'c1' },
      ]);
      templateRepository.find.mockResolvedValue([
        { id: 't1', active: true, categoryId: 'c1' },
      ]);
      employeeShiftRepository.find.mockResolvedValue([
        { employeeId: 'e1', date: '2026-08-01', templateId: 'old-template' },
      ]);

      const result = await rosterService.bulkAssign(
        {
          assignments: [
            { employeeId: 'e1', templateId: 't1', date: '2026-08-01' },
          ],
        },
        'admin1',
        null,
      );

      expect(result).toEqual({ succeeded: 1, failed: [] });
      expect(employeeShiftRepository.upsert).toHaveBeenCalledWith(
        { employeeId: 'e1', templateId: 't1', date: '2026-08-01' },
        { conflictPaths: ['employeeId', 'date'] },
      );
      expect(auditService.record).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'roster.reassign' }),
      );
    });

    it('reports a category mismatch as a per-item failure without blocking other items', async () => {
      employeeRepository.find.mockResolvedValue([
        { id: 'e1', active: true, categoryId: 'c1' },
      ]);
      templateRepository.find.mockResolvedValue([
        { id: 't1', active: true, categoryId: 'c2' },
      ]);
      employeeShiftRepository.find.mockResolvedValue([]);

      const result = await rosterService.bulkAssign(
        {
          assignments: [
            { employeeId: 'e1', templateId: 't1', date: '2026-08-01' },
          ],
        },
        'admin1',
        null,
      );

      expect(result.succeeded).toBe(0);
      expect(result.failed).toEqual([
        { index: 0, reason: 'Template bukan dari kategori employee ini' },
      ]);
      expect(employeeShiftRepository.upsert).not.toHaveBeenCalled();
    });
  });
});
