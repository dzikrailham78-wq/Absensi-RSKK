import { IsNumberString } from 'class-validator';

export class SelectShiftDto {
  @IsNumberString()
  templateId!: string;
}
