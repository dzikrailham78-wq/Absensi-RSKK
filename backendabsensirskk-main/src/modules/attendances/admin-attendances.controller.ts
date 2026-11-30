import { Body, Controller, Get, Param, Post, Query, Req } from '@nestjs/common';
import { Request } from 'express';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { AttendancesService } from './attendances.service';
import { QueryAdminAttendancesDto } from './dto/query-admin-attendances.dto';
import { CorrectAttendanceDto } from './dto/correct-attendance.dto';
import { ReviewAttendanceDto } from './dto/review-attendance.dto';

@Roles('admin')
@Controller('admin/attendances')
export class AdminAttendancesController {
  constructor(private readonly attendancesService: AttendancesService) {}

  @Get()
  list(@Query() query: QueryAdminAttendancesDto) {
    return this.attendancesService.adminList(query);
  }

  @Post(':id/correct')
  correct(
    @Param('id') id: string,
    @Body() dto: CorrectAttendanceDto,
    @CurrentUser() user: JwtPayload,
    @Req() req: Request,
  ) {
    return this.attendancesService.correct(id, dto, user.sub, req.ip ?? null);
  }

  @Post(':id/review')
  review(
    @Param('id') id: string,
    @Body() dto: ReviewAttendanceDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.attendancesService.review(id, dto.status, user.sub);
  }
}
