import { Body, Controller, Get, Post, Query, Req } from '@nestjs/common';
import { Request } from 'express';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';
import { RosterService } from './roster.service';
import { QueryMyShiftsDto } from './dto/query-my-shifts.dto';
import { SelectShiftDto } from './dto/select-shift.dto';

@Controller('me')
export class MeShiftsController {
  constructor(private readonly rosterService: RosterService) {}

  @Get('shifts')
  myShifts(@Query() query: QueryMyShiftsDto, @CurrentUser() user: JwtPayload) {
    return this.rosterService.myShifts(user.sub, query.from, query.to);
  }

  @Get('shift-templates')
  myAvailableTemplates(@CurrentUser() user: JwtPayload) {
    return this.rosterService.myAvailableTemplates(user.sub);
  }

  @Post('shifts/select')
  selectShift(
    @Body() dto: SelectShiftDto,
    @CurrentUser() user: JwtPayload,
    @Req() req: Request,
  ) {
    return this.rosterService.selectShift(
      user.sub,
      dto.templateId,
      user.sub,
      req.ip ?? null,
    );
  }
}
