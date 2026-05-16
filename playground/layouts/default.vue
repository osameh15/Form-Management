<script setup lang="ts">
import { computed } from 'vue'
import { useTheme } from 'vuetify'

const theme = useTheme()
const route = useRoute()
const router = useRouter()

const isDark = computed(() => theme.global.current.value.dark)
const isHome = computed(() => route.path === '/')

function toggleTheme() {
  theme.global.name.value = isDark.value ? 'formLight' : 'formDark'
}

function goBack() {
  if (window.history.length > 1) router.back()
  else router.push('/')
}
</script>

<template>
  <v-main class="page-shell">
    <v-container
      fluid
      class="page-container"
    >
      <v-card
        variant="flat"
        rounded="lg"
        class="brand-card"
      >
        <div class="brand-row">
          <div class="brand-left">
            <v-btn
              v-if="!isHome"
              variant="tonal"
              size="small"
              prepend-icon="mdi-arrow-left"
              class="back-btn"
              @click="goBack"
            >
              Back
            </v-btn>
            <NuxtLink
              to="/"
              class="brand-link"
            >
              <h1 class="text-h6 mb-1">
                nuxt-form-management
              </h1>
              <p class="text-body-2 text-medium-emphasis ma-0">
                Drag-and-drop form builder + renderer on Vuetify 3.
              </p>
            </NuxtLink>
          </div>
          <v-btn
            variant="outlined"
            size="small"
            :prepend-icon="isDark ? 'mdi-white-balance-sunny' : 'mdi-weather-night'"
            @click="toggleTheme"
          >
            {{ isDark ? 'Light' : 'Dark' }}
          </v-btn>
        </div>
      </v-card>

      <slot />
    </v-container>
  </v-main>
</template>

<style scoped>
.page-shell {
  min-height: 100vh;
}

/* Full-width shell like the original DataGenCloud app (no narrow
   1200px column) so the 3-pane builder gets real estate. */
.page-container {
  max-width: 1840px;
  padding: 24px 32px;
}

.brand-card {
  padding: 16px 24px;
  margin-bottom: 24px;
  background: linear-gradient(
    135.06deg,
    rgba(83, 149, 207, 0.16) -70%,
    rgb(var(--v-theme-surface)) 120%
  ) !important;
  border: 1px solid rgba(127, 157, 187, 0.7) !important;
}

.brand-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
}

.brand-left {
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;
}

.back-btn {
  flex: 0 0 auto;
}

.brand-link {
  text-decoration: none;
  color: inherit;
  min-width: 0;
}
</style>
