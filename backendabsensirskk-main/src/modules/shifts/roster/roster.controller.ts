import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { Roles } from '../../../common/decorators/roles.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { ParseDateParamPipe } from '../../../common/pipes/parse-date-param.pipe';
import { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';
import { RosterService } from './roster.service';
import { BulkAssignDto } from './dto/bulk-assign.dto';
import { GenerateRosterDto } from './dto/generate-roster.dto';
import { QueryRosterDto } from './dto/query-roster.dto';

@Roles('admin')
@Controller('admin/rosters')
export class RosterController {
  constructor(private readonly rosterService: RosterService) {}

  @Get()
  list(@Query() query: QueryRosterDto) {
    return this.rosterService.list(query);
  }

  @Post('bulk')
  bulkAssign(
    @Body() dto: BulkAssignDto,
    @CurrentUser() user: JwtPayload,
    @Req() req: Request,
  ) {
    return this.rosterService.bulkAssign(dto, user.sub, req.ip ?? null);
  }

  @Post('generate')
  generate(
    @Body() dto: GenerateRosterDto,
    @CurrentUser() user: JwtPayload,
    @Req() req: Request,
  ) {
    return this.rosterService.generate(dto, user.sub, req.ip ?? null);
  }

  @Delete(':employeeId/:date')
  remove(
    @Param('employeeId', ParseIntPipe) employeeId: number,
    @Param('date', ParseDateParamPipe) date: string,
    @CurrentUser() user: JwtPayload,
    @Req() req: Request,
  ) {
    return this.rosterService.remove(
      String(employeeId),
      date,
      user.sub,
      req.ip ?? null,
    );
  }
}
