import { IsString, MaxLength, MinLength } from 'class-validator';

export class UpdateFcmTokenDto {
  @IsString()
  @MinLength(10)
  @MaxLength(255)
  token!: string;
}
