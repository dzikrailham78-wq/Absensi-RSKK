import {
  ClassSerializerInterceptor,
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ThrottlerStorage, ThrottlerStorageService } from '@nestjs/throttler';
import { Repository } from 'typeorm';
import request from 'supertest';
import sharp from 'sharp';
import { AppModule } from '../src/app.module';
import { Employee } from '../src/modules/employees/entities/employee.entity';
import { ShiftCategory } from '../src/modules/shifts/entities/shift-category.entity';
import { ShiftTemplate } from '../src/modules/shifts/entities/shift-template.entity';
import { WorkLocation } from '../src/modules/shifts/entities/work-location.entity';
import { EmployeeShift } from '../src/modules/shifts/entities/employee-shift.entity';
import { Attendance } from '../src/modules/attendances/entities/attendance.entity';
import { AuditLog } from '../src/modules/audit/entities/audit-log.entity';
import { hashPassword } from '../src/modules/auth/password.util';
import { getJakartaDateString } from '../src/common/utils/jakarta-time';

const PASSWORD = 'a-strong-e2e-password-1';
const ADMIN_NIP = 'E2E-M4B-ADMIN';
const EMP_NIP = 'E2E-M4B-EMP';
const CATEGORY_NAME = 'E2E M4b Category';
const LOCATION_NAME = 'E2E M4b Location';
const LAT = -6.2;
const LNG = 106.816667;

