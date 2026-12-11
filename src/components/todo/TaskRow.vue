<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { ListChecks, Pencil, Trash2 } from '@lucide/vue'
import { toast } from 'vue-sonner'

import PriorityIcon from './PriorityIcon.vue'
import TaskCheckbox from './TaskCheckbox.vue'
import { Button } from '@/components/ui/button'
import { formatDueLabel, isOverdue, isToday } from '@/lib/format'
import { useTaskStore } from '@/stores/taskStore'
import { useUiStore } from '@/stores/uiStore'

const props = defineProps({
  task: { type: Object, required: true }
})

const store = useTaskStore()
const ui = useUiStore()

const isDone = computed(() => props.task.status === 'done')
const category = computed(() => store.categoryMap.get(props.task.categoryId) ?? null)
const dueLabel = computed(() => formatDueLabel(props.task.dueDate))
const subtaskProgress = computed(() => store.subtaskProgress.get(props.task.id) ?? null)

const dueClass = computed(() => {
  if (isDone.value) return 'text-muted-foreground'
  if (isOverdue(props.task.dueDate)) return 'text-danger'
  if (isToday(props.task.dueDate)) return 'text-brand'
  return 'text-muted-foreground'
})

const checkboxLabel = computed(
  () => `${isDone.value ? '标记为未完成' : '标记为已完成'}：${props.task.title}`
)

// 任务完成时行背景短暂提亮，给出明确的完成反馈
const flash = ref(false)
let flashTimer = null

watch(isDone, (done) => {
  if (!done) return
  flash.value = false
  nextTick(() => {
    flash.value = true
    clearTimeout(flashTimer)
    flashTimer = setTimeout(() => {
      flash.value = false
    }, 600)
  })
})

onBeforeUnmount(() => clearTimeout(flashTimer))

async function remove() {
  const removed = await store.deleteTask(props.task.id)
  if (!removed) return
  toast('任务已删除', {
    action: {
      label: '撤销',
      onClick: () =>
        store.restoreTask(removed.task, removed.index, removed.subtasks)
    }
  })
}
</script>

<template>
  <li
    class="task-row group relative flex items-start gap-2.5 border-b border-border/70 px-2 py-2 transition-colors last:border-b-0 hover:bg-muted/50 sm:items-center sm:px-3"
    :class="flash ? 'task-row-flash' : ''"
  >
    <TaskCheckbox
      :checked="isDone"
      :label="checkboxLabel"
      class="mt-0.5 scroll-mt-28 sm:mt-0"
      @change="store.toggleTask(task.id)"
    />

    <button
      type="button"
      class="min-w-0 flex-1 scroll-mt-28 rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
      @click="ui.openEditTask(task.id)"
    >
      <span
        class="text-sm max-sm:line-clamp-2 sm:block sm:truncate"
        :class="isDone ? 'text-muted-foreground line-through' : ''"
      >
        {{ task.title }}
      </span>
      <span v-if="task.description" class="mt-0.5 block truncate text-xs text-muted-foreground">
        {{ task.description }}
      </span>
    </button>

    <div class="flex shrink-0 items-center gap-2">
      <span
        v-if="subtaskProgress"
        class="inline-flex items-center gap-1"
        :class="
          subtaskProgress.done === subtaskProgress.total
            ? 'text-success'
            : 'text-muted-foreground'
        "
      >
        <ListChecks class="size-3.5" aria-hidden="true" />
        <span class="font-mono text-xs tabular-nums" aria-hidden="true">
          {{ subtaskProgress.done }}/{{ subtaskProgress.total }}
        </span>
        <span class="sr-only">
          子任务已完成 {{ subtaskProgress.done }} 个，共 {{ subtaskProgress.total }} 个
        </span>
      </span>

      <PriorityIcon :priority="task.priority" />

      <span
        v-if="category"
        class="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
      >
        <span
          class="size-1.5 shrink-0 rounded-full"
          :style="{ backgroundColor: category.color }"
          aria-hidden="true"
        />
        <span class="hidden max-w-24 truncate sm:inline">{{ category.name }}</span>
      </span>

      <span
        v-if="task.dueDate"
        class="min-w-16 text-right font-mono text-xs tabular-nums"
        :class="dueClass"
      >
        {{ dueLabel }}
      </span>

      <div
        class="flex items-center gap-0.5 transition-opacity md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100"
      >
        <Button
          variant="ghost"
          size="icon-xs"
          class="hidden md:inline-flex"
          :aria-label="`编辑：${task.title}`"
          @click="ui.openEditTask(task.id)"
        >
          <Pencil aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="icon-xs"
          class="size-8 hover:text-destructive md:size-6"
          :aria-label="`删除：${task.title}`"
          @click="remove"
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </div>
    </div>
  </li>
</template>
