import { Inject, Injectable } from '@nestjs/common';

import { AppError } from '../../common/errors/app-error';
import { Clock } from '../../common/clock/clock';
import { DbService } from '../../db/db.service';
import { AuditService } from '../audit/audit.service';
import { hashPassword, validatePasswordStrength } from '../auth/password';
import { InitRepository } from './init.repository';
import {
  seedDodTemplates,
  seedKpiRoles,
  seedNotificationTemplates,
  seedParams,
  seedRoles,
  seedSuggestionRules,
  seedWorkTypes,
} from './seeds/seed-data';

const DEMO_PASSWORD = 'Demo@123';
const INIT_HINT =
  '请在服务器上执行 pnpm --filter @rdw/api exec tsx scripts/seed-init.ts 和 scripts/create-boss.ts 完成初始化';

interface DemoUserSpec {
  username: string;
  displayName: string;
  roleCode: 'boss' | 'manager' | 'group_leader' | 'engineer' | 'sales_ops';
  isPrimary: boolean;
}

const DEMO_USERS: readonly DemoUserSpec[] = [
  { username: 'demo_boss', displayName: '张三', roleCode: 'boss', isPrimary: false },
  { username: 'demo_manager', displayName: '李四', roleCode: 'manager', isPrimary: false },
  { username: 'demo_group_leader', displayName: '王五', roleCode: 'group_leader', isPrimary: false },
  { username: 'demo_engineer', displayName: '赵六', roleCode: 'engineer', isPrimary: false },
  { username: 'demo_sales', displayName: '钱七', roleCode: 'sales_ops', isPrimary: false },
];

export interface CreatedBoss {
  id: number;
  username: string;
  displayName: string;
  mustChangePassword: boolean;
}

@Injectable()
export class InitService {
  constructor(
    @Inject(DbService) private readonly db: DbService,
    @Inject(InitRepository) private readonly initRepository: InitRepository,
    @Inject(AuditService) private readonly auditService: AuditService,
    @Inject(Clock) private readonly clock: Clock,
  ) {}

  async getStatus(): Promise<{
    initialized: boolean;
    hint?: string;
    baseline?: { version: string; appliedAt: string };
  }> {
    const completed = await this.initRepository.findInitCompleted();
    if (!completed?.initialized) {
      return { initialized: false, hint: INIT_HINT };
    }

    return {
      initialized: true,
      baseline: { version: completed.version, appliedAt: completed.appliedAt },
    };
  }

  async seedInit(): Promise<void> {
    const now = this.clock.now();

    await this.db.tx(async (q) => {
      const completed = await this.initRepository.findInitCompleted(q);
      if (completed?.initialized) {
        return;
      }

      await seedRoles(q);
      await seedWorkTypes(q);
      await seedParams(q);
      await seedKpiRoles(q);
      await seedDodTemplates(q);
      await seedNotificationTemplates(q);
      await seedSuggestionRules(q);

      await this.initRepository.insertInitCompleted(q, now);
    });
  }

  async createBoss(
    username: string,
    password: string,
    displayName: string,
  ): Promise<CreatedBoss> {
    if (!validatePasswordStrength(password)) {
      throw new AppError('VALIDATION_FAILED', '密码至少 8 位且包含字母和数字');
    }

    const now = this.clock.now();

    return this.db.tx(async (q) => {
      const completed = await this.initRepository.findInitCompleted(q);
      if (!completed?.initialized) {
        throw new AppError('RULE_INIT_REQUIRED', '系统尚未初始化');
      }

      // 先锁 boss 角色行，让并发 create-boss 串行执行，避免 TOCTOU。
      const roleId = await this.initRepository.lockRoleId(q, 'boss');
      if (roleId === null) {
        throw new AppError('INTERNAL_ERROR', '初始化数据不完整：缺少 boss 角色');
      }

      const hasBoss = await this.initRepository.hasPrimaryBoss(q);
      if (hasBoss) {
        throw new AppError('RULE_LAST_BOSS', '已存在老板用户，不能重复创建初始 BOSS');
      }

      const passwordHash = await hashPassword(password);
      const userId = await this.initRepository.insertUser(
        q,
        {
          username,
          displayName,
          passwordHash,
          mustChangePassword: true,
        },
        now,
      );

      await this.initRepository.insertUserRole(
        q,
        { userId, roleId, isPrimary: true },
        now,
      );

      await this.auditService.write(
        {
          action: 'user.create',
          targetType: 'app_user',
          targetId: String(userId),
          reason: 'create-boss',
          after: { username, displayName, mustChangePassword: true },
        },
        q,
      );

      return {
        id: userId,
        username,
        displayName,
        mustChangePassword: true,
      };
    });
  }

  async seedDemo(): Promise<void> {
    if (process.env.NODE_ENV === 'production') {
      throw new AppError('RULE_INIT_REQUIRED', '演示数据仅开发环境可用');
    }

    await this.seedInit();

    const now = this.clock.now();
    const passwordHash = await hashPassword(DEMO_PASSWORD);

    await this.db.tx(async (q) => {
      const seeded = await this.initRepository.findDemoSeeded(q);
      if (seeded) {
        return;
      }

      for (const spec of DEMO_USERS) {
        const roleId = await this.initRepository.findRoleId(q, spec.roleCode);
        if (roleId === null) {
          throw new AppError('INTERNAL_ERROR', `初始化数据不完整：缺少角色 ${spec.roleCode}`);
        }

        const userId = await this.initRepository.upsertDemoUser(
          q,
          {
            username: spec.username,
            displayName: spec.displayName,
            passwordHash,
            mustChangePassword: false,
          },
          now,
        );

        await this.initRepository.insertUserRole(
          q,
          { userId, roleId, isPrimary: spec.isPrimary },
          now,
        );
      }

      await this.initRepository.recordDemoSeeded(q, now);
    });
  }
}
