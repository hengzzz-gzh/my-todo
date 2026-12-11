import { db } from '@/db'

// 设置数据访问层：key/value 结构，保存主题、默认视图、排序方式等偏好。

function toRow(key, value) {
  return { key, value, updatedAt: new Date().toISOString() }
}

export const settingsRepository = {
  async get(key) {
    const row = await db.settings.get(key)
    return row?.value ?? null
  },

  async getAll() {
    const rows = await db.settings.toArray()
    return Object.fromEntries(rows.map((row) => [row.key, row.value]))
  },

  async set(key, value) {
    await db.settings.put(toRow(key, value))
  },

  setMany(entries) {
    return db.transaction('rw', db.settings, async () => {
      const rows = Object.entries(entries).map(([key, value]) => toRow(key, value))
      if (rows.length) await db.settings.bulkPut(rows)
    })
  },

  async remove(key) {
    await db.settings.delete(key)
  },

  clear() {
    return db.settings.clear()
  }
}
