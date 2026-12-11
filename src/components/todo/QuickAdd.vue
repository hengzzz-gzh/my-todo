<script setup>
import { computed, ref } from 'vue'
import { toast } from 'vue-sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { parseQuickAdd } from '@/lib/quick-add'
import { useTaskStore } from '@/stores/taskStore'

const store = useTaskStore()

const text = ref('')
const inputRef = ref(null)

const parsed = computed(() => parseQuickAdd(text.value, store.categories))

async function submit() {
  if (!parsed.value.title) {
    inputRef.value?.focus()
    return
  }
  const task = await store.createTask(parsed.value)
  if (!task) return
  text.value = ''
  toast.success(`已创建「${task.title}」`)
}
</script>

<template>
  <form class="flex flex-col gap-2" @submit.prevent="submit">
    <div class="relative flex items-center">
      <Label for="quick-add" class="sr-only">快速添加任务</Label>
      <Input
        id="quick-add"
        ref="inputRef"
        v-model="text"
        name="quick-add"
        class="h-9 pr-16"
        placeholder="添加任务，例如「明天提交周报 !高 #工作」…"
        autocomplete="off"
      />
      <Button type="submit" size="xs" class="absolute right-1.5">添加</Button>
    </div>

    <p v-if="parsed.tokens.length" class="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
      <span>已识别</span>
      <span
        v-for="token in parsed.tokens"
        :key="`${token.type}-${token.label}`"
        class="inline-flex items-center gap-1.5 rounded-full border border-border px-2 py-0.5 text-foreground"
      >
        <span
          v-if="token.color"
          class="size-1.5 rounded-full"
          :style="{ backgroundColor: token.color }"
          aria-hidden="true"
        />
        {{ token.label }}
      </span>
    </p>
    <p v-else class="text-xs text-muted-foreground">
      支持 !高 !中 !低 设置优先级，#分类名 指定分类，今天 / 明天 / 下周 / 3天后 设置日期
    </p>
  </form>
</template>
