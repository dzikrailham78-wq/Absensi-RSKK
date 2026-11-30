import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { buildDataSourceOptions } from './typeorm.config';

export const typeOrmModuleOptionsFactory = (
  configService: ConfigService,
): TypeOrmModuleOptions => buildDataSourceOptions(configService);
