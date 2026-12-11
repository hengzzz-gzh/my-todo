<script setup>
import { computed } from 'vue'

const props = defineProps({
  value: { type: Number, required: true },
  size: { type: Number, required: false, default: 56 },
  stroke: { type: Number, required: false, default: 4 }
})

const center = computed(() => props.size / 2)
const radius = computed(() => (props.size - props.stroke) / 2)
const circumference = computed(() => 2 * Math.PI * radius.value)
const dashOffset = computed(
  () => circumference.value * (1 - Math.min(Math.max(props.value, 0), 100) / 100)
)
</script>

<template>
  <svg
    :width="size"
    :height="size"
    :viewBox="`0 0 ${size} ${size}`"
    class="-rotate-90"
    role="img"
    :aria-label="`完成度 ${value}%`"
  >
    <circle
      :cx="center"
      :cy="center"
      :r="radius"
      fill="none"
      class="stroke-muted"
      :stroke-width="stroke"
    />
    <circle
      :cx="center"
      :cy="center"
      :r="radius"
      fill="none"
      class="stroke-brand transition-[stroke-dashoffset] duration-500 ease-out"
      :stroke-width="stroke"
      stroke-linecap="round"
      :stroke-dasharray="circumference"
      :stroke-dashoffset="dashOffset"
    />
  </svg>
</template>
