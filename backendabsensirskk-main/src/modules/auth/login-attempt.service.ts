import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LoginAttempt } from './entities/login-attempt.entity';
import {
  decideAfterFailure,
  isLocked,
  remainingLockSeconds,
} from './login-attempt.logic';

@Injectable()
export class LoginAttemptService {
  constructor(
    @InjectRepository(LoginAttempt)
    private readonly loginAttemptRepository: Repository<LoginAttempt>,
  ) {}

  async getLockRemainingSeconds(nip: string): Promise<number | null> {
    const state = await this.loginAttemptRepository.findOne({ where: { nip } });
    const now = new Date();
    if (!state || !isLocked(state, now)) {
      return null;
    }
    return remainingLockSeconds(state, now);
  }

  async registerFailure(nip: string): Promise<void> {
    const now = new Date();
    const current = await this.loginAttemptRepository.findOne({
      where: { nip },
    });
    const decision = decideAfterFailure(current, now);

    await this.loginAttemptRepository.upsert(
      {
        nip,
        failedCount: decision.failedCount,
        lockedUntil: decision.lockedUntil,
      },
      { conflictPaths: ['nip'] },
    );
  }

  async registerSuccess(nip: string): Promise<void> {
    await this.loginAttemptRepository.delete({ nip });
  }
}
