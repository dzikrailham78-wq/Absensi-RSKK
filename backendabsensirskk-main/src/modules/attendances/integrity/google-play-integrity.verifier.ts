import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleAuth } from 'google-auth-library';
import {
  IntegrityVerifierPort,
  IntegrityVerifyResult,
} from './integrity-verifier-port.interface';

const ACCEPTED_VERDICTS = [
  'MEETS_DEVICE_INTEGRITY',
  'MEETS_STRONG_INTEGRITY',
  'MEETS_BASIC_INTEGRITY',
];

interface DecodeIntegrityTokenResponse {
  tokenPayloadExternal?: {
    deviceIntegrity?: {
      deviceRecognitionVerdict?: string[];
    };
  };
}

@Injectable()
export class GooglePlayIntegrityVerifier implements IntegrityVerifierPort {
  private readonly logger = new Logger(GooglePlayIntegrityVerifier.name);
  private readonly auth = new GoogleAuth({
    scopes: ['https://www.googleapis.com/auth/playintegrity'],
  });

  constructor(private readonly configService: ConfigService) {}

  async verify(token: string): Promise<IntegrityVerifyResult> {
    const packageName = this.configService.getOrThrow<string>(
      'PLAY_INTEGRITY_PACKAGE_NAME',
    );

    try {
      const client = await this.auth.getClient();
      const res = await client.request<DecodeIntegrityTokenResponse>({
        url: `https://playintegrity.googleapis.com/v1/${packageName}:decodeIntegrityToken`,
        method: 'POST',
        data: { integrity_token: token },
      });

      const verdicts =
        res.data.tokenPayloadExternal?.deviceIntegrity
          ?.deviceRecognitionVerdict ?? [];
      const verdict = verdicts[0] ?? 'UNRECOGNIZED_VERDICT';
      const failed = !verdicts.some((v) => ACCEPTED_VERDICTS.includes(v));
      return { skipped: false, failed, verdict };
    } catch (error) {
      this.logger.warn(
        `Play Integrity verification failed: ${(error as Error).message}`,
      );
      return { skipped: false, failed: true, verdict: 'VERIFY_ERROR' };
    }
  }
}
