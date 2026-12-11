import { db } from '@/db'

// 跨表数据访问：导入与清空需要同时操作多张表，放在同一事务内保证原子性。

function toSettingRows(settings) {
  const updatedAt = new Date().toISOString()
  return Object.entries(settings).map(([key, value]) => ({ key, value, updatedAt }))
}

export const dataRepository = {
  // 整库替换：任何一步失败都会回滚，原数据保持完好
  replaceAll({ tasks = [], categories = [], settings = null, subtasks = [] }) {
    return db.transaction(
      'rw',
      db.tasks,
      db.categories,
      db.subtasks,
      db.settings,
      async () => {
        await db.tasks.clear()
        await db.categories.clear()
        await db.subtasks.clear()
        if (tasks.length) await db.tasks.bulkPut(tasks)
        if (categories.length) await db.categories.bulkPut(categories)
        if (subtasks.length) await db.subtasks.bulkPut(subtasks)
        if (settings) await db.settings.bulkPut(toSettingRows(settings))
      }
    )
  },

  // 读取当前完整数据，用于生成备份快照
  async snapshot() {
    const [tasks, categories, subtasks, settings] = await Promise.all([
      db.tasks.toArray(),
      db.categories.toArray(),
      db.subtasks.toArray(),
      db.settings.toArray()
    ])
    return {
      tasks,
      categories,
      subtasks,
      settings: Object.fromEntries(settings.map((row) => [row.key, row.value]))
    }
  },

  // 清空任务、分类、子任务和备份记录，保留用户设置
  clearAll() {
    return db.transaction(
      'rw',
      db.tasks,
      db.categories,
      db.subtasks,
      db.backups,
      async () => {
        await db.tasks.clear()
        await db.categories.clear()
        await db.subtasks.clear()
        await db.backups.clear()
      }
    )
  }
}
