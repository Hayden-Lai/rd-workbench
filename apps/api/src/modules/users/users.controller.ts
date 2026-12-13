import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { SafeUser } from '../auth/auth.types';
import {
  CreateUserDtoSchema,
  DisableUserDtoSchema,
  type CreateUserDto,
  type DisableUserDto,
  type UpdateUserDto,
  UpdateUserDtoSchema,
  UserIdParamSchema,
  type UserListQuery,
  UserListQuerySchema,
} from './users.dto';
import { UsersService } from './users.service';

type AuthenticatedRequest = FastifyRequest & { user?: SafeUser };

@Controller('users')
@RequirePerm('user.manage')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  list(@Query(new ZodValidationPipe(UserListQuerySchema)) query: UserListQuery) {
    return this.usersService.list(query);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @Body(new ZodValidationPipe(CreateUserDtoSchema)) dto: CreateUserDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.usersService.create(dto, this.actorId(request));
  }

  @Get(':id')
  get(@Param('id', new ZodValidationPipe(UserIdParamSchema)) id: number) {
    return this.usersService.get(id);
  }

  @Patch(':id')
  update(
    @Param('id', new ZodValidationPipe(UserIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(UpdateUserDtoSchema)) dto: UpdateUserDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.usersService.update(id, dto, this.actorId(request));
  }

  @Post(':id/disable')
  @HttpCode(HttpStatus.OK)
  disable(
    @Param('id', new ZodValidationPipe(UserIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(DisableUserDtoSchema)) dto: DisableUserDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.usersService.disable(id, dto, this.actorId(request));
  }

  @Post(':id/reset-password')
  @HttpCode(HttpStatus.OK)
  resetPassword(
    @Param('id', new ZodValidationPipe(UserIdParamSchema)) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.usersService.resetPassword(id, this.actorId(request));
  }

  private actorId(request: AuthenticatedRequest): number {
    if (!request.user) {
      throw new Error('缺少当前用户');
    }
    return request.user.id;
  }
}
