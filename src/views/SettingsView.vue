<script setup>
import { computed, ref } from 'vue'
import { Download, Monitor, Moon, Sun, Trash2, Upload } from '@lucide/vue'
import { toast } from 'vue-sonner'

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
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { useBackupReminder } from '@/composables/useBackupReminder'
import { useDataExport } from '@/composables/useDataExport'
import { useTheme } from '@/composables/useTheme'
import { formatDateTime } from '@/lib/format'
import { SORT_OPTIONS, TASK_VIEWS } from '@/lib/task-meta'
import { useSettingsStore } from '@/stores/settingsStore'
import { useTaskStore } from '@/stores/taskStore'

const store = useTaskStore()
const settingsStore = useSettingsStore()
const { theme, setTheme } = useTheme()
const { exportJson } = useDataExport()
const { lastExportLabel } = useBackupReminder()

const THEME_OPTIONS = [
  { value: 'light', label: '浅色', icon: Sun },
  { value: 'dark', label: '深色', icon: Moon },
  { value: 'system', label: '跟随系统', icon: Monitor }
]

const IMPORT_MODES = [
  {
    value: 'merge',
    label: '合并',
    description: '保留现有数据，文件中同 id 的记录会被更新，其余新增。'
  },
  {
    value: 'replace',
    label: '覆盖',
    description: '删除现有全部任务、分类和子任务，替换为文件内容。'
  }
]

const defaultView = computed(() => settingsStore.get('defaultView', 'all'))
const defaultSort = computed(() => settingsStore.get('sort', 'due'))

const importMessage = ref(null)
const lastBackupId = ref(null)
const isImporting = ref(false)
const clearOpen = ref(false)

// 导入预览
const previewOpen = ref(false)
const pendingImport = ref(null)
const importMode = ref('merge')

// 恢复备份确认
const restoreOpen = ref(false)
const restoreTarget = ref(null)

async function setDefaultView(value) {
  const ok = await settingsStore.set('defaultView', value)
  if (!ok) return
  store.setFilters({ view: value })
  toast.success('默认视图已更新')
}

async function setDefaultSort(value) {
  const ok = await settingsStore.set('sort', value)
  if (!ok) return
  store.setFilters({ sort: value })
  toast.success('默认排序已更新')
}

// 选择文件后只做校验和预览，不改动任何数据
async function onFileChange(event) {
  const input = event.target
  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  let text
  try {
    text = await file.text()
  } catch {
    importMessage.value = { ok: false, message: '文件读取失败，请确认文件可访问后重试' }
    return
  }

  let parsed
  try {
    parsed = JSON.parse(text)
  } catch {
    importMessage.value = { ok: false, message: '文件不是有效的 JSON 格式，请检查后重试' }
    return
  }

  const preview = store.previewImport(parsed)
  if (!preview.ok) {
    importMessage.value = preview
    return
  }

  pendingImport.value = { fileName: file.name, data: parsed, summary: preview.summary }
  importMode.value = 'merge'
  importMessage.value = null
  previewOpen.value = true
}

async function confirmImport() {
  const pending = pendingImport.value
  if (!pending) return
  previewOpen.value = false
  isImporting.value = true
  const result = await store.importData(pending.data, { mode: importMode.value })
  isImporting.value = false
  importMessage.value = result
  lastBackupId.value = result.ok ? result.backupId : null
  pendingImport.value = null
  if (result.ok) toast.success('数据已导入')
}

function askRestore(id, label) {
  restoreTarget.value = { id, label }
  restoreOpen.value = true
}

async function confirmRestore() {
  const target = restoreTarget.value
  if (!target) return
  restoreOpen.value = false
  const ok = await store.restoreBackup(target.id)
  if (!ok) return
  lastBackupId.value = null
  importMessage.value = { ok: true, message: `已恢复到${target.label}的数据` }
  toast.success('已恢复备份')
}

async function confirmClear() {
  const ok = await store.clearAll()
  if (!ok) return
  clearOpen.value = false
  importMessage.value = null
  lastBackupId.value = null
  toast.success('数据已清空')
}
</script>

