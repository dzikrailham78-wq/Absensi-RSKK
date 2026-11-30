import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { LeavesService } from './leaves.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { CreateLeaveDto } from './dto/create-leave.dto';
import { UpdateLeaveStatusDto } from './dto/update-leave-status.dto';
import { MAX_UPLOAD_BYTES } from '../storage/image-processing.util';

@Controller('leaves')
export class LeavesController {
  constructor(private readonly leavesService: LeavesService) {}

  @Get('my')
  findMine(@CurrentUser() user: JwtPayload) {
    return this.leavesService.findMine(user.sub);
  }

  @Post()
  @UseInterceptors(
    FileInterceptor('attachment', { limits: { fileSize: MAX_UPLOAD_BYTES } }),
  )
  create(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreateLeaveDto,
    @UploadedFile() attachment?: Express.Multer.File,
  ) {
    return this.leavesService.create(user.sub, dto, attachment);
  }

  @Roles('admin')
  @Get()
  findAll(@Query('nip') nip?: string) {
    return this.leavesService.findAll(nip);
  }

  @Roles('admin')
  @Patch(':id/status')
  updateStatus(@Param('id') id: string, @Body() dto: UpdateLeaveStatusDto) {
    return this.leavesService.updateStatus(id, dto.status, dto.rejectionReason);
  }

  @Roles('admin')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateLeaveStatusDto) {
    return this.leavesService.updateStatus(id, dto.status, dto.rejectionReason);
  }
}
