import dayjs from 'dayjs'

import { formatWeekday, isOverdue, isToday, isWithinDays } from '@/lib/format'
import { PRIORITIES } from '@/lib/task-meta'

// 任务业务规则：筛选、排序、分组、统计与记录构造。
// 纯函数，不依赖 Vue 或数据库，Store 只负责持有状态并调用这些规则。

const PRIORITY_WEIGHT = { high: 3, medium: 2, low: 1 }
const FAR_FUTURE = '9999-12-31'

const DATE_GROUPS = [
  { key: 'overdue', label: '已逾期' },
  { key: 'today', label: '今天' },
  { key: 'tomorrow', label: '明天' },
  { key: 'later', label: '之后' },
  { key: 'someday', label: '无截止日期' },
  { key: 'done', label: '已完成' }
]

function dueValue(task) {
  return dayjs(task.dueDate ?? FAR_FUTURE).valueOf()
}

function isPending(task) {
  return task.status === 'todo'
}

function isDueToday(task) {
  return isToday(task.dueDate)
}

function isOverdueTask(task) {
  return isPending(task) && isOverdue(task.dueDate)
}

export function filterTasks(tasks, filters = {}, categories = []) {
  const {
    view = 'all',
    search = '',
    priority = 'all',
    categoryId = 'all',
    dateRange = 'all'
  } = filters
  const keyword = search.trim().toLowerCase()
  const categoryNames = new Map(
    categories.map((category) => [category.id, category.name])
  )

  return tasks.filter((task) => {
    if (view === 'pending' && !isPending(task)) return false
    if (view === 'completed' && task.status !== 'done') return false
    if (view === 'today' && !(isDueToday(task) || isOverdueTask(task))) return false
    if (priority !== 'all' && task.priority !== priority) return false
    if (categoryId !== 'all' && task.categoryId !== categoryId) return false
    if (dateRange === 'today' && !isDueToday(task)) return false
    if (dateRange === 'week' && !isWithinDays(task.dueDate, 7)) return false
    if (dateRange === 'overdue' && !isOverdueTask(task)) return false
    if (dateRange === 'none' && task.dueDate) return false
    if (keyword) {
      // 关键词同时匹配标题、描述和分类名称
      const categoryName = task.categoryId ? (categoryNames.get(task.categoryId) ?? '') : ''
      const haystack = `${task.title ?? ''} ${task.description ?? ''} ${categoryName}`.toLowerCase()
      if (!haystack.includes(keyword)) return false
    }
    return true
  })
}

export function sortTasks(tasks, sort = 'due') {
  const sorted = [...tasks]
  if (sort === 'priority') {
    sorted.sort(
      (a, b) =>
        PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority] ||
        dueValue(a) - dueValue(b)
    )
  } else if (sort === 'created') {
    sorted.sort((a, b) => dayjs(b.createdAt).valueOf() - dayjs(a.createdAt).valueOf())
  } else {
    sorted.sort(
      (a, b) =>
        dueValue(a) - dueValue(b) ||
        PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority]
    )
  }
  return sorted
}

export function groupTasks(tasks, { sort = 'due' } = {}) {
  if (sort === 'priority') {
    return PRIORITIES.map((item) => ({
      key: item.value,
      label: `${item.label}优先级`,
      tasks: tasks.filter((task) => task.priority === item.value)
    })).filter((group) => group.tasks.length > 0)
  }

  if (sort === 'created') {
    return [{ key: 'all', label: '全部任务', tasks }]
  }

  const groups = DATE_GROUPS.map((group) => ({ ...group, tasks: [] }))
  const index = new Map(groups.map((group) => [group.key, group]))

  for (const task of tasks) {
    if (task.status === 'done') {
      index.get('done').tasks.push(task)
    } else if (!task.dueDate) {
      index.get('someday').tasks.push(task)
    } else if (isOverdue(task.dueDate)) {
      index.get('overdue').tasks.push(task)
    } else if (isToday(task.dueDate)) {
      index.get('today').tasks.push(task)
    } else if (dayjs(task.dueDate).isSame(dayjs().add(1, 'day'), 'day')) {
      index.get('tomorrow').tasks.push(task)
    } else {
      index.get('later').tasks.push(task)
    }
  }

  return groups.filter((group) => group.tasks.length > 0)
}

// Dashboard 的今日任务分组：已逾期 / 今天 / 已完成
export function buildTodayGroups(tasks) {
  const groups = []
  const overdue = sortTasks(tasks.filter(isOverdueTask), 'due')
  const today = sortTasks(
    tasks.filter((task) => isPending(task) && isDueToday(task)),
    'priority'
  )
  const done = sortTasks(
    tasks.filter((task) => task.status === 'done' && isDueToday(task)),
    'priority'
  )

  if (overdue.length) groups.push({ key: 'overdue', label: '已逾期', tasks: overdue })
  if (today.length) groups.push({ key: 'today', label: '今天', tasks: today })
  if (done.length) groups.push({ key: 'done', label: '已完成', tasks: done })
  return groups
}

