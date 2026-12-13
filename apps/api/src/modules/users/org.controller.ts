import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { SafeUser } from '../auth/auth.types';
import {
  AssignUserDtoSchema,
  type AssignUserDto,
  CreateOrgUnitDtoSchema,
  type CreateOrgUnitDto,
  type UpdateOrgUnitDto,
  UpdateOrgUnitDtoSchema,
  UserIdParamSchema,
} from './users.dto';
import { OrgService } from './org.service';

type AuthenticatedRequest = FastifyRequest & { user?: SafeUser };

// 组织单元属于用户管理数据，复用 user.manage 权限（权限种子中没有独立的 org.manage）。
@Controller('org-units')
@RequirePerm('user.manage')
export class OrgController {
  constructor(private readonly orgService: OrgService) {}

  @Get()
  list() {
    return this.orgService.list();
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @Body(new ZodValidationPipe(CreateOrgUnitDtoSchema)) dto: CreateOrgUnitDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.orgService.create(dto, this.actorId(request));
  }

  @Patch(':id')
  update(
    @Param('id', new ZodValidationPipe(UserIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(UpdateOrgUnitDtoSchema)) dto: UpdateOrgUnitDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.orgService.update(id, dto, this.actorId(request));
  }

  @Post(':id/assign-user')
  @HttpCode(HttpStatus.NO_CONTENT)
  async assignUser(
    @Param('id', new ZodValidationPipe(UserIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(AssignUserDtoSchema)) dto: AssignUserDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<void> {
    await this.orgService.assignUser(id, dto, this.actorId(request));
  }

  private actorId(request: AuthenticatedRequest): number {
    if (!request.user) {
      throw new Error('缺少当前用户');
    }
    return request.user.id;
  }
}
