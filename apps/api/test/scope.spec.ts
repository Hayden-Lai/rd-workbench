import {
  Controller,
  Get,
  Inject,
  Injectable,
  Module,
} from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import {
  DiscoveryModule,
  DiscoveryService,
  Reflector,
} from '@nestjs/core';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import {
  IS_PUBLIC_METADATA_KEY,
  Public,
  RequirePerm,
  REQUIRED_PERMISSIONS_METADATA_KEY,
} from '../src/common/decorators/require-perm.decorator';
import { AppError } from '../src/common/errors/app-error';
import {
  assertNotSelfReview,
  buildScopeClause,
  type ScopeColumns,
  type ScopeContext,
} from '../src/modules/rbac/scope';

@Controller('require-example')
class RequireExampleController {
  @RequirePerm('task.accept')
  @Get('ok')
  async ok(): Promise<{ ok: boolean }> {
    return { ok: true };
  }
}

@Controller('public-example')
class PublicExampleController {
  @Public()
  @Get('ok')
  async ok(): Promise<{ ok: boolean }> {
    return { ok: true };
  }
}

@Controller('unguarded-fixture')
class UnguardedFixtureController {
  @Get('bad')
  async bad(): Promise<{ ok: boolean }> {
    return { ok: true };
  }
}

const SCOPE_PROBE_COLUMNS = 'SCOPE_PROBE_COLUMNS';

@Controller()
class ScopeProbeController {
  constructor(
    @Inject(SCOPE_PROBE_COLUMNS)
    private readonly columns: ScopeColumns,
  ) {}

  build(ctx: ScopeContext): ReturnType<typeof buildScopeClause> {
    return buildScopeClause(ctx, this.columns);
  }
}

@Injectable()
class SelfReviewProbeService {
  review(
    actorId: number,
    taskOwnerId: number,
    opts?: Parameters<typeof assertNotSelfReview>[2],
  ): void {
    assertNotSelfReview(actorId, taskOwnerId, opts);
  }
}

@Module({
  imports: [DiscoveryModule],
  controllers: [
    RequireExampleController,
    PublicExampleController,
    ScopeProbeController,
  ],
  providers: [
    {
      provide: SCOPE_PROBE_COLUMNS,
      useValue: {
        ownerCol: 't.owner_id',
        groupCol: 't.group_id',
        teamCol: 't.team_id',
      } satisfies ScopeColumns,
    },
    SelfReviewProbeService,
  ],
})
class ScopeTestModule {}

interface UnguardedRoute {
  controller: string;
  method: string;
}

type RouteHandler = (...args: never[]) => unknown;

function isRouteHandler(value: unknown): value is RouteHandler {
  return typeof value === 'function';
}

function findUnguardedRoutes(
  discovery: DiscoveryService,
  reflector: Reflector,
): UnguardedRoute[] {
  const missing: UnguardedRoute[] = [];

  for (const wrapper of discovery.getControllers()) {
    const { instance, metatype } = wrapper;
    if (!instance || !metatype) {
      continue;
    }

    const prototype = Object.getPrototypeOf(instance) as Record<string, unknown>;
    for (const methodName of Object.getOwnPropertyNames(prototype)) {
      if (methodName === 'constructor') {
        continue;
      }

      const handler = prototype[methodName];
      if (!isRouteHandler(handler)) {
        continue;
      }

      const path = reflector.get<unknown>(PATH_METADATA, handler);
      const method = reflector.get<unknown>(METHOD_METADATA, handler);
      if (path === undefined || method === undefined) {
        continue;
      }

      const hasPerm =
        reflector.get<string[]>(
          REQUIRED_PERMISSIONS_METADATA_KEY,
          handler,
        ) !== undefined ||
        reflector.get<string[]>(
          REQUIRED_PERMISSIONS_METADATA_KEY,
          metatype,
        ) !== undefined;

      const isPublic =
        reflector.get<boolean>(
          IS_PUBLIC_METADATA_KEY,
          handler,
        ) !== undefined ||
        reflector.get<boolean>(IS_PUBLIC_METADATA_KEY, metatype) !== undefined;

      if (!hasPerm && !isPublic) {
        missing.push({ controller: metatype.name, method: methodName });
      }
    }
  }

  return missing;
}

function captureAppError(fn: () => void): AppError {
  try {
    fn();
  } catch (error) {
    if (!(error instanceof AppError)) {
      throw error;
    }
    return error;
  }
  throw new Error('应当抛出 AppError');
}

