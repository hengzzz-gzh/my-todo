import { onBeforeUnmount, onMounted } from 'vue'
import { useRouter } from 'vue-router'

import { useUiStore } from '@/stores/uiStore'

const OVERLAY_SELECTOR =
  '[data-slot="dialog-content"],[data-slot="alert-dialog-content"],[data-slot="sheet-content"]'

function isEditableTarget(target) {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}

function hasOpenOverlay() {
  return Boolean(document.querySelector(OVERLAY_SELECTOR))
}

// 全局快捷键：N 新建任务，/ 搜索任务。
// 输入框聚焦或有弹窗打开时不触发，避免误操作。
export function useKeyboardShortcuts() {
  const router = useRouter()
  const ui = useUiStore()

  function handleKeydown(event) {
    if (event.defaultPrevented) return
    if (event.metaKey || event.ctrlKey || event.altKey) return
    if (isEditableTarget(event.target)) return
    if (hasOpenOverlay()) return

    if (event.key === 'n' || event.key === 'N') {
      event.preventDefault()
      ui.openNewTask()
      return
    }

    if (event.key === '/') {
      event.preventDefault()
      ui.requestSearchFocus()
      if (router.currentRoute.value.name !== 'tasks') {
        router.push({ name: 'tasks' })
      }
    }
  }

  onMounted(() => window.addEventListener('keydown', handleKeydown))
  onBeforeUnmount(() => window.removeEventListener('keydown', handleKeydown))
}
