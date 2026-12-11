import Dexie from 'dexie'

// 本地数据层：Dexie + IndexedDB。
// 只有 src/repositories/ 允许直接访问这里的实例，页面与 Store 不直接操作数据库。

export const db = new Dexie('MyTodoDB')

// 版本 1：初始结构。
// 索引写法：第一个字段是主键，其余是索引字段。
db.version(1).stores({
  tasks: 'id, status, priority, dueDate, categoryId, createdAt',
  categories: 'id, name, createdAt',
  settings: 'key'
})

// 版本 2：新增子任务表，通过 taskId 关联父任务。
// 原有表结构不变，旧数据无需迁移。
db.version(2).stores({
  subtasks: 'id, taskId, order'
})

// 版本 3：新增备份表，导入前自动保存当前数据快照。
db.version(3).stores({
  backups: 'id, createdAt'
})

// 后续升级示例（不要删除或重建数据库）：
// db.version(4).stores({ tasks: 'id, status, priority, dueDate, categoryId, createdAt, order' })
//   .upgrade((tx) => tx.table('tasks').toCollection().modify((task) => { task.order = 0 }))

// 其他标签页升级数据库时关闭当前连接，避免阻塞升级
db.on('versionchange', () => {
  db.close()
})
