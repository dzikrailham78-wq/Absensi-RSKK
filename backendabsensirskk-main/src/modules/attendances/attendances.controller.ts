import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { AttendancesService } from './attendances.service';
import { CheckInDto } from './dto/check-in.dto';
import { CheckOutDto } from './dto/check-out.dto';
import { QueryMyAttendancesDto } from './dto/query-my-attendances.dto';
import { SyncAttendanceDto } from './dto/sync-attendance.dto';
import { MAX_UPLOAD_BYTES } from '../storage/image-processing.util';

@Controller()
export class AttendancesController {
  constructor(private readonly attendancesService: AttendancesService) {}

  @Post('attendances/check-in')
  @UseInterceptors(
    FileInterceptor('photo', { limits: { fileSize: MAX_UPLOAD_BYTES } }),
  )
  checkIn(
    @Body() dto: CheckInDto,
    @UploadedFile() photo: Express.Multer.File | undefined,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.attendancesService.checkIn(user.sub, dto, photo);
  }

  @Post('attendances/check-out')
  @UseInterceptors(
    FileInterceptor('photo', { limits: { fileSize: MAX_UPLOAD_BYTES } }),
  )
  checkOut(
    @Body() dto: CheckOutDto,
    @UploadedFile() photo: Express.Multer.File | undefined,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.attendancesService.checkOut(user.sub, dto, photo);
  }

  @Post('attendances/sync')
  sync(@Body() dto: SyncAttendanceDto, @CurrentUser() user: JwtPayload) {
    return this.attendancesService.sync(user.sub, dto);
  }

  @Get('me/attendances')
  myAttendances(
    @Query() query: QueryMyAttendancesDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.attendancesService.myAttendances(user.sub, query.month);
  }

  @Get('me/work-location')
  myWorkLocation(@CurrentUser() user: JwtPayload) {
    return this.attendancesService.myWorkLocation(user.sub);
  }

  @Get('me/attendances/summary')
  mySummary(
    @Query() query: QueryMyAttendancesDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.attendancesService.mySummary(user.sub, query.month);
  }
}