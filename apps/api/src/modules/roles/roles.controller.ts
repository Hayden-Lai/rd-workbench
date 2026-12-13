import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { AppError } from '../../common/errors/app-error';
import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { SafeUser } from '../auth/auth.types';
import {
  CreateRoleDtoSchema,
  type CreateRoleDto,
  RoleListQuerySchema,
  type RoleListQueryDto,
  UpdateRoleDtoSchema,
  type UpdateRoleDto,
} from './roles.dto';
import { RolesService } from './roles.service';

type AuthenticatedRequest = FastifyRequest & {
  user?: SafeUser;
};

@Controller('roles')
@RequirePerm('role.manage')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  list(
    @Query(new ZodValidationPipe(RoleListQuerySchema)) query: RoleListQueryDto,
  ) {
    return this.rolesService.list(query.page, query.pageSize);
  }

  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number) {
    return this.rolesService.get(id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @Body(new ZodValidationPipe(CreateRoleDtoSchema)) dto: CreateRoleDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.rolesService.create(dto, this.getActorId(request));
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(UpdateRoleDtoSchema)) dto: UpdateRoleDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.rolesService.update(id, dto, this.getActorId(request));
  }

  @Post(':id/restore-default')
  @HttpCode(HttpStatus.OK)
  restoreDefault(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.rolesService.restoreDefault(id, this.getActorId(request));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ): Promise<void> {
    await this.rolesService.remove(id, this.getActorId(request));
  }

  private getActorId(request: AuthenticatedRequest): number {
    if (!request.user) {
      throw new AppError('AUTH_UNAUTHENTICATED');
    }
    return request.user.id;
  }
}
