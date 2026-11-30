import { Body, Controller, HttpCode, HttpStatus, Patch } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { NotificationsService } from './notifications.service';
import { UpdateFcmTokenDto } from './dto/update-fcm-token.dto';

@Controller('me/fcm-token')
export class FcmTokenController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Patch()
  @HttpCode(HttpStatus.NO_CONTENT)
  async update(
    @Body() dto: UpdateFcmTokenDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<void> {
    await this.notificationsService.updateFcmToken(user.sub, dto.token);
  }
}