export function computeCounts(tasks) {
  const dueToday = tasks.filter(isDueToday)
  return {
    total: tasks.length,
    pending: tasks.filter(isPending).length,
    completed: tasks.filter((task) => task.status === 'done').length,
    todayTotal: dueToday.length,
    todayPending: dueToday.filter(isPending).length,
    todayCompleted: dueToday.filter((task) => task.status === 'done').length,
    overdue: tasks.filter(isOverdueTask).length
  }
}

export function computeTodayProgress(tasks) {
  const dueToday = tasks.filter(isDueToday)
  const done = dueToday.filter((task) => task.status === 'done').length
  return {
    total: dueToday.length,
    done,
    percent: dueToday.length === 0 ? 0 : Math.round((done / dueToday.length) * 100)
  }
}

export function computeCompletionRate(tasks) {
  if (tasks.length === 0) return 0
  const completed = tasks.filter((task) => task.status === 'done').length
  return Math.round((completed / tasks.length) * 100)
}

export function computeCategoryCounts(tasks) {
  const map = new Map()
  for (const task of tasks) {
    if (!task.categoryId) continue
    map.set(task.categoryId, (map.get(task.categoryId) ?? 0) + 1)
  }
  return map
}

export function computeCategoryStats(tasks, categories) {
  const counts = computeCategoryCounts(tasks)
  const total = tasks.length || 1
  return categories.map((category) => {
    const count = counts.get(category.id) ?? 0
    return { ...category, count, ratio: count / total }
  })
}

export function computePriorityStats(tasks) {
  const total = tasks.length || 1
  return PRIORITIES.map((item) => {
    const count = tasks.filter((task) => task.priority === item.value).length
    return { ...item, count, ratio: count / total }
  })
}

// 近 7 天每日完成任务数，统计基于真实 completedAt
export function computeWeeklyTrend(tasks) {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = dayjs().subtract(6 - index, 'day')
    const key = date.format('YYYY-MM-DD')
    const count = tasks.filter(
      (task) => task.completedAt && dayjs(task.completedAt).format('YYYY-MM-DD') === key
    ).length
    return { key, label: formatWeekday(date), count }
  })

  return {
    days,
    max: Math.max(1, ...days.map((day) => day.count)),
    total: days.reduce((sum, day) => sum + day.count, 0)
  }
}

// 未来 7 天内到期、且未逾期未到期的待办任务
export function computeUpcoming(tasks, limit = 5) {
  return sortTasks(
    tasks.filter(
      (task) =>
        isPending(task) &&
        task.dueDate &&
        !isToday(task.dueDate) &&
        !isOverdue(task.dueDate) &&
        isWithinDays(task.dueDate, 7)
    ),
    'due'
  ).slice(0, limit)
}

export function createTaskRecord(payload) {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    title: payload.title.trim(),
    description: payload.description?.trim() ?? '',
    status: 'todo',
    priority: payload.priority ?? 'medium',
    categoryId: payload.categoryId || null,
    dueDate: payload.dueDate || null,
    createdAt: now,
    updatedAt: now,
    completedAt: null
  }
}

export function createCategoryRecord(payload) {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    name: payload.name.trim(),
    color: payload.color,
    createdAt: now,
    updatedAt: now
  }
}

// 完成 / 取消完成时写回的字段
export function applyToggle(task) {
  const now = new Date().toISOString()
  if (task.status === 'done') {
    return { status: 'todo', completedAt: null, updatedAt: now }
  }
  return { status: 'done', completedAt: now, updatedAt: now }
}

export function createSubtaskRecord({ taskId, title, order }) {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    taskId,
    title: title.trim(),
    done: false,
    order,
    createdAt: now,
    updatedAt: now
  }
}

export function applySubtaskToggle(subtask) {
  return { done: !subtask.done, updatedAt: new Date().toISOString() }
}

// 按任务汇总子任务完成进度
export function computeSubtaskProgress(subtasks) {
  const map = new Map()
  for (const subtask of subtasks) {
    const entry = map.get(subtask.taskId) ?? { total: 0, done: 0 }
    entry.total += 1
    if (subtask.done) entry.done += 1
    map.set(subtask.taskId, entry)
  }
  return map
}

// 按任务分组并按 order 排序
export function computeSubtasksByTaskId(subtasks) {
  const sorted = [...subtasks].sort(
    (a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt)
  )
  const map = new Map()
  for (const subtask of sorted) {
    const list = map.get(subtask.taskId) ?? []
    list.push(subtask)
    map.set(subtask.taskId, list)
  }
  return map
}

export function nextSubtaskOrder(existing) {
  return existing.length ? Math.max(...existing.map((item) => item.order)) + 1 : 0
}

// 导入预览：只统计和抽样，不改动任何数据
export function summarizeImport(data) {
  return {
    taskCount: data.tasks.length,
    categoryCount: data.categories.length,
    subtaskCount: data.subtasks?.length ?? 0,
    settingCount: Object.keys(data.settings ?? {}).length,
    sampleTitles: data.tasks.slice(0, 5).map((task) => task.title),
    exportedAt: data.exportedAt ?? null
  }
}

