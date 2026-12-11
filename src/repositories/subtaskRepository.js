import { db } from '@/db'

// 子任务数据访问层：封装对 subtasks 表的全部读写。

export const subtaskRepository = {
  getAll() {
    return db.subtasks.toArray()
  },

  getByTaskId(taskId) {
    return db.subtasks.where('taskId').equals(taskId).toArray()
  },

  async add(subtask) {
    await db.subtasks.add(subtask)
    return subtask
  },

  async update(id, patch) {
    await db.subtasks.update(id, patch)
    return db.subtasks.get(id)
  },

  async put(subtask) {
    await db.subtasks.put(subtask)
    return subtask
  },

  async bulkPut(subtasks) {
    await db.subtasks.bulkPut(subtasks)
  },

  async remove(id) {
    await db.subtasks.delete(id)
  },

  clear() {
    return db.subtasks.clear()
  }
}
