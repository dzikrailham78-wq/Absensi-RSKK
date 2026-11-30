import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { EmployeesService } from './employees.service';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateMyProfileDto } from './dto/update-my-profile.dto';
import { MAX_UPLOAD_BYTES } from '../storage/image-processing.util';

@Controller('me')
export class MeController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Get()
  profile(@CurrentUser() user: JwtPayload) {
    return this.employeesService.findOneOrThrow(user.sub);
  }

  @Patch()
  updateProfile(
    @Body() dto: UpdateMyProfileDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.employeesService.updateOwnProfile(user.sub, dto);
  }

  @Post('photo')
  @UseInterceptors(
    FileInterceptor('photo', { limits: { fileSize: MAX_UPLOAD_BYTES } }),
  )
  updatePhoto(
    @UploadedFile() photo: Express.Multer.File | undefined,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.employeesService.updateOwnPhoto(user.sub, photo);
  }

  @Delete('photo')
  removePhoto(@CurrentUser() user: JwtPayload) {
    return this.employeesService.updateOwnPhoto(user.sub, undefined);
  }

  @Patch('password')
  @HttpCode(HttpStatus.NO_CONTENT)
  async changePassword(
    @Body() dto: ChangePasswordDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<void> {
    await this.employeesService.changeOwnPassword(user.sub, dto);
  }
}