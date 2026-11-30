import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import sharp from 'sharp';
import { AttendancesService } from './attendances.service';
import { Attendance } from './entities/attendance.entity';
import { EmployeeShift } from '../shifts/entities/employee-shift.entity';
import { ShiftTemplate } from '../shifts/entities/shift-template.entity';
import { Employee } from '../employees/entities/employee.entity';
import { STORAGE_PORT } from '../storage/storage-port.interface';
import { AuditService } from '../audit/audit.service';
import {
  INTEGRITY_VERIFIER_PORT,
  IntegrityVerifyResult,
} from './integrity/integrity-verifier-port.interface';
import { getJakartaDateString } from '../../common/utils/jakarta-time';
import { CheckInDto } from './dto/check-in.dto';

describe('AttendancesService — integrity flags & speed anomaly', () => {
  let service: AttendancesService;
  let attendanceRepository: {
    findOne: jest.Mock;
    insert: jest.Mock;
  };
  let employeeShiftRepository: { findOne: jest.Mock };
  let employeeRepository: { findOne: jest.Mock };
  let storagePort: { upload: jest.Mock };
  let integrityVerifier: { verify: jest.Mock };
  let photoBuffer: Buffer;

  const shiftRow = {
    id: 'shift-1',
    employeeId: 'emp-1',
    date: getJakartaDateString(new Date()),
    template: {
      startTime: '00:00:00',
      endTime: '23:59:00',
      toleranceInMin: 1440,
      crossesMidnight: false,
    },
  };
  const employeeRow = {
    id: 'emp-1',
    workLocation: {
      latitude: '-6.2000000',
      longitude: '106.8166670',
      radiusM: 100,
    },
  };
  const baseDto: CheckInDto = {
    workType: 'wfo',
    latitude: -6.2,
    longitude: 106.816667,
    accuracyM: 15,
    clientTime: new Date().toISOString(),
    mockLocation: false,
  };

  beforeEach(async () => {
    photoBuffer = await sharp({
      create: {
        width: 10,
        height: 10,
        channels: 3,
        background: { r: 1, g: 2, b: 3 },
      },
    })
      .jpeg()
      .toBuffer();

    attendanceRepository = {
      findOne: jest.fn(),
      insert: jest.fn().mockResolvedValue(undefined),
    };
    employeeShiftRepository = {
      findOne: jest.fn().mockResolvedValue(shiftRow),
    };
    employeeRepository = { findOne: jest.fn().mockResolvedValue(employeeRow) };
    storagePort = {
      upload: jest.fn().mockResolvedValue('http://fake/photo.jpg'),
    };
    integrityVerifier = { verify: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [
        AttendancesService,
        {
          provide: getRepositoryToken(Attendance),
          useValue: attendanceRepository,
        },
        {
          provide: getRepositoryToken(EmployeeShift),
          useValue: employeeShiftRepository,
        },
        { provide: getRepositoryToken(Employee), useValue: employeeRepository },
        {
          provide: getRepositoryToken(ShiftTemplate),
          useValue: { find: jest.fn().mockResolvedValue([]) },
        },
        { provide: STORAGE_PORT, useValue: storagePort },
        { provide: INTEGRITY_VERIFIER_PORT, useValue: integrityVerifier },
        { provide: AuditService, useValue: { record: jest.fn() } },
      ],
    }).compile();

    service = moduleRef.get(AttendancesService);
  });

  function mockNoExistingAttendance(): void {
    attendanceRepository.findOne.mockImplementation(
      (opts: { order?: unknown }) => Promise.resolve(opts.order ? null : null),
    );
  }

  it('does not warn when a Play Integrity token comes back with a clean verdict', async () => {
    mockNoExistingAttendance();
    integrityVerifier.verify.mockResolvedValue({
      skipped: false,
      failed: false,
      verdict: 'MEETS_DEVICE_INTEGRITY',
    } satisfies IntegrityVerifyResult);

    const result = await service.checkIn(
      'emp-1',
      { ...baseDto, integrityToken: 'good-token' },
      { buffer: photoBuffer } as Express.Multer.File,
    );

    expect(result.warning).toBeUndefined();
    const insertedFlags =
      attendanceRepository.insert.mock.calls[0][0].integrityFlags;
    expect(insertedFlags).toEqual({
      integrityVerdict: 'MEETS_DEVICE_INTEGRITY',
    });
  });

  it('warns and flags integrityFailed when the verdict check fails', async () => {
    mockNoExistingAttendance();
    integrityVerifier.verify.mockResolvedValue({
      skipped: false,
      failed: true,
      verdict: 'UNRECOGNIZED_VERDICT',
    } satisfies IntegrityVerifyResult);

    const result = await service.checkIn(
      'emp-1',
      { ...baseDto, integrityToken: 'bad-token' },
      { buffer: photoBuffer } as Express.Multer.File,
    );

    expect(result.warning).toBe(true);
    const insertedFlags =
      attendanceRepository.insert.mock.calls[0][0].integrityFlags;
    expect(insertedFlags).toEqual({
      integrityFailed: true,
      integrityVerdict: 'UNRECOGNIZED_VERDICT',
    });
  });

  it('stores integritySkipped without warning when no verifier is configured (NoopVerifier behavior)', async () => {
    mockNoExistingAttendance();
    integrityVerifier.verify.mockResolvedValue({
      skipped: true,
      failed: false,
    } satisfies IntegrityVerifyResult);

    const result = await service.checkIn(
      'emp-1',
      { ...baseDto, integrityToken: 'any-token' },
      { buffer: photoBuffer } as Express.Multer.File,
    );

    expect(result.warning).toBeUndefined();
    const insertedFlags =
      attendanceRepository.insert.mock.calls[0][0].integrityFlags;
    expect(insertedFlags).toEqual({ integritySkipped: true });
  });

  it('flags speedAnomaly and warns when implied travel speed exceeds the threshold', async () => {
    const prevAttendance = {
      id: 'prev-1',
      latitude: '-6.9000000',
      longitude: '107.6000000',
      clientTime: new Date(Date.now() - 5 * 60 * 1000),
    };
    attendanceRepository.findOne.mockImplementation(
      (opts: { order?: unknown }) =>
        Promise.resolve(opts.order ? prevAttendance : null),
    );

    const result = await service.checkIn('emp-1', baseDto, {
      buffer: photoBuffer,
    } as Express.Multer.File);

    expect(result.warning).toBe(true);
    const insertedFlags =
      attendanceRepository.insert.mock.calls[0][0].integrityFlags;
    expect(insertedFlags.speedAnomaly).toEqual(
      expect.objectContaining({ prevAttendanceId: 'prev-1' }),
    );
    expect(insertedFlags.speedAnomaly.kmh).toBeGreaterThan(150);
  });

  it('produces no flags at all for a clean, non-suspicious check-in', async () => {
    mockNoExistingAttendance();

    const result = await service.checkIn('emp-1', baseDto, {
      buffer: photoBuffer,
    } as Express.Multer.File);

    expect(result.warning).toBeUndefined();
    expect(
      attendanceRepository.insert.mock.calls[0][0].integrityFlags,
    ).toBeNull();
  });
});

