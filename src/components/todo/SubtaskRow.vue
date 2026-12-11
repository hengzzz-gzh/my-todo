<script setup>
import { ref, watch } from 'vue'
import { X } from '@lucide/vue'
import { toast } from 'vue-sonner'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { useTaskStore } from '@/stores/taskStore'

const props = defineProps({
  subtask: { type: Object, required: true }
})

const store = useTaskStore()

const draft = ref(props.subtask.title)
const inputRef = ref(null)

watch(
  () => props.subtask.title,
  (value) => {
    draft.value = value
  }
)

function save() {
  const title = draft.value.trim()
  // 标题为空时恢复原值，避免出现空子任务
  if (!title) {
    draft.value = props.subtask.title
    return
  }
  if (title === props.subtask.title) return
  store.updateSubtask(props.subtask.id, { title })
}

function commit() {
  save()
  inputRef.value?.blur()
}

async function remove() {
  const removed = await store.removeSubtask(props.subtask.id)
  if (!removed) return
  toast('子任务已删除', {
    action: {
      label: '撤销',
      onClick: () => store.restoreSubtask(removed.subtask, removed.index)
    }
  })
}
</script>

<template>
  <li class="group flex items-center gap-2">
    <Checkbox
      :model-value="subtask.done"
      :aria-label="`${subtask.done ? '标记为未完成' : '标记为已完成'}：${subtask.title}`"
      class="size-4 shrink-0 rounded-[5px] border-border transition-transform active:scale-90 data-checked:border-brand data-checked:bg-brand data-checked:text-brand-foreground"
      @update:model-value="store.toggleSubtask(subtask.id)"
    />

    <input
      ref="inputRef"
      v-model="draft"
      type="text"
      name="subtask-title"
      class="min-w-0 flex-1 rounded-sm bg-transparent px-1 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring"
      :class="subtask.done ? 'text-muted-foreground line-through' : ''"
      :aria-label="`子任务标题：${subtask.title}`"
      autocomplete="off"
      @blur="save"
      @keydown.enter.prevent="commit"
    />

    <Button
      variant="ghost"
      size="icon-xs"
      class="size-8 shrink-0 transition-opacity hover:text-destructive md:size-6 md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100"
      :aria-label="`删除子任务：${subtask.title}`"
      @click="remove"
    >
      <X aria-hidden="true" />
    </Button>
  </li>
</template>
