import { config } from 'dotenv';
import { DataSource, DataSourceOptions } from 'typeorm';
import { ConfigService } from '@nestjs/config';

config();

export const buildDataSourceOptions = (
  env: NodeJS.ProcessEnv | ConfigService,
): DataSourceOptions => {
  const get = <T = string>(key: string): T =>
    env instanceof ConfigService
      ? (env.get<T>(key) as T)
      : (env[key] as unknown as T);

  return {
    type: 'mysql',
    host: get('DB_HOST'),
    port: Number(get('DB_PORT')),
    username: get('DB_USER'),
    password: get('DB_PASSWORD'),
    database: get('DB_NAME'),
    timezone: '+07:00',
    dateStrings: ['DATE'],
    synchronize: false,
    entities: [__dirname + '/../**/*.entity{.ts,.js}'],
    migrations: [__dirname + '/../../migrations/*{.ts,.js}'],
    migrationsTableName: 'migrations',
  };
};

export default new DataSource(buildDataSourceOptions(process.env));
