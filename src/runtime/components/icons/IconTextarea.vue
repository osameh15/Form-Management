<template>
  <IconBase v-bind="$attrs">
    <rect
      x="3"
      y="3"
      width="18"
      height="18"
      rx="2"
      ry="2"
    />
    <line
      x1="6"
      y1="8"
      x2="18"
      y2="8"
    />
    <line
      x1="6"
      y1="12"
      x2="18"
      y2="12"
    />
    <line
      x1="6"
      y1="16"
      x2="14"
      y2="16"
    />
  </IconBase>
</template>

<script setup lang="ts">
import IconBase from './IconBase.vue'

defineOptions({ inheritAttrs: false })
</script>
