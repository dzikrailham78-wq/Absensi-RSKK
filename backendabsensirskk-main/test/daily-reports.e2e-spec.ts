import {
  ClassSerializerInterceptor,
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import request from 'supertest';
import sharp from 'sharp';
import { AppModule } from '../src/app.module';
import { Employee } from '../src/modules/employees/entities/employee.entity';
import { ShiftCategory } from '../src/modules/shifts/entities/shift-category.entity';
import { ShiftTemplate } from '../src/modules/shifts/entities/shift-template.entity';
import { EmployeeShift } from '../src/modules/shifts/entities/employee-shift.entity';
import { DailyReport } from '../src/modules/daily-reports/entities/daily-report.entity';
import { ReminderLog } from '../src/modules/notifications/entities/reminder-log.entity';
import { hashPassword } from '../src/modules/auth/password.util';
import { getJakartaDateString } from '../src/common/utils/jakarta-time';

const ADMIN_NIP = 'E2E-DR-ADMIN';
const EMP_A_NIP = 'E2E-DR-A';
const EMP_B_NIP = 'E2E-DR-B';
const PASSWORD = 'a-strong-e2e-password-1';
const CATEGORY_NAME = 'E2E DailyReport Category';
const CONTENT = 'Menyelesaikan laporan kegiatan e2e hari ini';

describe('Daily Reports (e2e)', () => {
  let app: INestApplication;
  let employeeRepository: Repository<Employee>;
  let categoryRepository: Repository<ShiftCategory>;
  let templateRepository: Repository<ShiftTemplate>;
  let employeeShiftRepository: Repository<EmployeeShift>;
  let dailyReportRepository: Repository<DailyReport>;
  let reminderLogRepository: Repository<ReminderLog>;

  let adminToken: string;
  let empAToken: string;
  let empBToken: string;
  let empAId: string;
  let empBId: string;
  let categoryId: string;
  let today: string;
  let month: string;
  let photoBuffer: Buffer;

  async function login(nip: string): Promise<string> {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ nip, password: PASSWORD, deviceInfo: 'e2e' })
      .expect(200);
    return res.body.accessToken;
  }

  beforeAll(async () => {
    photoBuffer = await sharp({
      create: {
        width: 20,
        height: 20,
        channels: 3,
        background: { r: 10, g: 200, b: 30 },
      },
    })
      .jpeg()
      .toBuffer();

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
    dailyReportRepository = moduleFixture.get(getRepositoryToken(DailyReport));
    reminderLogRepository = moduleFixture.get(getRepositoryToken(ReminderLog));

    const staleEmployees = await employeeRepository.find({
      where: [{ nip: ADMIN_NIP }, { nip: EMP_A_NIP }, { nip: EMP_B_NIP }],
    });
    for (const stale of staleEmployees) {
      await dailyReportRepository.delete({ employeeId: stale.id });
      await reminderLogRepository.delete({ employeeId: stale.id });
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
        name: 'E2E DailyReport Template',
        startTime: '08:00:00',
        endTime: '17:00:00',
        toleranceInMin: 10,
        crossesMidnight: false,
        active: true,
      }),
    );

    const passwordHash = await hashPassword(PASSWORD);
    await employeeRepository.insert({
      nip: ADMIN_NIP,
      name: 'E2E DR Admin',
      passwordHash,
      role: 'admin',
      active: true,
    });
    const empA = await employeeRepository.insert({
      nip: EMP_A_NIP,
      name: 'E2E DR Employee A',
      passwordHash,
      role: 'employee',
      categoryId,
      active: true,
    });
    const empB = await employeeRepository.insert({
      nip: EMP_B_NIP,
      name: 'E2E DR Employee B',
      passwordHash,
      role: 'employee',
      categoryId,
      active: true,
    });
    empAId = String(empA.identifiers[0].id);
    empBId = String(empB.identifiers[0].id);

    today = getJakartaDateString(new Date());
    month = today.slice(0, 7);
    await employeeShiftRepository.insert([
      { employeeId: empAId, templateId: template.id, date: today },
      { employeeId: empBId, templateId: template.id, date: today },
    ]);

    adminToken = await login(ADMIN_NIP);
    empAToken = await login(EMP_A_NIP);
    empBToken = await login(EMP_B_NIP);
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects a future date with 400', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/me/daily-reports')
      .set('Authorization', `Bearer ${empAToken}`)
      .field('date', '2099-01-01')
      .field('content', CONTENT)
      .expect(400);
  });

  it('rejects content shorter than 10 chars with 400', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/me/daily-reports')
      .set('Authorization', `Bearer ${empAToken}`)
      .field('date', today)
      .field('content', 'pendek')
      .expect(400);
  });

  it('creates a report with a photo (happy path)', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/me/daily-reports')
      .set('Authorization', `Bearer ${empAToken}`)
      .field('date', today)
      .field('content', CONTENT)
      .attach('photos', photoBuffer, 'laporan.jpg')
      .expect(201);

    expect(res.body.date).toBe(today);
    expect(res.body.content).toBe(CONTENT);
    expect(res.body.photos).toHaveLength(1);
    expect(typeof res.body.photos[0]).toBe('string');
  });

  it('rejects a duplicate report for the same date with 409', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/me/daily-reports')
      .set('Authorization', `Bearer ${empAToken}`)
      .field('date', today)
      .field('content', CONTENT)
      .expect(409);
    expect(res.body.message).toContain('PUT');
  });

  it('edits content freely via PUT (no cutoff), keeping existing photos', async () => {
    const newContent = 'Konten laporan sudah direvisi tanpa batas waktu';
    const res = await request(app.getHttpServer())
      .put(`/api/v1/me/daily-reports/${today}`)
      .set('Authorization', `Bearer ${empAToken}`)
      .field('content', newContent)
      .expect(200);

    expect(res.body.content).toBe(newContent);
    expect(res.body.photos).toHaveLength(1);
  });

  it('replaces photos via PUT: new array supersedes the old one', async () => {
    const res = await request(app.getHttpServer())
      .put(`/api/v1/me/daily-reports/${today}`)
      .set('Authorization', `Bearer ${empAToken}`)
      .attach('photos', photoBuffer, 'a.jpg')
      .attach('photos', photoBuffer, 'b.jpg')
      .expect(200);

    expect(res.body.photos).toHaveLength(2);
  });

  it('returns 404 on PUT for a date without a report', async () => {
    await request(app.getHttpServer())
      .put('/api/v1/me/daily-reports/2020-01-01')
      .set('Authorization', `Bearer ${empAToken}`)
      .field('content', CONTENT)
      .expect(404);
  });

  it('lists own reports by month — scoped to the caller', async () => {
    const resA = await request(app.getHttpServer())
      .get(`/api/v1/me/daily-reports?month=${month}`)
      .set('Authorization', `Bearer ${empAToken}`)
      .expect(200);
    expect(resA.body).toHaveLength(1);
    expect(resA.body[0].employeeId).toBe(empAId);

    const resB = await request(app.getHttpServer())
      .get(`/api/v1/me/daily-reports?month=${month}`)
      .set('Authorization', `Bearer ${empBToken}`)
      .expect(200);
    expect(resB.body).toHaveLength(0);
  });

  it('admin list: reports + notSubmitted for rostered employees without a report', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/admin/daily-reports?date=${today}&categoryId=${categoryId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const reportEmployeeIds = res.body.reports.map(
      (r: { employee: { id: string } }) => r.employee.id,
    );
    expect(reportEmployeeIds).toContain(empAId);

    const notSubmittedIds = res.body.notSubmitted.map(
      (e: { id: string }) => e.id,
    );
    expect(notSubmittedIds).toContain(empBId);
    expect(notSubmittedIds).not.toContain(empAId);

    expect(res.body.reports[0].employee.passwordHash).toBeUndefined();
  });

  it('denies admin list to a non-admin with 403', async () => {
    await request(app.getHttpServer())
      .get(`/api/v1/admin/daily-reports?date=${today}`)
      .set('Authorization', `Bearer ${empAToken}`)
      .expect(403);
  });

  it('stores a refreshed FCM token via PATCH /me/fcm-token', async () => {
    await request(app.getHttpServer())
      .patch('/api/v1/me/fcm-token')
      .set('Authorization', `Bearer ${empAToken}`)
      .send({ token: 'e2e-fcm-token-placeholder-1234567890' })
      .expect(204);

    const empA = await employeeRepository.findOneByOrFail({ id: empAId });
    expect(empA.fcmToken).toBe('e2e-fcm-token-placeholder-1234567890');
  });
});
