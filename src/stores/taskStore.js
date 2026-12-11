import { computed, ref, toRaw } from 'vue'
import { defineStore } from 'pinia'
import { toast } from 'vue-sonner'

import { describeDbError } from '@/lib/db-error'
import { SORT_OPTIONS, TASK_VIEWS } from '@/lib/task-meta'
import { backupRepository } from '@/repositories/backupRepository'
import { categoryRepository } from '@/repositories/categoryRepository'
import { dataRepository } from '@/repositories/dataRepository'
import { settingsRepository } from '@/repositories/settingsRepository'
import { subtaskRepository } from '@/repositories/subtaskRepository'
import { taskRepository } from '@/repositories/taskRepository'
import {
  applySubtaskToggle,
  applyToggle,
  buildTodayGroups,
  computeCategoryCounts,
  computeCategoryStats,
  computeCompletionRate,
  computeCounts,
  computePriorityStats,
  computeSubtaskProgress,
  computeSubtasksByTaskId,
  computeTodayProgress,
  computeUpcoming,
  computeWeeklyTrend,
  createCategoryRecord,
  createSubtaskRecord,
  createTaskRecord,
  filterTasks,
  groupTasks,
  mergeData,
  nextSubtaskOrder,
  sortTasks,
  summarizeImport,
  validateImportData
} from '@/services/taskRules'
import { useSettingsStore } from '@/stores/settingsStore'

const DEFAULT_FILTERS = {
  view: 'all',
  search: '',
  priority: 'all',
  categoryId: 'all',
  dateRange: 'all',
  sort: 'due'
}

function isValidOption(options, value) {
  return options.some((item) => item.value === value)
}

