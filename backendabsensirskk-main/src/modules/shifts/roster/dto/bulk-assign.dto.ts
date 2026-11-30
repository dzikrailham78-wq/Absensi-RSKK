import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsNumberString,
  ValidateNested,
} from 'class-validator';

export class BulkAssignItemDto {
  @IsNumberString()
  employeeId!: string;

  @IsNumberString()
  templateId!: string;

  @IsDateString({ strict: true })
  date!: string;
}

export class BulkAssignDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(1000)
  @ValidateNested({ each: true })
  @Type(() => BulkAssignItemDto)
  assignments!: BulkAssignItemDto[];
}
