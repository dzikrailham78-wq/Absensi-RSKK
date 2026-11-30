import { randomBytes, createHash } from 'crypto';

export interface GeneratedRefreshToken {
  token: string;
  hash: string;
}

export function generateRefreshToken(
  employeeId: string,
): GeneratedRefreshToken {
  const secret = randomBytes(64).toString('hex');
  const token = `${employeeId}.${secret}`;
  return { token, hash: hashRefreshToken(token) };
}

export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function extractEmployeeId(token: string): string | null {
  const separatorIndex = token.indexOf('.');
  if (separatorIndex <= 0) {
    return null;
  }
  const employeeId = token.slice(0, separatorIndex);
  return /^\d+$/.test(employeeId) ? employeeId : null;
}
