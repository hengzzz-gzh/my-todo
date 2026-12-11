import { computed } from 'vue'
import dayjs from 'dayjs'

import { formatDateTime } from '@/lib/format'
import { useSettingsStore } from '@/stores/settingsStore'
import { useTaskStore } from '@/stores/taskStore'

const REMINDER_DAYS = 7
const SNOOZE_DAYS = 3

// 备份提醒：从未导出或距离上次导出超过 7 天时提示用户。
// 浏览器本地存储不等于备份，文件需要保存到其他位置。
export function useBackupReminder() {
  const store = useTaskStore()
  const settingsStore = useSettingsStore()

  const lastExportAt = computed(() => settingsStore.get('lastExportAt'))

  const lastExportLabel = computed(() =>
    lastExportAt.value ? formatDateTime(lastExportAt.value) : '从未导出'
  )

  const shouldRemind = computed(() => {
    if (store.counts.total === 0) return false
    const dismissedAt = settingsStore.get('backupReminderDismissedAt')
    if (dismissedAt && dayjs().diff(dayjs(dismissedAt), 'day') < SNOOZE_DAYS) {
      return false
    }
    if (!lastExportAt.value) return true
    return dayjs().diff(dayjs(lastExportAt.value), 'day') >= REMINDER_DAYS
  })

  function snooze() {
    settingsStore.set('backupReminderDismissedAt', new Date().toISOString())
  }

  return { shouldRemind, lastExportAt, lastExportLabel, snooze }
}
