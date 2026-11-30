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
import { AppModule } from '../src/app.module';
import { Employee } from '../src/modules/employees/entities/employee.entity';
import { ShiftCategory } from '../src/modules/shifts/entities/shift-category.entity';
import { ShiftTemplate } from '../src/modules/shifts/entities/shift-template.entity';
import { EmployeeShift } from '../src/modules/shifts/entities/employee-shift.entity';
import { hashPassword } from '../src/modules/auth/password.util';

const ADMIN_NIP = 'E2E-ADMIN';
const EMP_A_NIP = 'E2E-EMP-A';
const EMP_B_NIP = 'E2E-EMP-B';
const PASSWORD = 'a-strong-e2e-password-1';

describe('Master Data + Roster (e2e)', () => {
  let app: INestApplication;
  let employeeRepository: Repository<Employee>;
  let categoryRepository: Repository<ShiftCategory>;
  let templateRepository: Repository<ShiftTemplate>;
  let employeeShiftRepository: Repository<EmployeeShift>;
  let throttlerStorage: ThrottlerStorageService;

  let adminToken: string;
  let empAToken: string;
  let empAId: string;
  let empBId: string;
  let categoryId: string;
  let templateId: string;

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
    employeeShiftRepository = moduleFixture.get(
      getRepositoryToken(EmployeeShift),
    );
    throttlerStorage = moduleFixture.get<ThrottlerStorageService>(
      ThrottlerStorage,
      {
        strict: false,
      },
    );

    const staleEmployees = await employeeRepository.find({
      where: [{ nip: ADMIN_NIP }, { nip: EMP_A_NIP }, { nip: EMP_B_NIP }],
    });
    for (const stale of staleEmployees) {
      await employeeShiftRepository.delete({ employeeId: stale.id });
    }
    for (const nip of [ADMIN_NIP, EMP_A_NIP, EMP_B_NIP]) {
      await employeeRepository.delete({ nip });
    }
    const staleCategories = await categoryRepository.find({
      where: [{ name: 'E2E Category' }, { name: 'E2E Category Empty' }],
    });
    for (const stale of staleCategories) {
      await templateRepository.delete({ categoryId: stale.id });
      await categoryRepository.delete({ id: stale.id });
    }

    const passwordHash = await hashPassword(PASSWORD);
    await employeeRepository.insert({
      nip: ADMIN_NIP,
      name: 'E2E Admin',
      passwordHash,
      role: 'admin',
      active: true,
    });
    const empA = await employeeRepository.insert({
      nip: EMP_A_NIP,
      name: 'E2E Employee A',
      passwordHash,
      role: 'employee',
      active: true,
    });
    const empB = await employeeRepository.insert({
      nip: EMP_B_NIP,
      name: 'E2E Employee B',
      passwordHash,
      role: 'employee',
      active: true,
    });
    empAId = String(empA.identifiers[0].id);
    empBId = String(empB.identifiers[0].id);

    for (const key of Object.keys(throttlerStorage.storage)) {
      delete throttlerStorage.storage[key];
    }

    adminToken = await login(ADMIN_NIP);
  });

  afterAll(async () => {
    if (templateId)
      await templateRepository
        .delete({ id: templateId })
        .catch(() => undefined);
    await employeeShiftRepository
      .delete({ employeeId: empAId })
      .catch(() => undefined);
    await employeeShiftRepository
      .delete({ employeeId: empBId })
      .catch(() => undefined);
    for (const nip of [ADMIN_NIP, EMP_A_NIP, EMP_B_NIP]) {
      await employeeRepository.delete({ nip });
    }
    if (categoryId)
      await categoryRepository
        .delete({ id: categoryId })
        .catch(() => undefined);
    await app.close();
  });

  it('admin creates a category', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/admin/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'E2E Category', schedulingMode: 'fixed' })
      .expect(201);

    categoryId = res.body.id;
    expect(res.body.name).toBe('E2E Category');
  });

  it('rejects a duplicate category name', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/admin/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'E2E Category', schedulingMode: 'fixed' })
      .expect(409);
  });

  it('admin creates a shift template for that category', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/admin/shift-templates')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        categoryId,
        name: 'E2E Pagi',
        startTime: '08:00',
        endTime: '16:00',
      })
      .expect(201);

    templateId = res.body.id;
    expect(res.body.categoryId).toBe(categoryId);
  });

  it('rejects a template where endTime < startTime without crossesMidnight', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/admin/shift-templates')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        categoryId,
        name: 'E2E Malam Invalid',
        startTime: '22:00',
        endTime: '06:00',
      })
      .expect(400);
  });

  it('assigns employee A to the category, leaves employee B unassigned', async () => {
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/employees/${empAId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ categoryId })
      .expect(200);

    empAToken = await login(EMP_A_NIP);
  });

  it('bulk assigns a roster slot to employee A', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/admin/rosters/bulk')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        assignments: [{ employeeId: empAId, templateId, date: '2026-09-01' }],
      })
      .expect(201);

    expect(res.body).toEqual({ succeeded: 1, failed: [] });
  });

  it('bulk assign reports a per-item failure for employee B (no category) without blocking', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/admin/rosters/bulk')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        assignments: [
          { employeeId: empAId, templateId, date: '2026-09-02' },
          { employeeId: empBId, templateId, date: '2026-09-02' },
        ],
      })
      .expect(201);

    expect(res.body.succeeded).toBe(1);
    expect(res.body.failed).toHaveLength(1);
    expect(res.body.failed[0].index).toBe(1);
  });

  it('employee A sees only their own shifts via /me/shifts', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/me/shifts?from=2026-09-01&to=2026-09-02')
      .set('Authorization', `Bearer ${empAToken}`)
      .expect(200);

    expect(res.body).toHaveLength(2);
    expect(
      res.body.every((s: { employeeId: string }) => s.employeeId === empAId),
    ).toBe(true);
  });

  it('employee A cannot reach admin endpoints (RolesGuard blocks)', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/admin/rosters?from=2026-09-01&to=2026-09-02')
      .set('Authorization', `Bearer ${empAToken}`)
      .expect(403);
  });

  it('deletes a roster entry', async () => {
    await request(app.getHttpServer())
      .delete(`/api/v1/admin/rosters/${empAId}/2026-09-01`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .delete(`/api/v1/admin/rosters/${empAId}/2026-09-01`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(404);
  });

  it('generate rejects a category with zero active templates', async () => {
    const emptyCategory = await request(app.getHttpServer())
      .post('/api/v1/admin/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'E2E Category Empty', schedulingMode: 'fixed' })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/admin/rosters/generate')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        categoryId: emptyCategory.body.id,
        from: '2026-09-07',
        to: '2026-09-11',
      })
      .expect(400);

    await categoryRepository.delete({ id: emptyCategory.body.id });
  });

  it('generate creates roster only on business days, skipping weekends', async () => {
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/employees/${empBId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ categoryId })
      .expect(200);

    const res = await request(app.getHttpServer())
      .post('/api/v1/admin/rosters/generate')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ categoryId, from: '2026-09-07', to: '2026-09-13' })
      .expect(201);

    expect(res.body).toEqual({
      createdCount: 10,
      skippedExistingCount: 0,
      employeeCount: 2,
      businessDayCount: 5,
    });

    const list = await request(app.getHttpServer())
      .get(
        `/api/v1/admin/rosters?categoryId=${categoryId}&from=2026-09-07&to=2026-09-13`,
      )
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const dates = new Set(list.body.map((s: { date: string }) => s.date));
    expect(dates.has('2026-09-12')).toBe(false);
    expect(dates.has('2026-09-13')).toBe(false); 
  });
});
