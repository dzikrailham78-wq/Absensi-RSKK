import { IsIn, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { SchedulingMode } from '../../entities/shift-category.entity';

export class CreateCategoryDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  name!: string;

  @IsIn(['fixed', 'rostered'])
  schedulingMode!: SchedulingMode;
}
