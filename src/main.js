import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { useTheme } from './composables/useTheme'
import { useSettingsStore } from './stores/settingsStore'
import { useTaskStore } from './stores/taskStore'
import './assets/styles/main.css'

const app = createApp(App)

app.use(createPinia())
app.use(router)

// 挂载前完成本地数据初始化，页面直接渲染最终状态
const settingsStore = useSettingsStore()
await settingsStore.load()
useTheme().hydrate(settingsStore.get('theme', 'system'))
await useTaskStore().init()

app.mount('#app')

// 应用已挂载，移除首屏加载提示
document.getElementById('boot')?.remove()
