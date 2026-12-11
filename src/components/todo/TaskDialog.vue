<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { toast } from 'vue-sonner'

import PriorityIcon from './PriorityIcon.vue'
import SubtaskRow from './SubtaskRow.vue'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { offsetDateStr } from '@/lib/format'
import { PRIORITIES } from '@/lib/task-meta'
import { useTaskStore } from '@/stores/taskStore'
import { useUiStore } from '@/stores/uiStore'

const store = useTaskStore()
const ui = useUiStore()

const NO_CATEGORY = 'none'

const form = reactive({
  title: '',
  description: '',
  priority: 'medium',
  categoryId: NO_CATEGORY,
  dueDate: ''
})

const error = ref('')
const titleInput = ref(null)
const newSubtask = ref('')
const newSubtaskInput = ref(null)

const isEditing = computed(() => Boolean(ui.editingTaskId))

const taskSubtasks = computed(() =>
  ui.editingTaskId ? (store.subtasksByTaskId.get(ui.editingTaskId) ?? []) : []
)

const progress = computed(() =>
  ui.editingTaskId
    ? (store.subtaskProgress.get(ui.editingTaskId) ?? { total: 0, done: 0 })
    : { total: 0, done: 0 }
)

watch(
  () => [ui.taskDialogOpen, ui.editingTaskId],
  ([open]) => {
    if (!open) return
    error.value = ''
    newSubtask.value = ''
    const task = store.tasks.find((item) => item.id === ui.editingTaskId)
    form.title = task?.title ?? ''
    form.description = task?.description ?? ''
    form.priority = task?.priority ?? 'medium'
    form.categoryId = task?.categoryId ?? NO_CATEGORY
    form.dueDate = task?.dueDate ?? ''
  },
  { immediate: true }
)

async function addSubtask() {
  if (!ui.editingTaskId) return
  if (!newSubtask.value.trim()) {
    newSubtaskInput.value?.focus()
    return
  }
  const created = await store.createSubtask(ui.editingTaskId, newSubtask.value)
  if (!created) return
  newSubtask.value = ''
  newSubtaskInput.value?.focus()
}

function setDue(days) {
  form.dueDate = offsetDateStr(days)
}

function handleOpenAutoFocus(event) {
  // 移动端不自动聚焦，避免弹出键盘遮挡表单
  if (window.matchMedia('(pointer: coarse)').matches) event.preventDefault()
}

async function submit() {
  if (!form.title.trim()) {
    error.value = '请填写任务标题'
    titleInput.value?.focus()
    return
  }

  const payload = {
    title: form.title,
    description: form.description,
    priority: form.priority,
    categoryId: form.categoryId === NO_CATEGORY ? null : form.categoryId,
    dueDate: form.dueDate || null
  }

  // 写入失败时保持弹窗打开，错误提示由 Store 给出
  const result = isEditing.value
    ? await store.updateTask(ui.editingTaskId, payload)
    : await store.createTask(payload)
  if (!result) return

  toast.success(isEditing.value ? '任务已更新' : '任务已创建')
  ui.closeTaskDialog()
}
</script>

