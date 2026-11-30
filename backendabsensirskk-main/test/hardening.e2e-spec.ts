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
import helmet from 'helmet';
import sharp from 'sharp';
import { AppModule } from '../src/app.module';
import { Employee } from '../src/modules/employees/entities/employee.entity';
import { ShiftCategory } from '../src/modules/shifts/entities/shift-category.entity';
import { ShiftTemplate } from '../src/modules/shifts/entities/shift-template.entity';
import { WorkLocation } from '../src/modules/shifts/entities/work-location.entity';
import { EmployeeShift } from '../src/modules/shifts/entities/employee-shift.entity';
import { Attendance } from '../src/modules/attendances/entities/attendance.entity';
import { DailyReport } from '../src/modules/daily-reports/entities/daily-report.entity';
import { hashPassword } from '../src/modules/auth/password.util';
import { getJakartaDateString } from '../src/common/utils/jakarta-time';

const ADMIN_NIP = 'E2E-HARDEN-ADMIN';
const EMP_NIP = 'E2E-HARDEN-EMP';
const PASSWORD = 'a-strong-e2e-password-1';
const CATEGORY_NAME = 'E2E Hardening Category';
const LOCATION_NAME = 'E2E Hardening Location';
const FORBIDDEN_KEYS = [
  'password_hash',
  'passwordHash',
  'refresh_token_hash',
  'refreshTokenHash',
];

function findForbiddenKeys(value: unknown, path = '$'): string[] {
  if (Array.isArray(value)) {
    return value.flatMap((v, i) => findForbiddenKeys(v, `${path}[${i}]`));
  }
  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).flatMap(
      ([key, v]) => {
        const here = FORBIDDEN_KEYS.includes(key) ? [`${path}.${key}`] : [];
        return [...here, ...findForbiddenKeys(v, `${path}.${key}`)];
      },
    );
  }
  return [];
}

