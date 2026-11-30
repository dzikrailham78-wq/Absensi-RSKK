import * as Joi from 'joi';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().default(3000),

  // Database
  DB_HOST: Joi.string().required(),
  DB_PORT: Joi.number().default(3306),
  DB_USER: Joi.string().required(),
  DB_PASSWORD: Joi.string().allow('').default(''),
  DB_NAME: Joi.string().required(),

  // JWT
  JWT_SECRET: Joi.string().min(64).required(),
  JWT_EXPIRES_IN: Joi.string().default('1d'),
  REFRESH_TOKEN_SECRET: Joi.string().min(64).required(),
  REFRESH_TOKEN_EXPIRES_IN: Joi.string().default('7d'),

  // Storage
  STORAGE_DRIVER: Joi.string().valid('local', 'cloudinary').default('local'),
  UPLOAD_DIR: Joi.string().default('./uploads'),

  // Cloudinary (Opsional jika local)
  CLOUDINARY_CLOUD_NAME: Joi.string().optional().allow(''),
  CLOUDINARY_API_KEY: Joi.string().optional().allow(''),
  CLOUDINARY_API_SECRET: Joi.string().optional().allow(''),

  // Flags & Integrations
  INTEGRITY_VERIFIER: Joi.string().valid('noop', 'google_play').default('noop'),
  NOTIFICATION_DRIVER: Joi.string().valid('noop', 'fcm').default('noop'),
});