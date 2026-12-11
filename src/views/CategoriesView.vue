<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { FolderKanban, Pencil, Plus, Trash2 } from '@lucide/vue'
import { toast } from 'vue-sonner'

import EmptyState from '@/components/common/EmptyState.vue'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog'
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
import { CATEGORY_COLORS } from '@/lib/task-meta'
import { useTaskStore } from '@/stores/taskStore'

const store = useTaskStore()

const dialogOpen = ref(false)
const editingId = ref(null)
const form = reactive({ name: '', color: CATEGORY_COLORS[0].value })
const error = ref('')
const nameInput = ref(null)

const deleteOpen = ref(false)
const deletingCategory = ref(null)

const isEditing = computed(() => Boolean(editingId.value))
const deletingCount = computed(() =>
  deletingCategory.value ? (store.categoryCounts.get(deletingCategory.value.id) ?? 0) : 0
)

watch(dialogOpen, (open) => {
  if (open) error.value = ''
})

function openCreate() {
  editingId.value = null
  form.name = ''
  form.color = CATEGORY_COLORS[0].value
  dialogOpen.value = true
}

function openEdit(category) {
  editingId.value = category.id
  form.name = category.name
  form.color = category.color
  dialogOpen.value = true
}

async function submit() {
  const name = form.name.trim()
  if (!name) {
    error.value = '请填写分类名称'
    nameInput.value?.focus()
    return
  }
  const duplicated = store.categories.some(
    (category) => category.name === name && category.id !== editingId.value
  )
  if (duplicated) {
    error.value = '已存在同名分类'
    nameInput.value?.focus()
    return
  }

  const result = isEditing.value
    ? await store.updateCategory(editingId.value, { name, color: form.color })
    : await store.createCategory({ name, color: form.color })
  if (!result) return

  toast.success(isEditing.value ? '分类已更新' : '分类已创建')
  dialogOpen.value = false
}

function askDelete(category) {
  deletingCategory.value = category
  deleteOpen.value = true
}

async function confirmDelete() {
  const category = deletingCategory.value
  if (!category) return
  const ok = await store.deleteCategory(category.id)
  if (!ok) return
  toast.success(`已删除分类「${category.name}」`)
  deletingCategory.value = null
  deleteOpen.value = false
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <header class="flex flex-wrap items-center justify-between gap-2">
      <p class="text-xs text-muted-foreground">
        分类用于组织任务，删除分类不会删除任务。
      </p>
      <Button size="sm" @click="openCreate">
        <Plus aria-hidden="true" />
        新建分类
      </Button>
    </header>

    <ul
      v-if="store.categories.length"
      class="overflow-hidden rounded-xl border border-border"
    >
      <li
        v-for="category in store.categories"
        :key="category.id"
        class="flex items-center gap-3 border-b border-border/70 px-3 py-2.5 transition-colors last:border-b-0 hover:bg-muted/50"
      >
        <span
          class="size-2.5 shrink-0 rounded-full"
          :style="{ backgroundColor: category.color }"
          aria-hidden="true"
        />
        <span class="min-w-0 flex-1 truncate text-sm">{{ category.name }}</span>
        <span class="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
          {{ store.categoryCounts.get(category.id) ?? 0 }} 个任务
        </span>
        <div class="flex shrink-0 items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon-xs"
            :aria-label="`编辑分类：${category.name}`"
            @click="openEdit(category)"
          >
            <Pencil aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            class="hover:text-destructive"
            :aria-label="`删除分类：${category.name}`"
            @click="askDelete(category)"
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      </li>
    </ul>

    <EmptyState
      v-else
      :icon="FolderKanban"
      title="还没有分类"
      description="创建分类后，可以在任务中指定它，也可以在侧边栏按分类查看任务。"
    >
      <Button size="sm" @click="openCreate">新建分类</Button>
    </EmptyState>

    <!-- 新建 / 编辑分类 -->
    <Dialog v-model:open="dialogOpen">
      <DialogContent class="gap-5 p-5 sm:max-w-md">
        <DialogHeader class="gap-1">
          <DialogTitle>{{ isEditing ? '编辑分类' : '新建分类' }}</DialogTitle>
          <DialogDescription>分类名称不能重复，颜色用于在任务列表中标识。</DialogDescription>
        </DialogHeader>

        <form class="grid gap-4" novalidate @submit.prevent="submit">
          <div class="grid gap-1.5">
            <Label for="category-name">名称</Label>
            <Input
              id="category-name"
              ref="nameInput"
              v-model="form.name"
              name="name"
              placeholder="例如：工作…"
              autocomplete="off"
              :aria-invalid="Boolean(error)"
              aria-describedby="category-name-error"
              @input="error = ''"
            />
            <p v-if="error" id="category-name-error" class="text-xs text-destructive" role="alert">
              {{ error }}
            </p>
          </div>

          <fieldset class="grid gap-1.5">
            <legend class="mb-1.5 text-sm leading-none font-medium">颜色</legend>
            <div class="flex flex-wrap gap-2">
              <label
                v-for="color in CATEGORY_COLORS"
                :key="color.id"
                class="grid size-7 cursor-pointer place-items-center rounded-full has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-background has-[:checked]:ring-2 has-[:checked]:ring-foreground has-[:checked]:ring-offset-2 has-[:checked]:ring-offset-background"
                :style="{ backgroundColor: color.value }"
              >
                <input
                  v-model="form.color"
                  type="radio"
                  name="color"
                  class="sr-only"
                  :value="color.value"
                  :aria-label="color.label"
                />
              </label>
            </div>
          </fieldset>

          <DialogFooter class="gap-2">
            <DialogClose as-child>
              <Button type="button" variant="ghost">取消</Button>
            </DialogClose>
            <Button type="submit">{{ isEditing ? '保存修改' : '创建分类' }}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>

    <!-- 删除确认 -->
    <AlertDialog v-model:open="deleteOpen">
      <AlertDialogContent class="sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>删除分类「{{ deletingCategory?.name }}」？</AlertDialogTitle>
          <AlertDialogDescription>
            该分类下的 {{ deletingCount }} 个任务不会被删除，只会变为无分类。
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>取消</AlertDialogCancel>
          <AlertDialogAction variant="destructive" @click="confirmDelete">
            删除分类
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
