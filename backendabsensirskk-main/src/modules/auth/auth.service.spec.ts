import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AuthService } from './auth.service';
import { Employee } from '../employees/entities/employee.entity';
import { Session } from './entities/session.entity';
import { AuditService } from '../audit/audit.service';
import { LoginAttemptService } from './login-attempt.service';
import { generateRefreshToken, hashRefreshToken } from './refresh-token.util';
import { LockedOutException } from './locked-out.exception';

jest.mock('./password.util', () => ({
  verifyPassword: jest.fn().mockResolvedValue(true),
  hashPassword: jest.fn().mockResolvedValue('dummy-hash'),
}));

describe('AuthService', () => {
  let authService: AuthService;
  let sessionRepository: {
    findOne: jest.Mock;
    insert: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
    find: jest.Mock;
  };
  let employeeRepository: { findOne: jest.Mock };
  let auditService: { record: jest.Mock };
  let loginAttemptService: {
    getLockRemainingSeconds: jest.Mock;
    registerFailure: jest.Mock;
    registerSuccess: jest.Mock;
  };

  beforeEach(async () => {
    sessionRepository = {
      findOne: jest.fn(),
      insert: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      find: jest.fn(),
    };
    employeeRepository = { findOne: jest.fn() };
    auditService = { record: jest.fn() };
    loginAttemptService = {
      getLockRemainingSeconds: jest.fn().mockResolvedValue(null),
      registerFailure: jest.fn(),
      registerSuccess: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getRepositoryToken(Employee), useValue: employeeRepository },
        { provide: getRepositoryToken(Session), useValue: sessionRepository },
        { provide: LoginAttemptService, useValue: loginAttemptService },
        { provide: AuditService, useValue: auditService },
        {
          provide: JwtService,
          useValue: {
            signAsync: jest.fn().mockResolvedValue('signed.jwt.token'),
          },
        },
        {
          provide: ConfigService,
          useValue: { getOrThrow: jest.fn().mockReturnValue('test-secret') },
        },
      ],
    }).compile();

    authService = moduleRef.get(AuthService);
  });

  describe('login', () => {
    it('rejects immediately when the NIP is locked out, without touching password verification', async () => {
      loginAttemptService.getLockRemainingSeconds.mockResolvedValue(120);

      await expect(
        authService.login({ nip: 'X', password: 'y', deviceInfo: 'd' }, null),
      ).rejects.toBeInstanceOf(LockedOutException);
      expect(employeeRepository.findOne).not.toHaveBeenCalled();
    });

    it('registers a failure and throws a generic message for an unknown NIP', async () => {
      employeeRepository.findOne.mockResolvedValue(null);

      await expect(
        authService.login(
          { nip: 'GHOST', password: 'y', deviceInfo: 'd' },
          null,
        ),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(loginAttemptService.registerFailure).toHaveBeenCalledWith('GHOST');
    });

    it('creates a brand new session row on successful login instead of overwriting an existing one', async () => {
      employeeRepository.findOne.mockResolvedValue({
        id: '7',
        nip: 'X',
        role: 'employee',
        active: true,
        passwordHash: 'irrelevant-because-verifyPassword-is-mocked-below',
      });

      await authService.login({ nip: 'X', password: 'y', deviceInfo: 'deviceA' }, '127.0.0.1');

      expect(sessionRepository.insert).toHaveBeenCalledWith(
        expect.objectContaining({
          employeeId: '7',
          deviceInfo: 'deviceA',
          ip: '127.0.0.1',
        }),
      );
      expect(auditService.record).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: '7',
          action: 'session.created',
        }),
      );
    });
  });

  describe('refresh', () => {
    it('rotates the token pair on the same session row when the hash matches', async () => {
      const { token } = generateRefreshToken('7');
      sessionRepository.findOne.mockResolvedValue({
        id: '99',
        employeeId: '7',
        refreshTokenHash: hashRefreshToken(token),
        deviceInfo: 'deviceA',
        expiresAt: new Date(Date.now() + 60_000),
      });
      employeeRepository.findOne.mockResolvedValue({
        id: '7',
        role: 'employee',
        active: true,
      });

      const result = await authService.refresh(token, '127.0.0.1');

      expect(result.accessToken).toBe('signed.jwt.token');
      expect(result.refreshToken).not.toBe(token);
      expect(sessionRepository.update).toHaveBeenCalledWith(
        { id: '99' },
        expect.objectContaining({
          refreshTokenHash: expect.any(String),
        }),
      );
      expect(sessionRepository.delete).not.toHaveBeenCalled();
    });

    it('rejects and audits without touching any session when no session matches the provided hash (stale/reused token)', async () => {
      const { token: staleToken } = generateRefreshToken('7');
      sessionRepository.findOne.mockResolvedValue(null);

      await expect(
        authService.refresh(staleToken, '127.0.0.1'),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(sessionRepository.delete).not.toHaveBeenCalled();
      expect(sessionRepository.update).not.toHaveBeenCalled();
      expect(auditService.record).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: '7',
          action: 'refresh_token_stale_or_reused',
        }),
      );
    });

    it('rejects a malformed token without a valid employee id prefix', async () => {
      await expect(
        authService.refresh('not-a-real-token', null),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(sessionRepository.findOne).not.toHaveBeenCalled();
    });
  });

  describe('logout', () => {
    it('deletes only the session matching employeeId + the given refresh token hash', async () => {
      const { token } = generateRefreshToken('7');

      await authService.logout('7', token);

      expect(sessionRepository.delete).toHaveBeenCalledWith({
        employeeId: '7',
        refreshTokenHash: hashRefreshToken(token),
      });
    });
  });
});