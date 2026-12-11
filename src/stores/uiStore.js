import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useUiStore = defineStore('ui', () => {
  const taskDialogOpen = ref(false)
  const editingTaskId = ref(null)
  const mobileNavOpen = ref(false)
  // 由任务页消费：置为 true 后任务页把焦点交给搜索框
  const searchFocusPending = ref(false)

  function openNewTask() {
    editingTaskId.value = null
    taskDialogOpen.value = true
  }

  function openEditTask(id) {
    editingTaskId.value = id
    taskDialogOpen.value = true
  }

  function closeTaskDialog() {
    taskDialogOpen.value = false
  }

  function requestSearchFocus() {
    searchFocusPending.value = true
  }

  return {
    taskDialogOpen,
    editingTaskId,
    mobileNavOpen,
    searchFocusPending,
    openNewTask,
    openEditTask,
    closeTaskDialog,
    requestSearchFocus
  }
})
