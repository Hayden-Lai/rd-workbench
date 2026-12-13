import {
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  Put,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  ChangePasswordSchema,
  NotificationPrefsSchema,
  UpdateProfileSchema,
  type ChangePasswordDto,
  type NotificationPrefsDto,
  type UpdateProfileDto,
} from './profile.dto';
import { ProfileService } from './profile.service';

type AuthedRequest = FastifyRequest & { user: { id: number } };

@Controller('profile')
@RequirePerm('profile.view')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Get()
  get(@Req() request: AuthedRequest) {
    return this.profileService.getProfile(request.user.id);
  }

  @Patch()
  update(
    @Body(new ZodValidationPipe(UpdateProfileSchema)) body: UpdateProfileDto,
    @Req() request: AuthedRequest,
  ) {
    return this.profileService.updateProfile(request.user.id, body);
  }

  @Put('password')
  @HttpCode(204)
  async changePassword(
    @Body(new ZodValidationPipe(ChangePasswordSchema))
    body: ChangePasswordDto,
    @Req() request: AuthedRequest,
  ): Promise<void> {
    await this.profileService.changePassword(request.user.id, body);
  }

  @Put('notification-prefs')
  notificationPrefs(
    @Body(new ZodValidationPipe(NotificationPrefsSchema))
    body: NotificationPrefsDto,
    @Req() request: AuthedRequest,
  ) {
    return this.profileService.updateNotificationPrefs(request.user.id, body);
  }
}
