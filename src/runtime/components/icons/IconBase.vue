<template>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    :fill="filled ? 'currentColor' : 'none'"
    stroke="currentColor"
    :stroke-width="strokeWidth"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
    class="form-icon"
  >
    <slot />
  </svg>
</template>

<script setup lang="ts">
withDefaults(defineProps<{
  size?: number | string
  strokeWidth?: number | string
  filled?: boolean
}>(), {
  size: 20,
  strokeWidth: 2,
  filled: false,
})
</script>

<style scoped>
.form-icon {
  display: inline-block;
  vertical-align: middle;
  flex-shrink: 0;
}
</style>
