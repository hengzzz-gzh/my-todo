<script setup>
import { computed } from 'vue'

const props = defineProps({
  label: { type: String, required: true },
  value: { type: [Number, String], required: true },
  hint: { type: String, required: false, default: '' },
  tone: { type: String, required: false, default: 'default' }
})

const numberFormatter = new Intl.NumberFormat('zh-CN')

const formattedValue = computed(() =>
  typeof props.value === 'number' ? numberFormatter.format(props.value) : props.value
)
</script>

<template>
  <div class="flex flex-col gap-1 px-4 py-3.5">
    <span class="text-xs text-muted-foreground">{{ label }}</span>
    <span
      class="font-mono text-2xl leading-none font-medium tabular-nums tracking-tight"
      :class="{
        'text-danger': tone === 'danger',
        'text-brand': tone === 'brand',
        'text-success': tone === 'success'
      }"
    >
      {{ formattedValue }}
    </span>
    <span v-if="hint" class="text-xs text-muted-foreground">{{ hint }}</span>
  </div>
</template>
