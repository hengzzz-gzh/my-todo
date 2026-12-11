import { toast } from 'vue-sonner'

import { describeDbError } from '@/lib/db-error'
import { todayStr } from '@/lib/format'
import { useSettingsStore } from '@/stores/settingsStore'
import { useTaskStore } from '@/stores/taskStore'

// 导出当前全部数据为 JSON 文件，并记录上次导出时间。
// 设置页和备份提醒横幅共用这一份逻辑。
export function useDataExport() {
  const store = useTaskStore()
  const settingsStore = useSettingsStore()

  async function exportJson() {
    try {
      const data = await store.exportData()
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json'
      })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `my-todo-${todayStr()}.json`
      link.click()
      URL.revokeObjectURL(url)
      await settingsStore.set('lastExportAt', data.exportedAt)
      toast.success('数据已导出，请把文件保存到其他安全位置')
      return true
    } catch (err) {
      console.error(err)
      toast.error(`导出失败：${describeDbError(err)}`)
      return false
    }
  }

  return { exportJson }
}
