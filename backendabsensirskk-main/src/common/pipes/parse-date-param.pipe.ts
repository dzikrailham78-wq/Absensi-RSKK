import { BadRequestException, PipeTransform } from '@nestjs/common';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export class ParseDateParamPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (
      !DATE_REGEX.test(value) ||
      Number.isNaN(new Date(`${value}T00:00:00Z`).getTime())
    ) {
      throw new BadRequestException('Format tanggal harus YYYY-MM-DD');
    }
    return value;
  }
}
