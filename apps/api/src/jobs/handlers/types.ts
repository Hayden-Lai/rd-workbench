import type { AuditService } from '../../modules/audit/audit.service';
import type { DbService } from '../../db/db.service';

/** 定时任务处理器依赖；测试可直接传入应用内的 DbService/AuditService。 */
export interface JobDeps {
  db: DbService;
  audit: AuditService;
}
