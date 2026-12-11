import { ref } from 'vue'

import { useSettingsStore } from '@/stores/settingsStore'

const STORAGE_KEY = 'my-todo:theme'
const VALID_THEMES = ['light', 'dark', 'system']

// light | dark | system
const theme = ref('system')
const isDark = ref(false)

const media = window.matchMedia('(prefers-color-scheme: dark)')

function applyTheme() {
  const dark = theme.value === 'dark' || (theme.value === 'system' && media.matches)
  isDark.value = dark
  document.documentElement.classList.toggle('dark', dark)
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', dark ? '#0b0b0d' : '#fdfdfd')
}

// localStorage 只作首屏镜像，避免 IndexedDB 异步读取期间的主题闪烁
function writeMirror(value) {
  try {
    localStorage.setItem(STORAGE_KEY, value)
  } catch {
    // 镜像写入失败不影响切换
  }
}

try {
  const mirrored = localStorage.getItem(STORAGE_KEY)
  if (VALID_THEMES.includes(mirrored)) theme.value = mirrored
} catch {
  // 隐私模式下读取失败时保持默认值
}
applyTheme()
media.addEventListener('change', applyTheme)

// 应用初始化后用 IndexedDB 中的权威值覆盖镜像值
function hydrate(value) {
  if (!VALID_THEMES.includes(value)) return
  theme.value = value
  writeMirror(value)
  applyTheme()
}

function setTheme(value) {
  if (!VALID_THEMES.includes(value)) return
  theme.value = value
  writeMirror(value)
  applyTheme()
  useSettingsStore().set('theme', value)
}

function toggleTheme() {
  setTheme(isDark.value ? 'light' : 'dark')
}

export function useTheme() {
  return { theme, isDark, hydrate, setTheme, toggleTheme }
}
