import { db } from '@/db'

// 备份数据访问层：保存导入前的数据快照，用于撤销错误的导入。
// 只保留最近几份，避免快照长期占用存储空间。

const MAX_BACKUPS = 3

export const backupRepository = {
  getAll() {
    return db.backups.orderBy('createdAt').reverse().toArray()
  },

  getById(id) {
    return db.backups.get(id)
  },

  create(backup) {
    return db.transaction('rw', db.backups, async () => {
      await db.backups.put(backup)
      const all = await db.backups.orderBy('createdAt').reverse().toArray()
      const stale = all.slice(MAX_BACKUPS)
      if (stale.length) await db.backups.bulkDelete(stale.map((item) => item.id))
    })
  },

  async remove(id) {
    await db.backups.delete(id)
  },

  clear() {
    return db.backups.clear()
  }
}
