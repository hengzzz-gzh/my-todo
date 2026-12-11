import { db } from '@/db'

// 任务数据访问层：封装对 tasks 表的全部读写。

export const taskRepository = {
  getAll() {
    return db.tasks.toArray()
  },

  getById(id) {
    return db.tasks.get(id)
  },

  async add(task) {
    await db.tasks.add(task)
    return task
  },

  async update(id, patch) {
    await db.tasks.update(id, patch)
    return db.tasks.get(id)
  },

  async put(task) {
    await db.tasks.put(task)
    return task
  },

  async remove(id) {
    await db.tasks.delete(id)
  },

  // 删除任务时级联删除其子任务，两步在同一事务内完成
  removeWithSubtasks(id) {
    return db.transaction('rw', db.tasks, db.subtasks, async () => {
      await db.tasks.delete(id)
      await db.subtasks.where('taskId').equals(id).delete()
    })
  },

  // 撤销删除：任务与其子任务一起恢复
  restoreWithSubtasks(task, subtasks = []) {
    return db.transaction('rw', db.tasks, db.subtasks, async () => {
      await db.tasks.put(task)
      if (subtasks.length) await db.subtasks.bulkPut(subtasks)
    })
  },

  async bulkPut(tasks) {
    await db.tasks.bulkPut(tasks)
  },

  clear() {
    return db.tasks.clear()
  },

  count() {
    return db.tasks.count()
  }
}
