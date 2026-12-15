# PRJ-04B 第 1 轮 reviewer 原始回复（2026-12-15 20:29:18 北京时间）

{
  "verdict": "approved",
  "summary": "PRJ-04B 实现符合规格与 DoD，四项检查及专项检查全部通过，未发现 P0/P1 问题。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "规格第 9 节 DoD 对应实现：前置任务设置（PUT /projects/{id}/tasks/{taskId}/predecessor）与甘特数据接口（GET /projects/{id}/gantt）均已实现，包含权限校验、环检测、取消任务过滤、审计写入等。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "projects-gantt.spec.ts 新增 11 个用例，覆盖设置/清除前置、跨项目、自身、成环、lag 越界、权限（403/404）、gantt 过滤 cancelled、组长只读、sales 403；apitest.sh 检查通过。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "projects-read 与 projects-members 测试均通过，未改动已有测试文件。"
    },
    {
      "id": "D4",
      "met": true,
      "evidence": "openapi_proj_check.sh 通过；projects.yaml 新增两个路径，未使用 $ref 指向 '#/paths/...'，路径参数内联。"
    },
    {
      "id": "D5",
      "met": true,
      "evidence": "lint、typecheck、test、build 全部通过。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P2",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "getGantt 中先调用 getAccess 再调用 findDetailBase，存在两次查询项目可见性，略有冗余。",
      "fix": "可考虑复用 findDetailBase 的可见性判断，减少一次查询；不影响正确性，可延后优化。"
    },
    {
      "level": "P2",
      "file": "apps/api/src/modules/projects/projects.repository.ts",
      "issue": "LIST_GANTT_TASKS_SQL 使用 JOIN app_user 获取 owner_name，若 owner 被软删除或不存在会漏掉任务。",
      "fix": "可改为 LEFT JOIN 并处理 owner_name 为 null 的情况，避免任务缺失；当前数据模型下影响较小，可延后。"
    }
  ]
}