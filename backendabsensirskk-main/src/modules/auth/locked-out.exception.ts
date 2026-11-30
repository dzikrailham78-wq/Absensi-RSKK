import { HttpException, HttpStatus } from '@nestjs/common';

export class LockedOutException extends HttpException {
  constructor(remainingSeconds: number) {
    const minutes = Math.max(1, Math.ceil(remainingSeconds / 60));
    super(
      {
        statusCode: HttpStatus.TOO_MANY_REQUESTS,
        message: `Terlalu banyak percobaan, coba lagi dalam ${minutes} menit`,
        error: 'TooManyRequests',
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
