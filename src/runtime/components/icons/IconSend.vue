<template>
  <IconBase v-bind="$attrs">
    <line
      x1="22"
      y1="2"
      x2="11"
      y2="13"
    />
    <polygon points="22 2 15 22 11 13 2 9 22 2" />
  </IconBase>
</template>

<script setup lang="ts">
import IconBase from './IconBase.vue'

defineOptions({ inheritAttrs: false })
</script>