describe('Attendances M4b — sync, admin flagged list, correct (e2e)', () => {
  let app: INestApplication;
  let employeeRepository: Repository<Employee>;
  let categoryRepository: Repository<ShiftCategory>;
  let templateRepository: Repository<ShiftTemplate>;
  let locationRepository: Repository<WorkLocation>;
  let employeeShiftRepository: Repository<EmployeeShift>;
  let attendanceRepository: Repository<Attendance>;
  let auditLogRepository: Repository<AuditLog>;
  let throttlerStorage: ThrottlerStorageService;

  let empId: string;
  let empToken: string;
  let adminToken: string;
  let photoBase64: string;
  let today: string;

  async function login(nip: string): Promise<string> {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ nip, password: PASSWORD, deviceInfo: 'e2e' })
      .expect(200);
    return res.body.accessToken;
  }

  beforeAll(async () => {
    const photoBuffer = await sharp({
      create: {
        width: 20,
        height: 20,
        channels: 3,
        background: { r: 90, g: 100, b: 110 },
      },
    })
      .jpeg()
      .toBuffer();
    photoBase64 = photoBuffer.toString('base64');

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalInterceptors(
      new ClassSerializerInterceptor(app.get(Reflector)),
    );
    await app.init();

    employeeRepository = moduleFixture.get(getRepositoryToken(Employee));
    categoryRepository = moduleFixture.get(getRepositoryToken(ShiftCategory));
    templateRepository = moduleFixture.get(getRepositoryToken(ShiftTemplate));
    locationRepository = moduleFixture.get(getRepositoryToken(WorkLocation));
    employeeShiftRepository = moduleFixture.get(
      getRepositoryToken(EmployeeShift),
    );
    attendanceRepository = moduleFixture.get(getRepositoryToken(Attendance));
    auditLogRepository = moduleFixture.get(getRepositoryToken(AuditLog));
    throttlerStorage = moduleFixture.get<ThrottlerStorageService>(
      ThrottlerStorage,
      {
        strict: false,
      },
    );

    const staleEmployees = await employeeRepository.find({
      where: [{ nip: ADMIN_NIP }, { nip: EMP_NIP }],
    });
    for (const stale of staleEmployees) {
      await attendanceRepository.delete({ employeeId: stale.id });
      await employeeShiftRepository.delete({ employeeId: stale.id });
      await employeeRepository.delete({ id: stale.id });
    }
    const staleCategory = await categoryRepository.findOne({
      where: { name: CATEGORY_NAME },
    });
    if (staleCategory) {
      await templateRepository.delete({ categoryId: staleCategory.id });
      await categoryRepository.delete({ id: staleCategory.id });
    }
    await locationRepository.delete({ name: LOCATION_NAME });

    const category = await categoryRepository.save(
      categoryRepository.create({
        name: CATEGORY_NAME,
        schedulingMode: 'fixed',
      }),
    );
    const template = await templateRepository.save(
      templateRepository.create({
        categoryId: category.id,
        name: 'E2E M4b Template',
        startTime: '00:00:00',
        endTime: '23:59:00',
        toleranceInMin: 600,
        crossesMidnight: false,
        active: true,
      }),
    );
    const location = await locationRepository.save(
      locationRepository.create({
        name: LOCATION_NAME,
        latitude: LAT.toFixed(7),
        longitude: LNG.toFixed(7),
        radiusM: 100,
      }),
    );

    const passwordHash = await hashPassword(PASSWORD);
    await employeeRepository.save(
      employeeRepository.create({
        nip: ADMIN_NIP,
        name: 'E2E M4b Admin',
        passwordHash,
        role: 'admin',
        active: true,
      }),
    );
    const emp = await employeeRepository.save(
      employeeRepository.create({
        nip: EMP_NIP,
        name: 'E2E M4b Employee',
        passwordHash,
        role: 'employee',
        categoryId: category.id,
        workLocationId: location.id,
        active: true,
      }),
    );
    empId = emp.id;

    today = getJakartaDateString(new Date());
    await employeeShiftRepository.save(
      employeeShiftRepository.create({
        employeeId: empId,
        templateId: template.id,
        date: today,
      }),
    );

    for (const key of Object.keys(throttlerStorage.storage)) {
      delete throttlerStorage.storage[key];
    }

    empToken = await login(EMP_NIP);
    adminToken = await login(ADMIN_NIP);
  });

  afterAll(async () => {
    await attendanceRepository.delete({ employeeId: empId });
    await employeeShiftRepository.delete({ employeeId: empId });
    await employeeRepository.delete({ nip: EMP_NIP });
    await employeeRepository.delete({ nip: ADMIN_NIP });
    const category = await categoryRepository.findOne({
      where: { name: CATEGORY_NAME },
    });
    if (category) {
      await templateRepository.delete({ categoryId: category.id });
      await categoryRepository.delete({ id: category.id });
    }
    await locationRepository.delete({ name: LOCATION_NAME });
    await app.close();
  });

  it('syncs an offline in/out pair sent out of clientTime order, flagging time drift', async () => {
    const checkInClientTime = `${today}T02:00:00.000Z`; 
    const checkOutClientTime = `${today}T08:00:00.000Z`; 

    const res = await request(app.getHttpServer())
      .post('/api/v1/attendances/sync')
      .set('Authorization', `Bearer ${empToken}`)
      .send({
        items: [
          {
            type: 'out',
            latitude: LAT,
            longitude: LNG,
            accuracyM: 15,
            clientTime: checkOutClientTime,
            mockLocation: false,
            photoBase64,
          },
          {
            type: 'in',
            latitude: LAT,
            longitude: LNG,
            accuracyM: 15,
            clientTime: checkInClientTime,
            mockLocation: false,
            photoBase64,
          },
        ],
      })
      .expect(201);

    expect(res.body).toEqual({ succeeded: 2, failed: [] });

    const rows = await attendanceRepository.find({
      where: { employeeId: empId },
      order: { clientTime: 'ASC' },
    });
    expect(rows).toHaveLength(2);
    expect(rows[0].type).toBe('in');
    expect(rows[1].type).toBe('out');
    expect(rows.every((r) => r.syncedOffline)).toBe(true);
    expect(rows.every((r) => r.integrityFlags?.timeDrift === true)).toBe(true);
    expect(rows.every((r) => r.integrityFlags?.offlineSync === true)).toBe(
      true,
    );
  });

  it('reports a partial failure for a duplicate item without discarding the batch', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/attendances/sync')
      .set('Authorization', `Bearer ${empToken}`)
      .send({
        items: [
          {
            type: 'in',
            latitude: LAT,
            longitude: LNG,
            accuracyM: 15,
            clientTime: `${today}T02:00:00.000Z`,
            mockLocation: false,
            photoBase64,
          },
        ],
      })
      .expect(201);

    expect(res.body.succeeded).toBe(0);
    expect(res.body.failed).toEqual([
      { index: 0, reason: 'Sudah check-in untuk shift ini' },
    ]);
  });

  it('lists only flagged attendances for admin, with employee details attached', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/admin/attendances?flagged=true')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(res.body.length).toBeGreaterThanOrEqual(2);
    for (const row of res.body) {
      expect(row.integrityFlags).not.toBeNull();
      expect(row.employee.nip).toBe(EMP_NIP);
      expect(row.employee.passwordHash).toBeUndefined();
    }
  });

  it('rejects the admin endpoints for a non-admin employee', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/admin/attendances')
      .set('Authorization', `Bearer ${empToken}`)
      .expect(403);
  });

  it('applies a manual correction and writes an audit log with before/after', async () => {
    const [inRow] = await attendanceRepository.find({
      where: { employeeId: empId, type: 'in' },
    });
    expect(inRow).toBeDefined();
    const originalStatus = inRow.status;

    const res = await request(app.getHttpServer())
      .post(`/api/v1/admin/attendances/${inRow.id}/correct`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'ontime', note: 'Koreksi manual e2e' })
      .expect(201);

    expect(res.body.status).toBe('ontime');
    expect(res.body.note).toBe('Koreksi manual e2e');

    const auditRows = await auditLogRepository.find({
      where: {
        entity: 'attendance',
        entityId: inRow.id,
        action: 'attendance.correct',
      },
    });
    expect(auditRows.length).toBeGreaterThanOrEqual(1);
    const latest = auditRows[auditRows.length - 1];
    expect(latest.before).toEqual(
      expect.objectContaining({ status: originalStatus }),
    );
    expect(latest.after).toEqual(expect.objectContaining({ status: 'ontime' }));
  });
});
