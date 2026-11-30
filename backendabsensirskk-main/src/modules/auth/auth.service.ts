import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Employee } from '../employees/entities/employee.entity';
import { Session } from './entities/session.entity';
import { AuditService } from '../audit/audit.service';
import { LoginAttemptService } from './login-attempt.service';
import { LoginDto } from './dto/login.dto';
import { hashPassword, verifyPassword } from './password.util';
import {
  extractEmployeeId,
  generateRefreshToken,
  hashRefreshToken,
} from './refresh-token.util';
import { LockedOutException } from './locked-out.exception';

const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const GENERIC_LOGIN_FAILURE = 'NIP atau password salah';
const GENERIC_SESSION_INVALID = 'Sesi tidak valid, silakan login ulang';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResult extends AuthTokens {
  employee: Employee;
}

@Injectable()
export class AuthService {
  private dummyHash: Promise<string> | null = null;

  constructor(
    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
    @InjectRepository(Session)
    private readonly sessionRepository: Repository<Session>,
    private readonly loginAttemptService: LoginAttemptService,
    private readonly auditService: AuditService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  private getDummyHash(): Promise<string> {
    if (!this.dummyHash) {
      this.dummyHash = hashPassword(randomPlaceholder());
    }
    return this.dummyHash;
  }

  async login(dto: LoginDto, ip: string | null): Promise<LoginResult> {
    const lockRemaining =
      await this.loginAttemptService.getLockRemainingSeconds(dto.nip);
    if (lockRemaining !== null) {
      throw new LockedOutException(lockRemaining);
    }

    const employee = await this.employeeRepository.findOne({
      where: { nip: dto.nip },
    });
    const passwordHash = employee?.passwordHash ?? (await this.getDummyHash());
    const passwordValid = await verifyPassword(passwordHash, dto.password);

    if (!employee || !employee.active || !passwordValid) {
      await this.loginAttemptService.registerFailure(dto.nip);
      throw new UnauthorizedException(GENERIC_LOGIN_FAILURE);
    }

    await this.loginAttemptService.registerSuccess(dto.nip);

    const tokens = await this.issueTokens(employee.id, employee.role);
    await this.createSession(employee.id, tokens.refreshToken, dto.deviceInfo, ip);

    await this.auditService.record({
      actorId: employee.id,
      action: 'session.created',
      entity: 'session',
      entityId: employee.id,
      after: { deviceInfo: dto.deviceInfo ?? null, ip },
      ip,
    });

    return { ...tokens, employee };
  }

  async listSessions(employeeId: string) {
    const sessions = await this.sessionRepository.find({
      where: { employeeId },
      order: { updatedAt: 'DESC' },
    });
    return sessions;
  }

  async revokeSession(employeeId: string, sessionId: string): Promise<void> {
    await this.sessionRepository.delete({ id: sessionId, employeeId });
  }

  async refresh(refreshToken: string, ip: string | null): Promise<AuthTokens> {
    const employeeId = extractEmployeeId(refreshToken);
    if (!employeeId) {
      throw new UnauthorizedException(GENERIC_SESSION_INVALID);
    }

    const providedHash = hashRefreshToken(refreshToken);
    const session = await this.sessionRepository.findOne({
      where: { employeeId, refreshTokenHash: providedHash },
    });

    if (!session) {
      await this.auditService.record({
        actorId: employeeId,
        action: 'refresh_token_stale_or_reused',
        entity: 'session',
        entityId: employeeId,
        ip,
      });
      throw new UnauthorizedException(GENERIC_SESSION_INVALID);
    }

    if (session.expiresAt.getTime() < Date.now()) {
      await this.sessionRepository.delete({ id: session.id });
      throw new UnauthorizedException(GENERIC_SESSION_INVALID);
    }

    const employee = await this.employeeRepository.findOne({
      where: { id: employeeId },
    });
    if (!employee || !employee.active) {
      await this.sessionRepository.delete({ id: session.id });
      throw new UnauthorizedException(GENERIC_SESSION_INVALID);
    }

    const tokens = await this.issueTokens(employee.id, employee.role);

    await this.rotateSession(session.id, tokens.refreshToken);

    return tokens;
  }

  async logout(employeeId: string, refreshToken: string): Promise<void> {
    const providedHash = hashRefreshToken(refreshToken);
    await this.sessionRepository.delete({
      employeeId,
      refreshTokenHash: providedHash,
    });
  }

  private async issueTokens(
    employeeId: string,
    role: Employee['role'],
  ): Promise<AuthTokens> {
    const accessToken = await this.jwtService.signAsync(
      { sub: employeeId, role },
      {
        secret: this.configService.getOrThrow<string>('JWT_SECRET'),
        expiresIn: '15m',
      },
    );
    const { token: refreshToken } = generateRefreshToken(employeeId);
    return { accessToken, refreshToken };
  }

  private async createSession(
    employeeId: string,
    refreshToken: string,
    deviceInfo: string | null,
    ip: string | null,
  ): Promise<void> {
    await this.sessionRepository.insert({
      employeeId,
      refreshTokenHash: hashRefreshToken(refreshToken),
      deviceInfo,
      ip,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
    });
  }

  private async rotateSession(
    sessionId: string,
    newRefreshToken: string,
  ): Promise<void> {
    await this.sessionRepository.update(
      { id: sessionId },
      {
        refreshTokenHash: hashRefreshToken(newRefreshToken),
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
      },
    );
  }
}

function randomPlaceholder(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}