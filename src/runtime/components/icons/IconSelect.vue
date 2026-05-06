<template>
  <IconBase v-bind="$attrs">
    <rect
      x="3"
      y="6"
      width="18"
      height="12"
      rx="2"
      ry="2"
    />
    <polyline points="9 11 12 14 15 11" />
  </IconBase>
</template>

<script setup lang="ts">
import IconBase from './IconBase.vue'

defineOptions({ inheritAttrs: false })
</script>
