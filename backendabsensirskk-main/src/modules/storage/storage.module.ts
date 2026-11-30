import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { STORAGE_PORT } from './storage-port.interface';
import { LocalDiskStorage } from './local-disk.storage';
import { CloudinaryStorage } from './cloudinary.storage';
import { UploadsController } from './uploads.controller';

@Module({
  imports: [
    ConfigModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.getOrThrow<string>('JWT_SECRET'),
      }),
    }),
  ],
  controllers: [UploadsController],
  providers: [
    LocalDiskStorage,
    CloudinaryStorage,
    {
      provide: STORAGE_PORT,
      inject: [ConfigService, LocalDiskStorage, CloudinaryStorage],
      useFactory: (
        configService: ConfigService,
        local: LocalDiskStorage,
        cloudinary: CloudinaryStorage,
      ) =>
        configService.get<string>('STORAGE_DRIVER') === 'cloudinary'
          ? cloudinary
          : local,
    },
  ],
  exports: [STORAGE_PORT],
})
export class StorageModule {}