describe('AttendancesService — check-in window enforcement', () => {
  let service: AttendancesService;
  let attendanceRepository: { findOne: jest.Mock; insert: jest.Mock };
  let employeeShiftRepository: { findOne: jest.Mock };
  let employeeRepository: { findOne: jest.Mock };
  let photoBase64: string;

  const today = getJakartaDateString(new Date());
  const narrowShiftRow = {
    id: 'shift-narrow',
    employeeId: 'emp-1',
    date: today,
    template: {
      startTime: '09:00:00',
      endTime: '17:00:00',
      toleranceInMin: 15,
      crossesMidnight: false,
    },
  };
  const employeeRow = {
    id: 'emp-1',
    workLocation: {
      latitude: '-6.2000000',
      longitude: '106.8166670',
      radiusM: 100,
    },
  };

  beforeEach(async () => {
    const photoBuffer = await sharp({
      create: {
        width: 10,
        height: 10,
        channels: 3,
        background: { r: 1, g: 2, b: 3 },
      },
    })
      .jpeg()
      .toBuffer();
    photoBase64 = photoBuffer.toString('base64');

    attendanceRepository = {
      findOne: jest.fn().mockResolvedValue(null),
      insert: jest.fn().mockResolvedValue(undefined),
    };
    employeeShiftRepository = {
      findOne: jest.fn().mockResolvedValue(narrowShiftRow),
    };
    employeeRepository = { findOne: jest.fn().mockResolvedValue(employeeRow) };

    const moduleRef = await Test.createTestingModule({
      providers: [
        AttendancesService,
        {
          provide: getRepositoryToken(Attendance),
          useValue: attendanceRepository,
        },
        {
          provide: getRepositoryToken(EmployeeShift),
          useValue: employeeShiftRepository,
        },
        { provide: getRepositoryToken(Employee), useValue: employeeRepository },
        {
          provide: getRepositoryToken(ShiftTemplate),
          useValue: { find: jest.fn().mockResolvedValue([]) },
        },
        {
          provide: STORAGE_PORT,
          useValue: {
            upload: jest.fn().mockResolvedValue('http://fake/photo.jpg'),
          },
        },
        { provide: INTEGRITY_VERIFIER_PORT, useValue: { verify: jest.fn() } },
        { provide: AuditService, useValue: { record: jest.fn() } },
      ],
    }).compile();

    service = moduleRef.get(AttendancesService);
  });

  it('rejects a check-in far outside the shift window (via offline sync clientTime)', async () => {

    const farBeforeShift = `${today}T03:00:00+07:00`;

    const result = await service.sync('emp-1', {
      items: [
        {
          type: 'in',
          latitude: -6.2,
          longitude: 106.816667,
          accuracyM: 15,
          clientTime: farBeforeShift,
          mockLocation: false,
          workType: 'wfo',
          photoBase64,
        },
      ],
    } as Parameters<AttendancesService['sync']>[1]);

    expect(result.succeeded).toBe(0);
    expect(result.failed).toHaveLength(1);
    expect(result.failed[0].reason).toMatch(/jendela waktu check-in/i);
  });

  it('accepts a check-in inside the shift window', async () => {
    const withinWindow = `${today}T08:30:00+07:00`;

    const result = await service.sync('emp-1', {
      items: [
        {
          type: 'in',
          latitude: -6.2,
          longitude: 106.816667,
          accuracyM: 15,
          clientTime: withinWindow,
          mockLocation: false,
          workType: 'wfo',
          photoBase64,
        },
      ],
    } as Parameters<AttendancesService['sync']>[1]);

    expect(result.succeeded).toBe(1);
    expect(result.failed).toHaveLength(0);
  });
});