<template>
  <div class="flex max-w-2xl flex-col gap-8">
    <section class="flex flex-col gap-3" aria-labelledby="appearance-heading">
      <h2 id="appearance-heading" class="text-sm font-medium">外观</h2>

      <fieldset class="grid gap-2 sm:grid-cols-3">
        <legend class="sr-only">主题</legend>
        <label
          v-for="option in THEME_OPTIONS"
          :key="option.value"
          class="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2.5 text-sm transition-colors hover:bg-muted/50 has-[:checked]:border-brand has-[:checked]:bg-brand-muted/40 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
        >
          <input
            type="radio"
            name="theme"
            class="sr-only"
            :value="option.value"
            :checked="theme === option.value"
            @change="setTheme(option.value)"
          />
          <component :is="option.icon" class="size-4 text-muted-foreground" aria-hidden="true" />
          <span>{{ option.label }}</span>
        </label>
      </fieldset>
    </section>

    <section class="flex flex-col gap-3" aria-labelledby="defaults-heading">
      <h2 id="defaults-heading" class="text-sm font-medium">任务视图</h2>

      <div class="grid gap-3 sm:grid-cols-2">
        <div class="grid gap-1.5">
          <Label for="default-view">默认视图</Label>
          <Select :model-value="defaultView" @update:model-value="setDefaultView">
            <SelectTrigger id="default-view" class="w-full">
              <SelectValue placeholder="选择默认视图" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem v-for="item in TASK_VIEWS" :key="item.value" :value="item.value">
                {{ item.label }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="grid gap-1.5">
          <Label for="default-sort">默认排序</Label>
          <Select :model-value="defaultSort" @update:model-value="setDefaultSort">
            <SelectTrigger id="default-sort" class="w-full">
              <SelectValue placeholder="选择默认排序" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem v-for="item in SORT_OPTIONS" :key="item.value" :value="item.value">
                {{ item.label }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </section>

    <section class="flex flex-col gap-3" aria-labelledby="data-heading">
      <h2 id="data-heading" class="text-sm font-medium">数据</h2>
      <p class="text-xs text-muted-foreground">
        数据保存在当前浏览器中。上次导出：{{ lastExportLabel }}。浏览器本地存储不等于备份，建议定期导出 JSON 并保存到其他安全位置。
      </p>

      <div class="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" @click="exportJson">
          <Download aria-hidden="true" />
          导出 JSON
        </Button>

        <Button variant="outline" size="sm" as-child>
          <label class="cursor-pointer">
            <Upload aria-hidden="true" />
            {{ isImporting ? '导入中…' : '导入 JSON' }}
            <input
              type="file"
              accept="application/json,.json"
              class="sr-only"
              :disabled="isImporting"
              @change="onFileChange"
            />
          </label>
        </Button>

        <Button variant="destructive" size="sm" @click="clearOpen = true">
          <Trash2 aria-hidden="true" />
          清空数据
        </Button>
      </div>

      <div v-if="importMessage" class="flex flex-wrap items-center gap-2" role="status">
        <p class="text-xs" :class="importMessage.ok ? 'text-success' : 'text-destructive'">
          {{ importMessage.message }}
        </p>
        <Button
          v-if="lastBackupId"
          variant="ghost"
          size="xs"
          @click="askRestore(lastBackupId, '导入前')"
        >
          撤销导入
        </Button>
      </div>
    </section>

    <section
      v-if="store.backups.length"
      class="flex flex-col gap-2"
      aria-labelledby="backups-heading"
    >
      <h2 id="backups-heading" class="text-sm font-medium">自动备份</h2>
      <p class="text-xs text-muted-foreground">
        导入前自动保存的数据快照，最多保留 3 份。
      </p>

      <ul class="overflow-hidden rounded-xl border border-border">
        <li
          v-for="backup in store.backups"
          :key="backup.id"
          class="flex items-center gap-3 border-b border-border/70 px-3 py-2 last:border-b-0"
        >
          <span class="min-w-0 flex-1 truncate text-xs">
            {{ formatDateTime(backup.createdAt) }}
          </span>
          <span class="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
            {{ backup.taskCount }} 任务 · {{ backup.categoryCount }} 分类
          </span>
          <Button
            variant="ghost"
            size="xs"
            :aria-label="`恢复 ${formatDateTime(backup.createdAt)} 的备份`"
            @click="askRestore(backup.id, formatDateTime(backup.createdAt))"
          >
            恢复
          </Button>
        </li>
      </ul>
    </section>

    <section class="flex flex-col gap-1" aria-labelledby="about-heading">
      <h2 id="about-heading" class="text-sm font-medium">关于</h2>
      <p class="text-xs text-muted-foreground">
        My Todo 第一版。数据仅保存在本机浏览器，不会上传到任何服务器。
      </p>
    </section>

    <!-- 导入预览 -->
    <Dialog v-model:open="previewOpen">
      <DialogContent class="gap-4 p-5 sm:max-w-md">
        <DialogHeader class="gap-1">
          <DialogTitle>导入预览</DialogTitle>
          <DialogDescription>{{ pendingImport?.fileName }}</DialogDescription>
        </DialogHeader>

        <dl
          class="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border text-xs sm:grid-cols-4"
        >
          <div class="bg-popover px-3 py-2">
            <dt class="text-muted-foreground">任务</dt>
            <dd class="font-mono text-sm tabular-nums">
              {{ pendingImport?.summary.taskCount }}
            </dd>
          </div>
          <div class="bg-popover px-3 py-2">
            <dt class="text-muted-foreground">分类</dt>
            <dd class="font-mono text-sm tabular-nums">
              {{ pendingImport?.summary.categoryCount }}
            </dd>
          </div>
          <div class="bg-popover px-3 py-2">
            <dt class="text-muted-foreground">子任务</dt>
            <dd class="font-mono text-sm tabular-nums">
              {{ pendingImport?.summary.subtaskCount }}
            </dd>
          </div>
          <div class="bg-popover px-3 py-2">
            <dt class="text-muted-foreground">设置</dt>
            <dd class="font-mono text-sm tabular-nums">
              {{ pendingImport?.summary.settingCount }}
            </dd>
          </div>
        </dl>

        <ul
          v-if="pendingImport?.summary.sampleTitles.length"
          class="flex flex-col gap-1 text-xs text-muted-foreground"
        >
          <li
            v-for="title in pendingImport.summary.sampleTitles"
            :key="title"
            class="truncate"
          >
            {{ title }}
          </li>
        </ul>

        <fieldset class="grid gap-2">
          <legend class="mb-1 text-sm leading-none font-medium">导入方式</legend>
          <label
            v-for="mode in IMPORT_MODES"
            :key="mode.value"
            class="flex cursor-pointer gap-2 rounded-lg border border-border px-3 py-2 transition-colors hover:bg-muted/50 has-[:checked]:border-brand has-[:checked]:bg-brand-muted/40 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
          >
            <input
              v-model="importMode"
              type="radio"
              name="import-mode"
              class="mt-0.5 size-4 shrink-0 accent-brand"
              :value="mode.value"
            />
            <span class="flex flex-col gap-0.5 text-xs">
              <span class="text-sm font-medium text-foreground">{{ mode.label }}</span>
              <span class="text-muted-foreground">{{ mode.description }}</span>
            </span>
          </label>
        </fieldset>

        <p class="text-xs text-muted-foreground">
          导入前会自动备份当前数据，导入后可以撤销。
        </p>

        <DialogFooter class="gap-2">
          <DialogClose as-child>
            <Button type="button" variant="ghost">取消</Button>
          </DialogClose>
          <Button type="button" @click="confirmImport">确认导入</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- 恢复备份确认 -->
    <AlertDialog v-model:open="restoreOpen">
      <AlertDialogContent class="sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>恢复备份？</AlertDialogTitle>
          <AlertDialogDescription>
            当前的任务、分类和子任务会被{{ restoreTarget?.label }}的备份内容替换，此操作无法撤销。
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>取消</AlertDialogCancel>
          <AlertDialogAction @click="confirmRestore">恢复备份</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <!-- 清空确认 -->
    <AlertDialog v-model:open="clearOpen">
      <AlertDialogContent class="sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>清空所有数据？</AlertDialogTitle>
          <AlertDialogDescription>
            将删除全部 {{ store.counts.total }} 个任务、{{ store.categories.length }} 个分类和所有自动备份，此操作无法撤销。建议先导出备份。
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>取消</AlertDialogCancel>
          <AlertDialogAction variant="destructive" @click="confirmClear">
            清空数据
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
