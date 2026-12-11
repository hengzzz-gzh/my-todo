import { db } from '@/db'

// 分类数据访问层：封装对 categories 表的全部读写。

export const categoryRepository = {
  getAll() {
    return db.categories.toArray()
  },

  getById(id) {
    return db.categories.get(id)
  },

  async add(category) {
    await db.categories.add(category)
    return category
  },

  async update(id, patch) {
    await db.categories.update(id, patch)
    return db.categories.get(id)
  },

  async remove(id) {
    await db.categories.delete(id)
  },

  clear() {
    return db.categories.clear()
  },

  // 删除分类的同时把关联任务的 categoryId 置空，两步在同一事务内完成
  removeWithTasks(id) {
    return db.transaction('rw', db.categories, db.tasks, async () => {
      await db.categories.delete(id)
      const affected = await db.tasks.where('categoryId').equals(id).toArray()
      if (!affected.length) return
      const updatedAt = new Date().toISOString()
      await db.tasks.bulkPut(
        affected.map((task) => ({ ...task, categoryId: null, updatedAt }))
      )
    })
  }
}
