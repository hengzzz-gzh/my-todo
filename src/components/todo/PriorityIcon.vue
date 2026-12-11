<script setup>
import { computed } from 'vue'
import { SignalHigh, SignalLow, SignalMedium } from '@lucide/vue'

const props = defineProps({
  priority: { type: String, required: true },
  // 旁边已有文字说明时，图标只作装饰
  decorative: { type: Boolean, required: false, default: false }
})

const meta = computed(() => {
  const map = {
    high: { icon: SignalHigh, class: 'text-priority-high', label: '高优先级' },
    medium: { icon: SignalMedium, class: 'text-priority-medium', label: '中优先级' },
    low: { icon: SignalLow, class: 'text-priority-low', label: '低优先级' }
  }
  return map[props.priority] ?? map.medium
})
</script>

<template>
  <component
    :is="meta.icon"
    class="size-3.5 shrink-0"
    :class="meta.class"
    :role="decorative ? undefined : 'img'"
    :aria-label="decorative ? undefined : meta.label"
    :aria-hidden="decorative ? 'true' : undefined"
  />
</template>
