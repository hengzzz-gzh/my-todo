<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { Moon, PanelLeft, Plus, Sun } from '@lucide/vue'

import { useTheme } from '@/composables/useTheme'
import { useUiStore } from '@/stores/uiStore'
import { Button } from '@/components/ui/button'

const route = useRoute()
const ui = useUiStore()
const { isDark, toggleTheme } = useTheme()

const title = computed(() => route.meta.title ?? 'My Todo')
</script>

<template>
  <header
    class="sticky top-0 z-20 flex min-h-14 items-center gap-2 border-b border-border bg-background/80 px-4 pt-[env(safe-area-inset-top)] backdrop-blur-md sm:px-6"
  >
    <Button
      variant="ghost"
      size="icon-sm"
      class="md:hidden"
      aria-label="打开导航菜单"
      @click="ui.mobileNavOpen = true"
    >
      <PanelLeft aria-hidden="true" />
    </Button>

    <h1
      id="page-title"
      tabindex="-1"
      class="min-w-0 flex-1 truncate text-sm font-medium outline-none focus-visible:underline focus-visible:decoration-brand focus-visible:underline-offset-4"
    >
      {{ title }}
    </h1>

    <Button
      variant="ghost"
      size="icon-sm"
      :aria-label="isDark ? '切换到浅色主题' : '切换到深色主题'"
      @click="toggleTheme"
    >
      <Sun v-if="isDark" aria-hidden="true" />
      <Moon v-else aria-hidden="true" />
    </Button>

    <Button size="sm" aria-keyshortcuts="n" @click="ui.openNewTask">
      <Plus aria-hidden="true" />
      新建任务
      <kbd
        class="hidden rounded border border-primary-foreground/25 px-1 font-mono text-[10px] leading-4 text-primary-foreground/70 sm:inline-block"
        aria-hidden="true"
      >
        N
      </kbd>
    </Button>
  </header>
</template>