let app!: NestFastifyApplication;

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    imports: [ScopeTestModule],
  }).compile();

  app = moduleRef.createNestApplication<NestFastifyApplication>(
    new FastifyAdapter({ genReqId: () => 'scope-test-request-id' }),
  );
  await app.init();
});

afterAll(async () => {
  await app?.close();
});

describe('scope clause', () => {
  it('self/group/team/related/all 均输出参数化 SQL 片段', () => {
    const controller = app.get(ScopeProbeController);

    expect(controller.build({ userId: 7, scope: 'self' })).toEqual({
      sql: 't.owner_id = $1',
      params: [7],
    });

    expect(
      controller.build({ userId: 7, scope: 'group', groupIds: [101, 102] }),
    ).toEqual({
      sql: 't.group_id = ANY($1)',
      params: [[101, 102]],
    });

    expect(
      controller.build({ userId: 7, scope: 'team', teamIds: [201, 202] }),
    ).toEqual({
      sql: 't.team_id = ANY($1)',
      params: [[201, 202]],
    });

    expect(
      controller.build({
        userId: 7,
        scope: 'related',
        relatedOwnerCol: 'reviewer_id',
      }),
    ).toEqual({
      sql: 'reviewer_id = $1',
      params: [7],
    });

    expect(controller.build({ userId: 7, scope: 'all' })).toEqual({
      sql: 'TRUE',
      params: [],
    });
  });

  it('用户标识通过参数传递，未拼入 SQL 文本', () => {
    const controller = app.get(ScopeProbeController);
    const clause = controller.build({ userId: 9035768, scope: 'self' });

    expect(clause.sql).toBe('t.owner_id = $1');
    expect(clause.sql).not.toContain('9035768');
    expect(clause.params).toEqual([9035768]);
  });
});

describe('self review', () => {
  it('自审且非 BOSS 抛 PERM_SELF_REVIEW', () => {
    const service = app.get(SelfReviewProbeService);
    const error = captureAppError(() => service.review(7, 7));

    expect(error.code).toBe('PERM_SELF_REVIEW');
    expect(error.message).toBe('不能审核自己的任务');
  });

  it('BOSS 例外不抛错，且审计被写入', () => {
    const service = app.get(SelfReviewProbeService);
    const audit = vi.fn();

    expect(() =>
      service.review(7, 7, { isBoss: true, audit }),
    ).not.toThrow();
    expect(audit).toHaveBeenCalledTimes(1);
    expect(audit).toHaveBeenCalledWith('BOSS 例外自审');
  });

  it('非自审不抛错', () => {
    const service = app.get(SelfReviewProbeService);

    expect(() => service.review(7, 9)).not.toThrow();
  });
});

describe('routes are guarded', () => {
  it('所有已注册路由均带 @RequirePerm 或 @Public', () => {
    const discovery = app.get(DiscoveryService);
    const reflector = app.get(Reflector);

    expect(findUnguardedRoutes(discovery, reflector)).toEqual([]);
  });

  it('@RequirePerm 路由被识别为已守卫', () => {
    const discovery = app.get(DiscoveryService);
    const reflector = app.get(Reflector);
    const missing = findUnguardedRoutes(discovery, reflector);

    expect(
      missing.some((route) => route.controller === 'RequireExampleController'),
    ).toBe(false);
  });

  it('@Public 路由被识别为已守卫', () => {
    const discovery = app.get(DiscoveryService);
    const reflector = app.get(Reflector);
    const missing = findUnguardedRoutes(discovery, reflector);

    expect(
      missing.some((route) => route.controller === 'PublicExampleController'),
    ).toBe(false);
  });

  it('未加装饰器的路由被识别为未守卫', async () => {
    const fixtureRef = await Test.createTestingModule({
      imports: [DiscoveryModule],
      controllers: [UnguardedFixtureController],
    }).compile();

    const fixtureApp =
      fixtureRef.createNestApplication<NestFastifyApplication>(
        new FastifyAdapter(),
      );
    await fixtureApp.init();

    try {
      const discovery = fixtureApp.get(DiscoveryService);
      const reflector = fixtureApp.get(Reflector);

      expect(findUnguardedRoutes(discovery, reflector)).toEqual([
        { controller: 'UnguardedFixtureController', method: 'bad' },
      ]);
    } finally {
      await fixtureApp.close();
    }
  });
});
