import { Injectable } from '@nestjs/common';
import {
  IntegrityVerifierPort,
  IntegrityVerifyResult,
} from './integrity-verifier-port.interface';

@Injectable()
export class NoopVerifier implements IntegrityVerifierPort {
  async verify(): Promise<IntegrityVerifyResult> {
    return { skipped: true, failed: false };
  }
}
