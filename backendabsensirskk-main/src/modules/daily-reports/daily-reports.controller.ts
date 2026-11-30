import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { MAX_UPLOAD_BYTES } from '../storage/image-processing.util';
import {
  DailyReportsService,
  MAX_REPORT_PHOTOS,
} from './daily-reports.service';
import { CreateDailyReportDto } from './dto/create-daily-report.dto';
import { UpdateDailyReportDto } from './dto/update-daily-report.dto';
import { QueryMyDailyReportsDto } from './dto/query-my-daily-reports.dto';

@Controller('me/daily-reports')
export class DailyReportsController {
  constructor(private readonly dailyReportsService: DailyReportsService) {}

  @Post()
  @UseInterceptors(
    FilesInterceptor('photos', MAX_REPORT_PHOTOS, {
      limits: { fileSize: MAX_UPLOAD_BYTES },
    }),
  )
  create(
    @Body() dto: CreateDailyReportDto,
    @UploadedFiles() photos: Express.Multer.File[] | undefined,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.dailyReportsService.create(user.sub, dto, photos);
  }

  @Patch(':id')
  @UseInterceptors(
    FilesInterceptor('photos', MAX_REPORT_PHOTOS, {
      limits: { fileSize: MAX_UPLOAD_BYTES },
    }),
  )
  update(
    @Param('id') id: string,
    @Body() dto: UpdateDailyReportDto,
    @UploadedFiles() photos: Express.Multer.File[] | undefined,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.dailyReportsService.update(user.sub, id, dto, photos);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<void> {
    await this.dailyReportsService.delete(user.sub, id);
  }

  @Get()
  myReports(
    @Query() query: QueryMyDailyReportsDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.dailyReportsService.myReports(user.sub, query.month);
  }
}
