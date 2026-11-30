import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);

  const corsOriginEnv = configService.get<string>('CORS_ORIGIN') ?? '';
  const allowedOrigins = corsOriginEnv
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.enableCors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : false,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  if (allowedOrigins.length === 0) {
    console.warn(
      '⚠️  CORS_ORIGIN kosong di .env — semua request lintas-origin akan DITOLAK. ' +
      'Isi CORS_ORIGIN dengan alamat frontend Anda, contoh: http://localhost:3000',
    );
  }

  app.setGlobalPrefix('api/v1', { exclude: ['uploads/(.*)'] });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  const port = configService.get<number>('PORT') ?? 3001;
  await app.listen(port, '0.0.0.0');
  console.log(`🚀 Server Presensi RSKK berjalan di http://localhost:${port}/api/v1`);
}
bootstrap();