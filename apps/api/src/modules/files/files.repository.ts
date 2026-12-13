import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../db/types';
import type { AttachmentRecord } from './files.dto';

interface AttachmentRow {
  id: number;
  owner_type: string;
  owner_id: number;
  stored_name: string;
  original_name: string;
  mime: string;
  size: number;
  sha256: string;
  uploaded_by: number;
  created_at: Date;
}

export interface InsertAttachmentData {
  ownerType: string;
  ownerId: number;
  storedName: string;
  originalName: string;
  mime: string;
  size: number;
  sha256: string;
  uploadedBy: number;
}

const INSERT_ATTACHMENT_SQL = `
  INSERT INTO attachment
    (owner_type, owner_id, stored_name, original_name, mime, size, sha256, uploaded_by)
  VALUES
    ($1, $2, $3, $4, $5, $6, $7, $8)
  RETURNING
    id, owner_type, owner_id, stored_name, original_name, mime, size, sha256, uploaded_by, created_at
`;

const FIND_ATTACHMENT_BY_ID_SQL = `
  SELECT id, owner_type, owner_id, stored_name, original_name, mime, size, sha256, uploaded_by, created_at
    FROM attachment
   WHERE id = $1
`;

const FIND_TASK_OWNER_ID_SQL = `
  SELECT owner_id
    FROM task
   WHERE id = $1
`;

const TASK_VISIBLE_SELF_SQL = `
  SELECT 1
    FROM task t
   WHERE t.id = $1
     AND t.owner_id = $2
`;

const TASK_VISIBLE_ALL_SQL = `
  SELECT 1
    FROM task t
   WHERE t.id = $1
`;

const TASK_VISIBLE_GROUP_SQL = `
  SELECT 1
    FROM task t
    JOIN app_user owner ON owner.id = t.owner_id
   WHERE t.id = $1
     AND EXISTS (
           SELECT 1
             FROM app_user actor
             JOIN org_unit actor_org
               ON actor_org.id = actor.org_unit_id AND actor_org.type = 'group'
             JOIN org_unit owner_org
               ON owner_org.id = owner.org_unit_id AND owner_org.type = 'group'
            WHERE actor.id = $2
              AND actor_org.id = owner_org.id
         )
`;

const TASK_VISIBLE_TEAM_SQL = `
  SELECT 1
    FROM task t
    JOIN app_user owner ON owner.id = t.owner_id
   WHERE t.id = $1
     AND EXISTS (
           SELECT 1
             FROM app_user actor
             JOIN org_unit actor_org
               ON actor_org.id = actor.org_unit_id AND actor_org.type = 'team'
             JOIN org_unit owner_org
               ON owner_org.id = owner.org_unit_id AND owner_org.type = 'team'
            WHERE actor.id = $2
              AND actor_org.id = owner_org.id
         )
`;

const TASK_VISIBLE_RELATED_SQL = `
  SELECT 1
    FROM task t
   WHERE t.id = $1
     AND (t.owner_id = $2 OR t.created_by = $2)
`;

@Injectable()
export class FilesRepository {
  async insertAttachment(
    q: Queryable,
    data: InsertAttachmentData,
  ): Promise<AttachmentRecord> {
    const result = await q.query<AttachmentRow>(INSERT_ATTACHMENT_SQL, [
      data.ownerType,
      data.ownerId,
      data.storedName,
      data.originalName,
      data.mime,
      data.size,
      data.sha256,
      data.uploadedBy,
    ]);

    const row = result.rows[0];
    if (!row) {
      throw new Error('附件写入失败');
    }
    return row;
  }

  async findAttachmentById(
    q: Queryable,
    id: number,
  ): Promise<AttachmentRecord | null> {
    const result = await q.query<AttachmentRow>(FIND_ATTACHMENT_BY_ID_SQL, [id]);
    return result.rows[0] ?? null;
  }

  async findTaskOwnerId(
    q: Queryable,
    taskId: number,
  ): Promise<number | null> {
    const result = await q.query<{ owner_id: number }>(FIND_TASK_OWNER_ID_SQL, [
      taskId,
    ]);
    return result.rows[0]?.owner_id ?? null;
  }

  async isTaskVisible(
    q: Queryable,
    taskId: number,
    actorId: number,
    scope: string,
  ): Promise<boolean> {
    switch (scope) {
      case 'self': {
        const result = await q.query(TASK_VISIBLE_SELF_SQL, [taskId, actorId]);
        return (result.rowCount ?? 0) > 0;
      }
      case 'all': {
        const result = await q.query(TASK_VISIBLE_ALL_SQL, [taskId]);
        return (result.rowCount ?? 0) > 0;
      }
      case 'group': {
        const result = await q.query(TASK_VISIBLE_GROUP_SQL, [taskId, actorId]);
        return (result.rowCount ?? 0) > 0;
      }
      case 'team': {
        const result = await q.query(TASK_VISIBLE_TEAM_SQL, [taskId, actorId]);
        return (result.rowCount ?? 0) > 0;
      }
      case 'related': {
        const result = await q.query(TASK_VISIBLE_RELATED_SQL, [taskId, actorId]);
        return (result.rowCount ?? 0) > 0;
      }
      default:
        return false;
    }
  }
}
