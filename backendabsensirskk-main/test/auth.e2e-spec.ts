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
import { Session } from '../src/modules/auth/entities/session.entity';
import { LoginAttempt } from '../src/modules/auth/entities/login-attempt.entity';
import { hashPassword } from '../src/modules/auth/password.util';

const TEST_NIP = 'E2E0001';
const TEST_PASSWORD = 'a-strong-e2e-password-1';

describe('Auth (e2e)', () => {
  let app: INestApplication;
  let employeeRepository: Repository<Employee>;
  let sessionRepository: Repository<Session>;
  let loginAttemptRepository: Repository<LoginAttempt>;
  let throttlerStorage: ThrottlerStorageService;
  let employeeId: string;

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
    sessionRepository = moduleFixture.get(getRepositoryToken(Session));
    loginAttemptRepository = moduleFixture.get(
      getRepositoryToken(LoginAttempt),
    );
    throttlerStorage = moduleFixture.get<ThrottlerStorageService>(
      ThrottlerStorage,
      {
        strict: false,
      },
    );

    await employeeRepository.delete({ nip: TEST_NIP });
    const passwordHash = await hashPassword(TEST_PASSWORD);
    const inserted = await employeeRepository.insert({
      nip: TEST_NIP,
      name: 'E2E Test Employee',
      passwordHash,
      role: 'employee',
      active: true,
    });
    employeeId = String(inserted.identifiers[0].id);
  });

  afterAll(async () => {
    await sessionRepository.delete({ employeeId });
    await loginAttemptRepository.delete({ nip: TEST_NIP });
    await employeeRepository.delete({ nip: TEST_NIP });
    await app.close();
  });

  beforeEach(async () => {
    await sessionRepository.delete({ employeeId });
    await loginAttemptRepository.delete({ nip: TEST_NIP });
    for (const key of Object.keys(throttlerStorage.storage)) {
      delete throttlerStorage.storage[key];
    }
  });

  it('logs in with correct credentials and never leaks the password hash', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ nip: TEST_NIP, password: TEST_PASSWORD, deviceInfo: 'deviceA' })
      .expect(200);

    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.refreshToken).toEqual(expect.any(String));
    expect(res.body.employee.nip).toBe(TEST_NIP);
    expect(res.body.employee.passwordHash).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });

  it('rejects wrong credentials with a generic message', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        nip: TEST_NIP,
        password: 'wrong-password',
        deviceInfo: 'deviceA',
      })
      .expect(401);

    expect(res.body.message).toBe('NIP atau password salah');
  });

  it('locks out after 5 failed attempts and returns 429 even for the correct password', async () => {
    for (let i = 0; i < 5; i++) {
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          nip: TEST_NIP,
          password: 'wrong-password',
          deviceInfo: 'deviceA',
        })
        .expect(401);
    }

    const locked = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ nip: TEST_NIP, password: TEST_PASSWORD, deviceInfo: 'deviceA' })
      .expect(429);

    expect(locked.body.message).toMatch(/Terlalu banyak percobaan/);
  });

  it('rotates the refresh token and rejects reuse of the old one', async () => {
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ nip: TEST_NIP, password: TEST_PASSWORD, deviceInfo: 'deviceA' })
      .expect(200);

    const oldRefreshToken = login.body.refreshToken;

    const rotated = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: oldRefreshToken })
      .expect(200);

    expect(rotated.body.refreshToken).not.toBe(oldRefreshToken);

    const reuseAttempt = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: oldRefreshToken })
      .expect(401);

    expect(reuseAttempt.body.message).toBe(
      'Sesi tidak valid, silakan login ulang',
    );

    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: rotated.body.refreshToken })
      .expect(401);
  });

  it('enforces a single active session: logging in on device B kills device A refresh token', async () => {
    const loginA = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ nip: TEST_NIP, password: TEST_PASSWORD, deviceInfo: 'deviceA' })
      .expect(200);

    const loginB = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ nip: TEST_NIP, password: TEST_PASSWORD, deviceInfo: 'deviceB' })
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: loginB.body.refreshToken })
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: loginA.body.refreshToken })
      .expect(401);
  });

  it('logout requires a valid access token and deletes the session', async () => {
    await request(app.getHttpServer()).post('/api/v1/auth/logout').expect(401);

    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ nip: TEST_NIP, password: TEST_PASSWORD, deviceInfo: 'deviceA' })
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(204);

    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: login.body.refreshToken })
      .expect(401);
  });
});