describe('Hardening / M6 (e2e)', () => {
  let app: INestApplication;
  let employeeRepository: Repository<Employee>;
  let categoryRepository: Repository<ShiftCategory>;
  let templateRepository: Repository<ShiftTemplate>;
  let locationRepository: Repository<WorkLocation>;
  let employeeShiftRepository: Repository<EmployeeShift>;
  let attendanceRepository: Repository<Attendance>;
  let dailyReportRepository: Repository<DailyReport>;
  let throttlerStorage: ThrottlerStorageService;

  let adminToken: string;
  let empToken: string;
  let empId: string;
  let categoryId: string;
  let templateId: string;
  let locationId: string;
  let today: string;

  async function login(nip: string): Promise<string> {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ nip, password: PASSWORD, deviceInfo: 'e2e' })
      .expect(200);
    return res.body.accessToken;
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.use(helmet());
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
    dailyReportRepository = moduleFixture.get(getRepositoryToken(DailyReport));
    throttlerStorage = moduleFixture.get<ThrottlerStorageService>(
      ThrottlerStorage,
      { strict: false },
    );

    const staleEmployees = await employeeRepository.find({
      where: [{ nip: ADMIN_NIP }, { nip: EMP_NIP }],
    });
    for (const stale of staleEmployees) {
      await dailyReportRepository.delete({ employeeId: stale.id });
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
    categoryId = category.id;
    const template = await templateRepository.save(
      templateRepository.create({
        categoryId,
        name: 'E2E Hardening Template',
        startTime: '00:00:00',
        endTime: '23:59:00',
        toleranceInMin: 600,
        crossesMidnight: false,
        active: true,
      }),
    );
    templateId = template.id;
    const location = await locationRepository.save(
      locationRepository.create({
        name: LOCATION_NAME,
        latitude: '-6.2000000',
        longitude: '106.8166670',
        radiusM: 100,
      }),
    );
    locationId = location.id;

    const passwordHash = await hashPassword(PASSWORD);
    await employeeRepository.insert({
      nip: ADMIN_NIP,
      name: 'E2E Hardening Admin',
      passwordHash,
      role: 'admin',
      active: true,
    });
    const emp = await employeeRepository.insert({
      nip: EMP_NIP,
      name: 'E2E Hardening Employee',
      passwordHash,
      role: 'employee',
      categoryId,
      workLocationId: locationId,
      active: true,
    });
    empId = String(emp.identifiers[0].id);

    today = getJakartaDateString(new Date());
    await employeeShiftRepository.insert({
      employeeId: empId,
      templateId,
      date: today,
    });

    for (const key of Object.keys(throttlerStorage.storage)) {
      delete throttlerStorage.storage[key];
    }

    adminToken = await login(ADMIN_NIP);
    empToken = await login(EMP_NIP);

    const photo = await sharp({
      create: {
        width: 10,
        height: 10,
        channels: 3,
        background: { r: 1, g: 2, b: 3 },
      },
    })
      .jpeg()
      .toBuffer();
    await request(app.getHttpServer())
      .post('/api/v1/attendances/check-in')
      .set('Authorization', `Bearer ${empToken}`)
      .field('latitude', '-6.2000000')
      .field('longitude', '106.8166670')
      .field('accuracyM', '10')
      .field('clientTime', new Date().toISOString())
      .field('mockLocation', 'false')
      .attach('photo', photo, 'selfie.jpg');

    await request(app.getHttpServer())
      .post('/api/v1/me/daily-reports')
      .set('Authorization', `Bearer ${empToken}`)
      .field('date', today)
      .field('content', 'Laporan kegiatan untuk hardening sweep e2e.');
  });

  afterAll(async () => {
    await app.close();
  });

  describe('helmet headers', () => {
    it('are present on both a public and an authenticated response', async () => {
      const publicRes = await request(app.getHttpServer())
        .get('/api/v1/health')
        .expect(200);
      const authRes = await request(app.getHttpServer())
        .get('/api/v1/admin/employees')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      for (const res of [publicRes, authRes]) {
        expect(res.headers['x-content-type-options']).toBe('nosniff');
        expect(res.headers['x-frame-options']).toBeDefined();
        expect(res.headers['strict-transport-security']).toBeDefined();
      }
    });
  });

  describe('body size limit', () => {
    it('rejects a JSON body over 100kb with 413', async () => {
      const oversized = 'x'.repeat(150 * 1024);
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ nip: 'whatever', password: oversized, deviceInfo: 'e2e' })
        .expect(413);
    });
  });

  describe('serialization sweep — no secret ever leaks', () => {
    function listAndDetailGets(): string[] {
      return [
        '/api/v1/admin/employees',
        `/api/v1/admin/employees/${empId}`,
        '/api/v1/admin/categories',
        `/api/v1/admin/categories/${categoryId}`,
        '/api/v1/admin/shift-templates',
        `/api/v1/admin/shift-templates/${templateId}`,
        '/api/v1/admin/work-locations',
        `/api/v1/admin/work-locations/${locationId}`,
        `/api/v1/admin/rosters?from=${today}&to=${today}`,
        '/api/v1/admin/attendances',
        `/api/v1/admin/daily-reports?date=${today}`,
      ];
    }

    it('every list/detail admin endpoint is free of password/token hashes', async () => {
      for (const path of listAndDetailGets()) {
        const res = await request(app.getHttpServer())
          .get(path)
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);
        expect([path, findForbiddenKeys(res.body)]).toEqual([path, []]);
      }
    });

    it('login response never returns a password/token hash', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ nip: EMP_NIP, password: PASSWORD, deviceInfo: 'e2e' })
        .expect(200);
      expect(findForbiddenKeys(res.body)).toEqual([]);
    });
  });

  describe('scoping matrix — employee token must never pass RolesGuard on /admin/*', () => {
    function adminRoutes(): Array<[string, string]> {
      return [
        ['get', '/api/v1/admin/employees'],
        ['get', `/api/v1/admin/employees/${empId}`],
        ['post', '/api/v1/admin/employees'],
        ['patch', `/api/v1/admin/employees/${empId}`],
        ['post', `/api/v1/admin/employees/${empId}/reset-password`],
        ['get', '/api/v1/admin/categories'],
        ['post', '/api/v1/admin/categories'],
        ['patch', `/api/v1/admin/categories/${categoryId}`],
        ['get', '/api/v1/admin/shift-templates'],
        ['post', '/api/v1/admin/shift-templates'],
        ['patch', `/api/v1/admin/shift-templates/${templateId}`],
        ['delete', `/api/v1/admin/shift-templates/${templateId}`],
        ['get', '/api/v1/admin/work-locations'],
        ['post', '/api/v1/admin/work-locations'],
        ['patch', `/api/v1/admin/work-locations/${locationId}`],
        ['get', '/api/v1/admin/rosters'],
        ['post', '/api/v1/admin/rosters/bulk'],
        ['post', '/api/v1/admin/rosters/generate'],
        ['delete', `/api/v1/admin/rosters/${empId}/${today}`],
        ['get', '/api/v1/admin/attendances'],
        ['post', '/api/v1/admin/attendances/1/correct'],
        ['get', '/api/v1/admin/daily-reports'],
      ];
    }

    it('every /admin/* route rejects an employee token with 403', async () => {
      for (const [method, path] of adminRoutes()) {
        const res = await (request(app.getHttpServer()) as any)
          [method](path)
          .set('Authorization', `Bearer ${empToken}`)
          .send({});
        expect([method, path, res.status]).toEqual([method, path, 403]);
      }
    });

    it('rejects any /admin/* route with no token at all (401, not a silent pass)', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/admin/employees')
        .expect(401);
    });
  });
});