function mergeById(current, incoming) {
  const map = new Map(current.map((item) => [item.id, item]))
  for (const item of incoming) map.set(item.id, item)
  return Array.from(map.values())
}

// 合并导入：保留现有记录，文件中同 id 的记录覆盖现有记录
export function mergeData(current, incoming) {
  return {
    tasks: mergeById(current.tasks, incoming.tasks),
    categories: mergeById(current.categories, incoming.categories),
    subtasks: mergeById(current.subtasks, incoming.subtasks ?? []),
    settings: { ...current.settings, ...(incoming.settings ?? {}) }
  }
}

const VALID_STATUS = ['todo', 'done']
const VALID_PRIORITY = ['low', 'medium', 'high']
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== ''
}

function isNullableString(value) {
  return value === null || value === undefined || typeof value === 'string'
}

function isValidTask(task) {
  return (
    Boolean(task) &&
    typeof task === 'object' &&
    isNonEmptyString(task.id) &&
    isNonEmptyString(task.title) &&
    isNullableString(task.description) &&
    VALID_STATUS.includes(task.status) &&
    VALID_PRIORITY.includes(task.priority) &&
    isNullableString(task.categoryId) &&
    (task.dueDate === null ||
      task.dueDate === undefined ||
      (typeof task.dueDate === 'string' && DATE_PATTERN.test(task.dueDate))) &&
    typeof task.createdAt === 'string' &&
    typeof task.updatedAt === 'string' &&
    isNullableString(task.completedAt)
  )
}

function isValidCategory(category) {
  return (
    Boolean(category) &&
    typeof category === 'object' &&
    isNonEmptyString(category.id) &&
    isNonEmptyString(category.name) &&
    typeof category.color === 'string'
  )
}

function isValidSubtask(subtask) {
  return (
    Boolean(subtask) &&
    typeof subtask === 'object' &&
    isNonEmptyString(subtask.id) &&
    isNonEmptyString(subtask.taskId) &&
    isNonEmptyString(subtask.title) &&
    typeof subtask.done === 'boolean' &&
    typeof subtask.order === 'number'
  )
}

// 导入前的格式、版本、字段类型与关联关系校验，校验不通过时不得改动现有数据
export function validateImportData(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, message: '文件内容不是有效的 JSON 对象，请检查后重试' }
  }
  if (data.app !== 'my-todo' || data.version !== 1) {
    return { ok: false, message: '不是 My Todo 导出的文件，或版本不兼容，请重新导出后再试' }
  }
  if (!Array.isArray(data.tasks) || !Array.isArray(data.categories)) {
    return { ok: false, message: '文件缺少 tasks 或 categories 数据，请确认导出文件完整' }
  }
  if (
    data.settings !== undefined &&
    (data.settings === null || typeof data.settings !== 'object' || Array.isArray(data.settings))
  ) {
    return { ok: false, message: '设置数据格式不正确，请确认导出文件未被修改' }
  }
  if (!data.tasks.every(isValidTask)) {
    return {
      ok: false,
      message: '任务数据字段缺失或类型不正确，请确认导出文件未被修改'
    }
  }
  if (!data.categories.every(isValidCategory)) {
    return {
      ok: false,
      message: '分类数据字段缺失或类型不正确，请确认导出文件未被修改'
    }
  }
  const taskIds = new Set(data.tasks.map((task) => task.id))
  if (taskIds.size !== data.tasks.length) {
    return { ok: false, message: '任务 id 存在重复，请确认导出文件未被修改' }
  }
  const categoryIds = new Set(data.categories.map((category) => category.id))
  if (categoryIds.size !== data.categories.length) {
    return { ok: false, message: '分类 id 存在重复，请确认导出文件未被修改' }
  }
  const dangling = data.tasks.find(
    (task) => task.categoryId && !categoryIds.has(task.categoryId)
  )
  if (dangling) {
    return { ok: false, message: '存在指向不存在分类的任务，请确认导出文件完整' }
  }

  // 子任务为可选字段，旧版本导出的文件没有这一项时按空列表处理
  if (data.subtasks !== undefined) {
    if (!Array.isArray(data.subtasks)) {
      return { ok: false, message: '子任务数据格式不正确，请确认导出文件未被修改' }
    }
    if (!data.subtasks.every(isValidSubtask)) {
      return { ok: false, message: '子任务数据字段缺失或类型不正确，请确认导出文件未被修改' }
    }
    const subtaskIds = new Set(data.subtasks.map((subtask) => subtask.id))
    if (subtaskIds.size !== data.subtasks.length) {
      return { ok: false, message: '子任务 id 存在重复，请确认导出文件未被修改' }
    }
    const orphan = data.subtasks.find((subtask) => !taskIds.has(subtask.taskId))
    if (orphan) {
      return { ok: false, message: '存在指向不存在任务的子任务，请确认导出文件完整' }
    }
  }

  return { ok: true, message: '' }
}
