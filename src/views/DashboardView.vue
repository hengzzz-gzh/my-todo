<script setup>
import { computed } from 'vue'
import { Inbox } from '@lucide/vue'

import EmptyState from '@/components/common/EmptyState.vue'
import ProgressRing from '@/components/common/ProgressRing.vue'
import StatTile from '@/components/common/StatTile.vue'
import QuickAdd from '@/components/todo/QuickAdd.vue'
import TaskGroup from '@/components/todo/TaskGroup.vue'
import TaskRow from '@/components/todo/TaskRow.vue'
import { formatFullDate } from '@/lib/format'
import { useTaskStore } from '@/stores/taskStore'

const store = useTaskStore()

const todayLabel = formatFullDate(new Date())

const pendingToday = computed(() => store.counts.todayPending + store.counts.overdue)

const headline = computed(() =>
  pendingToday.value === 0
    ? '今天没有待办任务'
    : `今天有 ${pendingToday.value} 项任务待完成`
)
</script>

<template>
  <div class="flex flex-col gap-8">
    <header class="flex flex-col gap-1">
      <p class="text-xs text-muted-foreground">{{ todayLabel }}</p>
      <h2 class="text-lg font-semibold tracking-tight">{{ headline }}</h2>
    </header>

    <!-- 今日概览：完成情况 + 快捷新增 + 关键数字 -->
    <section class="overflow-hidden rounded-xl border border-border" aria-label="今日概览">
      <div class="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-6">
        <div class="flex shrink-0 items-center gap-3">
          <ProgressRing :value="store.todayProgress.percent" />
          <div class="flex flex-col gap-1">
            <span class="text-sm font-medium">
              今日完成 {{ store.todayProgress.done }} / {{ store.todayProgress.total }}
            </span>
            <span class="text-xs text-muted-foreground">
              今日任务 {{ store.counts.todayTotal }} 个，待完成 {{ store.counts.todayPending }} 个
            </span>
          </div>
        </div>

        <div class="min-w-0 flex-1">
          <QuickAdd />
        </div>
      </div>

      <div class="grid grid-cols-2 gap-px border-t border-border bg-border sm:grid-cols-5">
        <StatTile class="bg-background" label="待完成" :value="store.counts.pending" />
        <StatTile class="bg-background" label="已完成" :value="store.counts.completed" />
        <StatTile
          class="bg-background"
          label="今日到期"
          :value="store.counts.todayPending"
          :tone="store.counts.todayPending > 0 ? 'brand' : 'default'"
        />
        <StatTile
          class="bg-background"
          label="已逾期"
          :value="store.counts.overdue"
          :tone="store.counts.overdue > 0 ? 'danger' : 'default'"
        />
        <StatTile
          class="col-span-2 bg-background sm:col-span-1"
          label="完成率"
          :value="`${store.completionRate}%`"
        />
      </div>
    </section>

    <div class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
      <section class="flex min-w-0 flex-col gap-2" aria-labelledby="today-heading">
        <h2 id="today-heading" class="px-2 text-sm font-medium sm:px-3">今日任务</h2>

        <template v-if="store.todayGroups.length">
          <TaskGroup
            v-for="group in store.todayGroups"
            :key="group.key"
            :label="group.label"
            :tasks="group.tasks"
          />
        </template>
        <EmptyState
          v-else
          :icon="Inbox"
          title="今天没有任务"
          description="用上方的输入框快速添加一条任务，或在任务页新建。"
        />
      </section>

      <aside class="flex min-w-0 flex-col gap-8">
        <section class="flex flex-col gap-2" aria-labelledby="upcoming-heading">
          <h2 id="upcoming-heading" class="px-2 text-sm font-medium sm:px-3">未来 7 天</h2>

          <ul v-if="store.upcoming.length" class="overflow-hidden rounded-xl border border-border">
            <TaskRow v-for="task in store.upcoming" :key="task.id" :task="task" />
          </ul>
          <p v-else class="px-2 text-xs text-muted-foreground sm:px-3">
            未来 7 天没有截止任务。
          </p>
        </section>

        <section class="flex flex-col gap-3" aria-labelledby="category-heading">
          <h2 id="category-heading" class="px-2 text-sm font-medium sm:px-3">分类分布</h2>

          <ul v-if="store.categoryStats.length" class="flex flex-col gap-2.5 px-2 sm:px-3">
            <li v-for="item in store.categoryStats" :key="item.id" class="flex flex-col gap-1.5">
              <div class="flex items-center gap-2 text-xs">
                <span
                  class="size-2 shrink-0 rounded-full"
                  :style="{ backgroundColor: item.color }"
                  aria-hidden="true"
                />
                <span class="min-w-0 flex-1 truncate">{{ item.name }}</span>
                <span class="font-mono tabular-nums text-muted-foreground">{{ item.count }}</span>
              </div>
              <div class="h-1 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <div
                  class="h-full w-full origin-left rounded-full transition-transform duration-300 ease-out"
                  :style="{
                    backgroundColor: item.color,
                    transform: `scaleX(${item.ratio})`
                  }"
                />
              </div>
            </li>
          </ul>
          <p v-else class="px-2 text-xs text-muted-foreground sm:px-3">还没有分类。</p>
        </section>
      </aside>
    </div>
  </div>
</template>
