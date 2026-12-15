<script setup lang="ts">
import type { Task } from '../../api/tasks';

const props = defineProps<{
  tasks: Task[];
}>();

const COLUMNS = [
  { key: 'todo', label: '待处理' },
  { key: 'active', label: '进行中' },
  { key: 'blocked', label: '已阻塞' },
  { key: 'pending', label: '待验收' },
  { key: 'accepted', label: '已完成' },
] as const;

function tasksOf(status: string): Task[] {
  return props.tasks.filter((task) => task.status === status);
}
</script>

<template>
  <div class="task-board">
    <section v-for="column in COLUMNS" :key="column.key" class="board-column">
      <header class="board-column-head">
        <span>{{ column.label }}</span>
        <span class="board-column-count">{{ tasksOf(column.key).length }}</span>
      </header>
      <div class="board-cards">
        <el-empty
          v-if="tasksOf(column.key).length === 0"
          description="暂无任务"
          :image-size="60"
        />
        <RouterLink
          v-for="task in tasksOf(column.key)"
          :key="task.id"
          :to="`/tasks/${task.id}`"
          class="board-card"
        >
          <span class="board-card-title">{{ task.title }}</span>
          <span class="board-card-meta">{{ task.taskNo }} · {{ task.dueDate }}</span>
          <el-tag size="small" type="info" class="board-tag">
            {{ task.priority }}
          </el-tag>
        </RouterLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.task-board {
  display: grid;
  grid-template-columns: repeat(5, minmax(150px, 1fr));
  gap: 10px;
  overflow-x: auto;
}

.board-column {
  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
}

.board-column-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  font-weight: 600;
  color: var(--muted);
  padding: 3px 2px;
}

.board-column-count {
  font-family: var(--font-mono);
  font-size: 10px;
}

.board-cards {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.board-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 9px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  text-decoration: none;
}

.board-card:hover {
  border-color: var(--accent-border);
}

.board-card-title {
  font-size: 11.5px;
  font-weight: 550;
}

.board-card-meta {
  font-size: 10px;
  color: var(--muted);
}

.board-tag {
  align-self: flex-start;
}
</style>
