<script setup lang="ts">
import { computed } from 'vue'
import type { FormProgressProps } from '../types'

const props = withDefaults(defineProps<FormProgressProps>(), {
  size: 56,
  width: 4,
  color: 'primary',
  label: '',
})

const ringSize = computed(() => `${props.size}px`)
</script>

<template>
  <div
    class="form-progress"
    :style="{ ['--form-progress-size' as never]: ringSize }"
  >
    <svg
      width="0"
      height="0"
      aria-hidden="true"
      class="form-progress__defs"
    >
      <defs>
        <linearGradient
          id="form-progress-gradient"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <stop
            offset="0%"
            :stop-color="`rgb(var(--v-theme-${color}))`"
          />
          <stop
            offset="100%"
            :stop-color="`rgb(var(--v-theme-secondary))`"
          />
        </linearGradient>
      </defs>
    </svg>

    <div class="form-progress__ring">
      <v-progress-circular
        :size="size"
        :width="width"
        indeterminate
        :color="color"
        class="form-progress__circular"
      />
    </div>

    <p
      v-if="label"
      class="form-progress__label"
    >
      {{ label }}
    </p>
  </div>
</template>

<style scoped>
.form-progress {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.form-progress__defs {
  position: absolute;
  width: 0;
  height: 0;
  pointer-events: none;
}

.form-progress__ring {
  position: relative;
  width: var(--form-progress-size);
  height: var(--form-progress-size);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  animation: form-progress-glow 2s ease-in-out infinite;
}

.form-progress__ring::before {
  content: '';
  position: absolute;
  inset: -6px;
  border-radius: 50%;
  background: radial-gradient(
    circle,
    rgba(var(--v-theme-primary), 0.18) 0%,
    transparent 70%
  );
  filter: blur(6px);
  z-index: 0;
}

.form-progress__circular {
  position: relative;
  z-index: 1;
}

.form-progress__circular :deep(.v-progress-circular__overlay) {
  stroke: url(#form-progress-gradient);
}

.form-progress__label {
  margin: 0;
  font-size: 13px;
  opacity: 0.78;
  letter-spacing: 0.02em;
}

@keyframes form-progress-glow {
  0%, 100% {
    filter: drop-shadow(0 0 6px rgba(var(--v-theme-primary), 0.55));
  }
  50% {
    filter: drop-shadow(0 0 14px rgba(var(--v-theme-primary), 0.85));
  }
}
</style>
