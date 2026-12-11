<script setup>
import StatTile from '@/components/common/StatTile.vue'
import { useTaskStore } from '@/stores/taskStore'

const store = useTaskStore()

const priorityColor = {
  high: 'var(--priority-high)',
  medium: 'var(--priority-medium)',
  low: 'var(--priority-low)'
}
</script>

<template>
  <div class="flex flex-col gap-8">
    <section class="overflow-hidden rounded-xl border border-border" aria-label="总览">
      <div class="grid grid-cols-2 gap-px bg-border sm:grid-cols-5">
        <StatTile class="bg-background" label="任务总数" :value="store.counts.total" />
        <StatTile class="bg-background" label="已完成" :value="store.counts.completed" />
        <StatTile class="bg-background" label="待完成" :value="store.counts.pending" />
        <StatTile class="bg-background" label="完成率" :value="`${store.completionRate}%`" />
        <StatTile
          class="col-span-2 bg-background sm:col-span-1"
          label="近 7 天完成"
          :value="store.weeklyTrend.total"
          tone="success"
        />
      </div>
    </section>

    <section class="flex flex-col gap-3" aria-labelledby="trend-heading">
      <h2 id="trend-heading" class="text-sm font-medium">近 7 天完成情况</h2>

      <div class="flex h-36 items-end gap-2 rounded-xl border border-border px-3 py-4">
        <div
          v-for="day in store.weeklyTrend.days"
          :key="day.key"
          class="flex min-w-0 flex-1 flex-col items-center gap-2"
        >
          <span class="font-mono text-xs tabular-nums text-muted-foreground">{{ day.count }}</span>
          <div class="flex h-20 w-full items-end" aria-hidden="true">
            <div
              class="h-full w-full origin-bottom rounded-sm bg-brand transition-transform duration-300 ease-out"
              :style="{ transform: `scaleY(${day.count / store.weeklyTrend.max})` }"
            />
          </div>
          <span class="truncate text-xs text-muted-foreground">{{ day.label }}</span>
        </div>
      </div>
    </section>

    <div class="grid gap-8 sm:grid-cols-2">
      <section class="flex flex-col gap-3" aria-labelledby="priority-heading">
        <h2 id="priority-heading" class="text-sm font-medium">优先级分布</h2>

        <ul class="flex flex-col gap-2.5">
          <li v-for="item in store.priorityStats" :key="item.value" class="flex flex-col gap-1.5">
            <div class="flex items-center gap-2 text-xs">
              <span class="min-w-0 flex-1 truncate">{{ item.label }}优先级</span>
              <span class="font-mono tabular-nums text-muted-foreground">{{ item.count }}</span>
            </div>
            <div class="h-1 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <div
                class="h-full w-full origin-left rounded-full transition-transform duration-300 ease-out"
                :style="{
                  backgroundColor: priorityColor[item.value],
                  transform: `scaleX(${item.ratio})`
                }"
              />
            </div>
          </li>
        </ul>
      </section>

      <section class="flex flex-col gap-3" aria-labelledby="category-heading">
        <h2 id="category-heading" class="text-sm font-medium">分类分布</h2>

        <ul v-if="store.categoryStats.length" class="flex flex-col gap-2.5">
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
        <p v-else class="text-xs text-muted-foreground">还没有分类。</p>
      </section>
    </div>
  </div>
</template>