<template>
  <Dialog v-model:open="ui.taskDialogOpen">
    <DialogContent
      class="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto overscroll-contain p-5 sm:max-w-lg"
      @open-auto-focus="handleOpenAutoFocus"
    >
      <DialogHeader class="gap-1">
        <DialogTitle>{{ isEditing ? '编辑任务' : '新建任务' }}</DialogTitle>
        <DialogDescription>
          {{ isEditing ? '修改任务信息，标题为必填项。' : '填写任务信息，标题为必填项。' }}
        </DialogDescription>
      </DialogHeader>

      <form class="grid gap-4" novalidate @submit.prevent="submit">
        <div class="grid gap-1.5">
          <Label for="task-title">标题</Label>
          <Input
            id="task-title"
            ref="titleInput"
            v-model="form.title"
            name="title"
            placeholder="例如：完成季度复盘文档…"
            autocomplete="off"
            :aria-invalid="Boolean(error)"
            aria-describedby="task-title-error"
            @input="error = ''"
          />
          <p v-if="error" id="task-title-error" class="text-xs text-destructive" role="alert">
            {{ error }}
          </p>
        </div>

        <div class="grid gap-1.5">
          <Label for="task-description">描述</Label>
          <Textarea
            id="task-description"
            v-model="form.description"
            name="description"
            rows="3"
            placeholder="补充背景、验收标准或备注…"
            autocomplete="off"
          />
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <fieldset class="grid gap-1.5">
            <legend class="mb-1.5 text-sm leading-none font-medium">优先级</legend>
            <div class="grid grid-cols-3 gap-1 rounded-lg border border-border p-1">
              <label
                v-for="item in PRIORITIES"
                :key="item.value"
                class="flex h-7 cursor-pointer items-center justify-center gap-1.5 rounded-md text-xs text-muted-foreground transition-colors hover:text-foreground has-[:checked]:bg-accent has-[:checked]:text-foreground has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
              >
                <input
                  v-model="form.priority"
                  type="radio"
                  name="priority"
                  class="sr-only"
                  :value="item.value"
                />
                <PriorityIcon :priority="item.value" decorative />
                {{ item.label }}
              </label>
            </div>
          </fieldset>

          <div class="grid gap-1.5">
            <Label for="task-category">分类</Label>
            <Select v-model="form.categoryId">
              <SelectTrigger id="task-category" class="w-full">
                <SelectValue placeholder="选择分类" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem :value="NO_CATEGORY">无分类</SelectItem>
                <SelectItem
                  v-for="category in store.categories"
                  :key="category.id"
                  :value="category.id"
                >
                  <span class="flex items-center gap-2">
                    <span
                      class="size-2 rounded-full"
                      :style="{ backgroundColor: category.color }"
                      aria-hidden="true"
                    />
                    {{ category.name }}
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div class="grid gap-1.5">
          <Label for="task-due">截止日期</Label>
          <div class="flex flex-wrap items-center gap-1.5">
            <Button type="button" variant="outline" size="xs" @click="setDue(0)">今天</Button>
            <Button type="button" variant="outline" size="xs" @click="setDue(1)">明天</Button>
            <Button type="button" variant="outline" size="xs" @click="setDue(7)">下周</Button>
            <Button
              v-if="form.dueDate"
              type="button"
              variant="ghost"
              size="xs"
              @click="form.dueDate = ''"
            >
              清除
            </Button>
          </div>
          <Input
            id="task-due"
            v-model="form.dueDate"
            type="date"
            name="dueDate"
            autocomplete="off"
          />
        </div>

        <!-- 子任务只在编辑已有任务时可用，任务创建后才能关联 -->
        <section v-if="isEditing" class="grid gap-2">
          <div class="flex items-center justify-between gap-2">
            <Label for="new-subtask">子任务</Label>
            <span
              v-if="progress.total"
              class="font-mono text-xs tabular-nums text-muted-foreground"
            >
              {{ progress.done }} / {{ progress.total }}
            </span>
          </div>

          <div
            v-if="progress.total"
            class="h-1 w-full overflow-hidden rounded-full bg-muted"
            aria-hidden="true"
          >
            <div
              class="h-full w-full origin-left rounded-full bg-brand transition-transform duration-300 ease-out"
              :style="{ transform: `scaleX(${progress.done / progress.total})` }"
            />
          </div>

          <ul v-if="taskSubtasks.length" class="flex flex-col gap-1">
            <SubtaskRow
              v-for="subtask in taskSubtasks"
              :key="subtask.id"
              :subtask="subtask"
            />
          </ul>
          <p v-else class="text-xs text-muted-foreground">把大任务拆成可勾选的小步骤。</p>

          <div class="flex items-center gap-2">
            <Input
              id="new-subtask"
              ref="newSubtaskInput"
              v-model="newSubtask"
              name="subtask"
              placeholder="添加子任务，回车保存…"
              autocomplete="off"
              @keydown.enter.prevent="addSubtask"
            />
            <Button type="button" variant="outline" size="sm" @click="addSubtask">
              添加
            </Button>
          </div>
        </section>
        <p v-else class="text-xs text-muted-foreground">创建任务后可以添加子任务。</p>

        <DialogFooter class="gap-2">
          <DialogClose as-child>
            <Button type="button" variant="ghost">取消</Button>
          </DialogClose>
          <Button type="submit">{{ isEditing ? '保存修改' : '创建任务' }}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
