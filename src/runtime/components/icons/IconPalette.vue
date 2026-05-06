<template>
  <IconBase v-bind="$attrs">
    <path d="M12 22a10 10 0 1 1 10-10c0 1.66-1.34 3-3 3h-2a2 2 0 0 0-2 2 2 2 0 0 1-4 0v-2a2 2 0 0 0-2-2H7a2 2 0 0 1-2-2 7 7 0 0 1 7-7" />
    <circle
      cx="6.5"
      cy="11.5"
      r="1"
      fill="currentColor"
      stroke="none"
    />
    <circle
      cx="9.5"
      cy="7.5"
      r="1"
      fill="currentColor"
      stroke="none"
    />
    <circle
      cx="14.5"
      cy="7.5"
      r="1"
      fill="currentColor"
      stroke="none"
    />
    <circle
      cx="17.5"
      cy="11.5"
      r="1"
      fill="currentColor"
      stroke="none"
    />
  </IconBase>
</template>

<script setup lang="ts">
import IconBase from './IconBase.vue'

defineOptions({ inheritAttrs: false })
</script>
