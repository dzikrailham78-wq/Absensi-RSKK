import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Query,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { JwtService } from '@nestjs/jwt';
import { existsSync } from 'fs';
import { join } from 'path';
import { Public } from '../../common/decorators/public.decorator';

const SAFE_FILENAME = /^[a-zA-Z0-9-]+\.(jpg|jpeg|png|pdf)$/;

@Public()
@Controller('uploads')
export class UploadsController {
  private readonly uploadsDir = join(process.cwd(), 'uploads');

  constructor(private readonly jwtService: JwtService) {}

  @Get(':filename')
  async serveFile(
    @Param('filename') filename: string,
    @Query('token') queryToken: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const authHeader = req.headers.authorization;
    const headerToken = authHeader?.startsWith('Bearer ')
      ? authHeader.slice(7)
      : undefined;
    const token = headerToken || queryToken;

    if (!token) {
      throw new UnauthorizedException('Token diperlukan untuk mengakses foto ini');
    }

    try {
      await this.jwtService.verifyAsync(token);
    } catch {
      throw new UnauthorizedException('Token tidak valid atau sudah kedaluwarsa');
    }

    if (!SAFE_FILENAME.test(filename)) {
      throw new NotFoundException('File tidak ditemukan');
    }

    const filePath = join(this.uploadsDir, filename);
    if (!existsSync(filePath)) {
      throw new NotFoundException('File tidak ditemukan');
    }

    return res.sendFile(filePath);
  }
}