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
import { hashPassword } from '../src/modules/auth/password.util';
import { getJakartaDateString } from '../src/common/utils/jakarta-time';

const PASSWORD = 'a-strong-e2e-password-1';
const EMP_A_NIP = 'E2E-ATT-A';
const EMP_B_NIP = 'E2E-ATT-B';
const CATEGORY_NAME = 'E2E Attendance Category';
const LOCATION_NAME = 'E2E Attendance Location';
const LOCATION_LAT = -6.2;
const LOCATION_LNG = 106.816667;
const FAR_LAT = -6.3;
const FAR_LNG = 106.9;

describe('Attendances (e2e)', () => {
  let app: INestApplication;
  let employeeRepository: Repository<Employee>;
  let categoryRepository: Repository<ShiftCategory>;
  let templateRepository: Repository<ShiftTemplate>;
  let locationRepository: Repository<WorkLocation>;
  let employeeShiftRepository: Repository<EmployeeShift>;
  let attendanceRepository: Repository<Attendance>;
  let throttlerStorage: ThrottlerStorageService;

  let empAId: string;
  let empBId: string;
  let empAToken: string;
  let empBToken: string;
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
        background: { r: 120, g: 130, b: 140 },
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
    locationRepository = moduleFixture.get(getRepositoryToken(WorkLocation));
    employeeShiftRepository = moduleFixture.get(
      getRepositoryToken(EmployeeShift),
    );
    attendanceRepository = moduleFixture.get(getRepositoryToken(Attendance));
    throttlerStorage = moduleFixture.get<ThrottlerStorageService>(
      ThrottlerStorage,
      {
        strict: false,
      },
    );

    const staleEmployees = await employeeRepository.find({
      where: [{ nip: EMP_A_NIP }, { nip: EMP_B_NIP }],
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
        name: 'E2E Attendance Template',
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
        latitude: LOCATION_LAT.toFixed(7),
        longitude: LOCATION_LNG.toFixed(7),
        radiusM: 100,
      }),
    );

    const passwordHash = await hashPassword(PASSWORD);
    const empA = await employeeRepository.save(
      employeeRepository.create({
        nip: EMP_A_NIP,
        name: 'E2E Attendance A',
        passwordHash,
        role: 'employee',
        categoryId: category.id,
        workLocationId: location.id,
        active: true,
      }),
    );
    const empB = await employeeRepository.save(
      employeeRepository.create({
        nip: EMP_B_NIP,
        name: 'E2E Attendance B',
        passwordHash,
        role: 'employee',
        categoryId: category.id,
        workLocationId: location.id,
        active: true,
      }),
    );
    empAId = empA.id;
    empBId = empB.id;

    const today = getJakartaDateString(new Date());
    await employeeShiftRepository.save(
      employeeShiftRepository.create({
        employeeId: empAId,
        templateId: template.id,
        date: today,
      }),
    );
    await employeeShiftRepository.save(
      employeeShiftRepository.create({
        employeeId: empBId,
        templateId: template.id,
        date: today,
      }),
    );

    for (const key of Object.keys(throttlerStorage.storage)) {
      delete throttlerStorage.storage[key];
    }

    empAToken = await login(EMP_A_NIP);
    empBToken = await login(EMP_B_NIP);
  });

  afterAll(async () => {
    for (const id of [empAId, empBId]) {
      await attendanceRepository.delete({ employeeId: id });
      await employeeShiftRepository.delete({ employeeId: id });
    }
    await employeeRepository.delete({ nip: EMP_A_NIP });
    await employeeRepository.delete({ nip: EMP_B_NIP });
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

  it('checks in successfully within radius', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/attendances/check-in')
      .set('Authorization', `Bearer ${empAToken}`)
      .field('latitude', String(LOCATION_LAT))
      .field('longitude', String(LOCATION_LNG))
      .field('accuracyM', '15')
      .field('clientTime', new Date().toISOString())
      .field('mockLocation', 'false')
      .attach('photo', photoBuffer, {
        filename: 'selfie.jpg',
        contentType: 'image/jpeg',
      })
      .expect(201);

    expect(res.body.status).toEqual(expect.stringMatching(/ontime|late/));
    expect(res.body.distanceM).toBeLessThan(10);
    expect(res.body.serverTime).toEqual(expect.any(String));
  });

  it('rejects a second check-in for the same shift with 409', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/attendances/check-in')
      .set('Authorization', `Bearer ${empAToken}`)
      .field('latitude', String(LOCATION_LAT))
      .field('longitude', String(LOCATION_LNG))
      .field('accuracyM', '15')
      .field('clientTime', new Date().toISOString())
      .field('mockLocation', 'false')
      .attach('photo', photoBuffer, {
        filename: 'selfie.jpg',
        contentType: 'image/jpeg',
      })
      .expect(409);
  });

  it('rejects check-in outside the radius without a note', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/attendances/check-in')
      .set('Authorization', `Bearer ${empBToken}`)
      .field('latitude', String(FAR_LAT))
      .field('longitude', String(FAR_LNG))
      .field('accuracyM', '15')
      .field('clientTime', new Date().toISOString())
      .field('mockLocation', 'false')
      .attach('photo', photoBuffer, {
        filename: 'selfie.jpg',
        contentType: 'image/jpeg',
      })
      .expect(400);
  });

  it('accepts check-in outside the radius when a note is provided', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/attendances/check-in')
      .set('Authorization', `Bearer ${empBToken}`)
      .field('latitude', String(FAR_LAT))
      .field('longitude', String(FAR_LNG))
      .field('accuracyM', '15')
      .field('clientTime', new Date().toISOString())
      .field('note', 'Dinas luar kota')
      .field('mockLocation', 'false')
      .attach('photo', photoBuffer, {
        filename: 'selfie.jpg',
        contentType: 'image/jpeg',
      })
      .expect(201);

    expect(res.body.status).toBe('outside_with_note');
    expect(res.body.distanceM).toBeGreaterThan(1000);
  });

  it('checks out employee A successfully', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/attendances/check-out')
      .set('Authorization', `Bearer ${empAToken}`)
      .field('latitude', String(LOCATION_LAT))
      .field('longitude', String(LOCATION_LNG))
      .field('accuracyM', '15')
      .field('clientTime', new Date().toISOString())
      .field('mockLocation', 'false')
      .attach('photo', photoBuffer, {
        filename: 'selfie.jpg',
        contentType: 'image/jpeg',
      })
      .expect(201);

    expect(res.body.status).toEqual(
      expect.stringMatching(/ontime|early_leave/),
    );
  });

  it('rejects check-out with bad GPS accuracy for employee B', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/attendances/check-out')
      .set('Authorization', `Bearer ${empBToken}`)
      .field('latitude', String(FAR_LAT))
      .field('longitude', String(FAR_LNG))
      .field('accuracyM', '150')
      .field('clientTime', new Date().toISOString())
      .field('note', 'Masih dinas luar')
      .field('mockLocation', 'false')
      .attach('photo', photoBuffer, {
        filename: 'selfie.jpg',
        contentType: 'image/jpeg',
      })
      .expect(422);
  });

  it('lists my attendances for the current month, scoped to the caller', async () => {
    const month = getJakartaDateString(new Date()).slice(0, 7);

    const resA = await request(app.getHttpServer())
      .get(`/api/v1/me/attendances?month=${month}`)
      .set('Authorization', `Bearer ${empAToken}`)
      .expect(200);

    expect(resA.body.length).toBeGreaterThanOrEqual(2); 
    expect(
      resA.body.every(
        (row: { employeeId: string }) => row.employeeId === empAId,
      ),
    ).toBe(true);

    const resB = await request(app.getHttpServer())
      .get(`/api/v1/me/attendances?month=${month}`)
      .set('Authorization', `Bearer ${empBToken}`)
      .expect(200);

    expect(
      resB.body.every(
        (row: { employeeId: string }) => row.employeeId === empBId,
      ),
    ).toBe(true);
  });
});
