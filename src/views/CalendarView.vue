<script setup>
import { computed, ref } from 'vue'
import dayjs from 'dayjs'
import { ChevronLeft, ChevronRight } from '@lucide/vue'

import TaskRow from '@/components/todo/TaskRow.vue'
import { Button } from '@/components/ui/button'
import {
  formatFullDate,
  formatWeekday,
  formatYearMonth,
  isSameMonth,
  isToday,
  todayStr
} from '@/lib/format'
import { useTaskStore } from '@/stores/taskStore'

const store = useTaskStore()

const cursor = ref(dayjs().startOf('month'))
const selected = ref(todayStr())

// 以周一为一周起点
const weekdays = Array.from({ length: 7 }, (_, index) =>
  formatWeekday(dayjs('2024-01-01').add(index, 'day'))
)

function mondayOffset(date) {
  return (date.day() + 6) % 7
}

const tasksByDate = computed(() => {
  const map = new Map()
  for (const task of store.tasks) {
    if (!task.dueDate) continue
    const list = map.get(task.dueDate) ?? []
    list.push(task)
    map.set(task.dueDate, list)
  }
  return map
})

const cells = computed(() => {
  const monthStart = cursor.value.startOf('month')
  const gridStart = monthStart.subtract(mondayOffset(monthStart), 'day')
  const rows = Math.ceil((mondayOffset(monthStart) + cursor.value.daysInMonth()) / 7)

  return Array.from({ length: rows * 7 }, (_, index) => {
    const date = gridStart.add(index, 'day')
    const key = date.format('YYYY-MM-DD')
    return {
      key,
      date,
      day: date.date(),
      inMonth: isSameMonth(date, cursor.value),
      isToday: isToday(key),
      tasks: tasksByDate.value.get(key) ?? []
    }
  })
})

const selectedTasks = computed(() =>
  store.sortTasks(tasksByDate.value.get(selected.value) ?? [], 'priority')
)

function shiftMonth(months) {
  cursor.value = cursor.value.add(months, 'month').startOf('month')
}

function goToday() {
  cursor.value = dayjs().startOf('month')
  selected.value = todayStr()
}

function dotColor(task) {
  if (task.status === 'done') return undefined
  return store.categoryMap.get(task.categoryId)?.color ?? 'var(--brand)'
}
</script>

<template>
  <div class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
    <section class="flex min-w-0 flex-col gap-3" aria-label="月历">
      <header class="flex items-center justify-between gap-2">
        <h2 class="text-sm font-medium">{{ formatYearMonth(cursor) }}</h2>
        <div class="flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" aria-label="上个月" @click="shiftMonth(-1)">
            <ChevronLeft aria-hidden="true" />
          </Button>
          <Button variant="ghost" size="sm" @click="goToday">今天</Button>
          <Button variant="ghost" size="icon-sm" aria-label="下个月" @click="shiftMonth(1)">
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
      </header>

      <div class="grid grid-cols-7 gap-1">
        <span
          v-for="weekday in weekdays"
          :key="weekday"
          class="px-1.5 pb-1 text-xs text-muted-foreground"
        >
          {{ weekday }}
        </span>

        <button
          v-for="cell in cells"
          :key="cell.key"
          type="button"
          class="flex h-16 min-w-0 flex-col items-start gap-1 rounded-md border border-transparent p-1.5 text-left outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring sm:h-20"
          :class="[
            cell.inMonth ? '' : 'text-muted-foreground/60',
            cell.key === selected ? 'border-border bg-accent' : ''
          ]"
          :aria-label="`${formatFullDate(cell.date)}，${cell.tasks.length} 个任务`"
          :aria-pressed="cell.key === selected"
          @click="selected = cell.key"
        >
          <span
            class="grid size-6 shrink-0 place-items-center rounded-full font-mono text-xs tabular-nums"
            :class="cell.isToday ? 'bg-brand text-brand-foreground' : ''"
          >
            {{ cell.day }}
          </span>

          <span v-if="cell.tasks.length" class="flex flex-wrap items-center gap-1" aria-hidden="true">
            <span
              v-for="task in cell.tasks.slice(0, 4)"
              :key="task.id"
              class="size-1.5 rounded-full"
              :class="task.status === 'done' ? 'bg-muted-foreground/40' : ''"
              :style="{ backgroundColor: dotColor(task) }"
            />
            <span
              v-if="cell.tasks.length > 4"
              class="font-mono text-[10px] leading-none text-muted-foreground"
            >
              +{{ cell.tasks.length - 4 }}
            </span>
          </span>
        </button>
      </div>
    </section>

    <section class="flex min-w-0 flex-col gap-2" aria-live="polite">
      <h2 class="px-2 text-sm font-medium sm:px-3">{{ formatFullDate(selected) }}</h2>

      <ul
        v-if="selectedTasks.length"
        class="overflow-hidden rounded-xl border border-border"
      >
        <TaskRow v-for="task in selectedTasks" :key="task.id" :task="task" />
      </ul>
      <p v-else class="px-2 text-xs text-muted-foreground sm:px-3">这一天没有任务。</p>
    </section>
  </div>
</template>
