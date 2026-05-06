<template>
  <IconBase v-bind="$attrs">
    <circle
      cx="9"
      cy="5"
      r="1"
      fill="currentColor"
      stroke="none"
    />
    <circle
      cx="9"
      cy="12"
      r="1"
      fill="currentColor"
      stroke="none"
    />
    <circle
      cx="9"
      cy="19"
      r="1"
      fill="currentColor"
      stroke="none"
    />
    <circle
      cx="15"
      cy="5"
      r="1"
      fill="currentColor"
      stroke="none"
    />
    <circle
      cx="15"
      cy="12"
      r="1"
      fill="currentColor"
      stroke="none"
    />
    <circle
      cx="15"
      cy="19"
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
