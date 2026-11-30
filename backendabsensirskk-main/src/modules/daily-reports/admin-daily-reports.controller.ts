import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { DailyReportsService } from './daily-reports.service';
import { QueryAdminDailyReportsDto } from './dto/query-admin-daily-reports.dto';
import { RejectDailyReportDto } from './dto/reject-daily-report.dto';

@Roles('admin')
@Controller('admin/daily-reports')
export class AdminDailyReportsController {
  constructor(private readonly dailyReportsService: DailyReportsService) {}

  @Get()
  list(@Query() query: QueryAdminDailyReportsDto) {
    return this.dailyReportsService.adminList(query);
  }

  @Patch(':id/verify')
  verify(@Param('id') id: string) {
    return this.dailyReportsService.verify(id);
  }

  @Patch(':id/reject')
  reject(@Param('id') id: string, @Body() dto: RejectDailyReportDto) {
    return this.dailyReportsService.reject(id, dto);
  }
}
