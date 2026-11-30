export const INTEGRITY_VERIFIER_PORT = Symbol('INTEGRITY_VERIFIER_PORT');

export interface IntegrityVerifyResult {
  skipped: boolean;
  failed: boolean;
  verdict?: string;
}

export interface IntegrityVerifierPort {
  verify(token: string): Promise<IntegrityVerifyResult>;
}