export const useTaskStore = defineStore('task', () => {
  // 运行时状态，真实数据持久化在 IndexedDB
  const tasks = ref([])
  const categories = ref([])
  const subtasks = ref([])
  const backups = ref([])
  const filters = ref({ ...DEFAULT_FILTERS })
  const isLoading = ref(false)
  const isReady = ref(false)
  const dbError = ref('')

  const categoryMap = computed(
    () => new Map(categories.value.map((category) => [category.id, category]))
  )
  const categoryCounts = computed(() => computeCategoryCounts(tasks.value))
  const subtasksByTaskId = computed(() => computeSubtasksByTaskId(subtasks.value))
  const subtaskProgress = computed(() => computeSubtaskProgress(subtasks.value))

  // 所有页面共用的统计口径，统一在此计算
  const counts = computed(() => computeCounts(tasks.value))
  const todayProgress = computed(() => computeTodayProgress(tasks.value))
  const completionRate = computed(() => computeCompletionRate(tasks.value))
  const priorityStats = computed(() => computePriorityStats(tasks.value))
  const categoryStats = computed(() => computeCategoryStats(tasks.value, categories.value))
  const weeklyTrend = computed(() => computeWeeklyTrend(tasks.value))
  const todayGroups = computed(() => buildTodayGroups(tasks.value))
  const upcoming = computed(() => computeUpcoming(tasks.value))

  const filteredTasks = computed(() =>
    sortTasks(
      filterTasks(tasks.value, filters.value, categories.value),
      filters.value.sort
    )
  )
  const groupedTasks = computed(() =>
    groupTasks(filteredTasks.value, { sort: filters.value.sort })
  )

  const hasActiveFilters = computed(
    () =>
      filters.value.search.trim() !== '' ||
      filters.value.priority !== 'all' ||
      filters.value.categoryId !== 'all' ||
      filters.value.dateRange !== 'all'
  )

  // 页面初始化：从 IndexedDB 加载任务、分类和默认视图偏好
  async function init() {
    if (isReady.value || isLoading.value) return
    isLoading.value = true
    try {
      const [loadedTasks, loadedCategories, loadedSubtasks] = await Promise.all([
        taskRepository.getAll(),
        categoryRepository.getAll(),
        subtaskRepository.getAll()
      ])
      tasks.value = loadedTasks
      categories.value = loadedCategories
      subtasks.value = loadedSubtasks
      backups.value = await backupRepository.getAll()

      const settings = useSettingsStore()
      const defaultView = settings.get('defaultView')
      const defaultSort = settings.get('sort')
      filters.value = {
        ...DEFAULT_FILTERS,
        view: isValidOption(TASK_VIEWS, defaultView) ? defaultView : 'all',
        sort: isValidOption(SORT_OPTIONS, defaultSort) ? defaultSort : 'due'
      }
      dbError.value = ''
      isReady.value = true
    } catch (err) {
      console.error(err)
      dbError.value = describeDbError(err)
    } finally {
      isLoading.value = false
    }
  }

  // 统一处理写入失败：提示用户并保持本地状态不变
  async function persist(operation, message) {
    try {
      await operation()
      return true
    } catch (err) {
      console.error(err)
      dbError.value = describeDbError(err)
      toast.error(`${message}：${dbError.value}`)
      return false
    }
  }

  async function createTask(payload) {
    const task = createTaskRecord(payload)
    const ok = await persist(() => taskRepository.add(task), '任务创建失败')
    if (!ok) return null
    tasks.value.unshift(task)
    return task
  }

  async function updateTask(id, patch) {
    const task = tasks.value.find((item) => item.id === id)
    if (!task) return null
    const nextPatch = { ...patch, updatedAt: new Date().toISOString() }
    const ok = await persist(() => taskRepository.update(id, nextPatch), '任务更新失败')
    if (!ok) return null
    Object.assign(task, nextPatch)
    return task
  }

  async function deleteTask(id) {
    const index = tasks.value.findIndex((item) => item.id === id)
    if (index === -1) return null
    const task = tasks.value[index]
    const related = subtasksByTaskId.value.get(id) ?? []
    const ok = await persist(
      () => taskRepository.removeWithSubtasks(id),
      '任务删除失败'
    )
    if (!ok) return null
    tasks.value.splice(index, 1)
    subtasks.value = subtasks.value.filter((subtask) => subtask.taskId !== id)
    return { task, index, subtasks: related }
  }

  async function restoreTask(task, index = 0, relatedSubtasks = []) {
    const ok = await persist(
      () =>
        taskRepository.restoreWithSubtasks(
          toRaw(task),
          relatedSubtasks.map((subtask) => toRaw(subtask))
        ),
      '任务恢复失败'
    )
    if (!ok) return null
    tasks.value.splice(Math.min(index, tasks.value.length), 0, task)
    if (relatedSubtasks.length) subtasks.value.push(...relatedSubtasks)
    return task
  }

  async function toggleTask(id) {
    const task = tasks.value.find((item) => item.id === id)
    if (!task) return null
    const patch = applyToggle(task)
    const ok = await persist(() => taskRepository.update(id, patch), '任务状态更新失败')
    if (!ok) return null
    Object.assign(task, patch)
    return task
  }

  async function createCategory(payload) {
    const category = createCategoryRecord(payload)
    const ok = await persist(() => categoryRepository.add(category), '分类创建失败')
    if (!ok) return null
    categories.value.push(category)
    return category
  }

  async function updateCategory(id, patch) {
    const category = categories.value.find((item) => item.id === id)
    if (!category) return null
    const nextPatch = { ...patch, updatedAt: new Date().toISOString() }
    const ok = await persist(() => categoryRepository.update(id, nextPatch), '分类更新失败')
    if (!ok) return null
    Object.assign(category, nextPatch)
    return category
  }

  async function deleteCategory(id) {
    const ok = await persist(
      () => categoryRepository.removeWithTasks(id),
      '分类删除失败'
    )
    if (!ok) return false
    categories.value = categories.value.filter((item) => item.id !== id)
    for (const task of tasks.value) {
      if (task.categoryId === id) task.categoryId = null
    }
    if (filters.value.categoryId === id) filters.value.categoryId = 'all'
    return true
  }

  async function createSubtask(taskId, title) {
    const trimmed = title.trim()
    if (!trimmed) return null
    const existing = subtasksByTaskId.value.get(taskId) ?? []
    const subtask = createSubtaskRecord({
      taskId,
      title: trimmed,
      order: nextSubtaskOrder(existing)
    })
    const ok = await persist(() => subtaskRepository.add(subtask), '子任务创建失败')
    if (!ok) return null
    subtasks.value.push(subtask)
    return subtask
  }

  async function updateSubtask(id, patch) {
    const subtask = subtasks.value.find((item) => item.id === id)
    if (!subtask) return null
    const nextPatch = { ...patch, updatedAt: new Date().toISOString() }
    const ok = await persist(
      () => subtaskRepository.update(id, nextPatch),
      '子任务更新失败'
    )
    if (!ok) return null
    Object.assign(subtask, nextPatch)
    return subtask
  }

  async function toggleSubtask(id) {
    const subtask = subtasks.value.find((item) => item.id === id)
    if (!subtask) return null
    const patch = applySubtaskToggle(subtask)
    const ok = await persist(
      () => subtaskRepository.update(id, patch),
      '子任务状态更新失败'
    )
    if (!ok) return null
    Object.assign(subtask, patch)
    return subtask
  }

  async function removeSubtask(id) {
    const index = subtasks.value.findIndex((item) => item.id === id)
    if (index === -1) return null
    const subtask = subtasks.value[index]
    const ok = await persist(() => subtaskRepository.remove(id), '子任务删除失败')
    if (!ok) return null
    subtasks.value.splice(index, 1)
    return { subtask, index }
  }

  async function restoreSubtask(subtask, index = 0) {
    const ok = await persist(
      () => subtaskRepository.put(toRaw(subtask)),
      '子任务恢复失败'
    )
    if (!ok) return null
    subtasks.value.splice(Math.min(index, subtasks.value.length), 0, subtask)
    return subtask
  }

  function setFilters(patch) {
    filters.value = { ...filters.value, ...patch }
  }

  function resetFilters() {
    filters.value = { ...DEFAULT_FILTERS, view: filters.value.view, sort: filters.value.sort }
  }

  // 导出：从 IndexedDB 读取完整数据
  async function exportData() {
    const [allTasks, allCategories, allSubtasks, settings] = await Promise.all([
      taskRepository.getAll(),
      categoryRepository.getAll(),
      subtaskRepository.getAll(),
      settingsRepository.getAll()
    ])
    return {
      app: 'my-todo',
      version: 1,
      exportedAt: new Date().toISOString(),
      tasks: allTasks,
      categories: allCategories,
      subtasks: allSubtasks,
      settings
    }
  }

  // 导入预览：只校验和统计，不改动任何数据
  function previewImport(data) {
    const result = validateImportData(data)
    if (!result.ok) return result
    return { ok: true, message: '', summary: summarizeImport(data) }
  }

  async function loadBackups() {
    try {
      backups.value = await backupRepository.getAll()
    } catch (err) {
      console.error(err)
      dbError.value = describeDbError(err)
    }
  }

  async function createBackup(reason) {
    const snapshot = await dataRepository.snapshot()
    const backup = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      reason,
      taskCount: snapshot.tasks.length,
      categoryCount: snapshot.categories.length,
      subtaskCount: snapshot.subtasks.length,
      ...snapshot
    }
    await backupRepository.create(backup)
    return backup
  }

  // 导入：校验 → 备份当前数据 → 单事务写入 → 更新状态。
  // 备份失败时取消导入，写入失败时事务回滚，原数据保持完好。
  async function importData(rawData, { mode = 'merge' } = {}) {
    // 导入数据可能经由响应式对象传入，先转成纯 JSON 再写库，
    // 否则 IndexedDB 会因无法克隆代理对象而抛 DataCloneError
    const data = JSON.parse(JSON.stringify(rawData))

    const result = validateImportData(data)
    if (!result.ok) return result

    let backup
    try {
      backup = await createBackup('before-import')
    } catch (err) {
      console.error(err)
      return { ok: false, message: `备份当前数据失败，已取消导入：${describeDbError(err)}` }
    }

    let next
    try {
      next =
        mode === 'replace'
          ? {
              tasks: data.tasks,
              categories: data.categories,
              subtasks: data.subtasks ?? [],
              settings: data.settings ?? null
            }
          : mergeData(await dataRepository.snapshot(), data)
      await dataRepository.replaceAll(next)
    } catch (err) {
      console.error(err)
      dbError.value = describeDbError(err)
      await loadBackups()
      return { ok: false, message: `导入失败，原数据未受影响：${dbError.value}` }
    }

    tasks.value = next.tasks
    categories.value = next.categories
    subtasks.value = next.subtasks
    if (next.settings) await useSettingsStore().load()
    await loadBackups()

    return {
      ok: true,
      backupId: backup.id,
      message:
        mode === 'replace'
          ? `已覆盖导入 ${next.tasks.length} 个任务、${next.categories.length} 个分类`
          : `已合并导入，现有 ${next.tasks.length} 个任务、${next.categories.length} 个分类`
    }
  }

  // 用导入前的备份快照恢复数据
  async function restoreBackup(id) {
    let backup
    try {
      backup = await backupRepository.getById(id)
    } catch (err) {
      console.error(err)
      dbError.value = describeDbError(err)
      return false
    }
    if (!backup) return false

    const ok = await persist(
      () =>
        dataRepository.replaceAll({
          tasks: backup.tasks,
          categories: backup.categories,
          subtasks: backup.subtasks,
          settings: backup.settings
        }),
      '恢复备份失败'
    )
    if (!ok) return false

    tasks.value = backup.tasks
    categories.value = backup.categories
    subtasks.value = backup.subtasks
    await useSettingsStore().load()
    return true
  }

  async function clearAll() {
    const ok = await persist(() => dataRepository.clearAll(), '数据清空失败')
    if (!ok) return false
    tasks.value = []
    categories.value = []
    subtasks.value = []
    backups.value = []
    return true
  }

  function dismissDbError() {
    dbError.value = ''
  }

  return {
    tasks,
    categories,
    subtasks,
    backups,
    filters,
    isLoading,
    isReady,
    dbError,
    categoryMap,
    categoryCounts,
    subtasksByTaskId,
    subtaskProgress,
    counts,
    todayProgress,
    completionRate,
    priorityStats,
    categoryStats,
    weeklyTrend,
    todayGroups,
    upcoming,
    filteredTasks,
    groupedTasks,
    hasActiveFilters,
    sortTasks,
    init,
    createTask,
    updateTask,
    deleteTask,
    restoreTask,
    toggleTask,
    createCategory,
    updateCategory,
    deleteCategory,
    createSubtask,
    updateSubtask,
    toggleSubtask,
    removeSubtask,
    restoreSubtask,
    setFilters,
    resetFilters,
    exportData,
    previewImport,
    importData,
    restoreBackup,
    loadBackups,
    clearAll,
    dismissDbError
  }
})
