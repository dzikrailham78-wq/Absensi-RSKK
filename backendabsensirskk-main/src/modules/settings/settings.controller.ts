import { Controller, Get, Patch, Body } from '@nestjs/common';
import { SettingsService } from './settings.service';
import { Roles } from '../../common/decorators/roles.decorator';
import { UpdateAttendanceSettingsDto } from './dto/update-attendance-settings.dto';

@Roles('admin')
@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get('attendance')
  async getAttendanceSettings() {
    return this.settingsService.getAttendanceSettings();
  }

  @Patch('attendance')
  async updateAttendanceSettings(@Body() dto: UpdateAttendanceSettingsDto) {
    return this.settingsService.updateAttendanceSettings(dto);
  }
}