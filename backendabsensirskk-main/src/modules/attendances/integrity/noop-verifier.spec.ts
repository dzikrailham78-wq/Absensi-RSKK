import { NoopVerifier } from './noop-verifier';
import { IntegrityVerifierPort } from './integrity-verifier-port.interface';

describe('NoopVerifier', () => {
  it('always reports skipped=true, failed=false, regardless of the token', async () => {
    const verifier: IntegrityVerifierPort = new NoopVerifier();
    await expect(verifier.verify('anything')).resolves.toEqual({
      skipped: true,
      failed: false,
    });
    await expect(verifier.verify('')).resolves.toEqual({
      skipped: true,
      failed: false,
    });
  });
});
