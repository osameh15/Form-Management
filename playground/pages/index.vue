<template>
  <main class="home">
    <!-- Hero -->
    <section class="hero">
      <div class="hero__glow" />
      <div class="hero__content">
        <span class="hero__badge">
          <v-icon
            icon="mdi-shape-plus-outline"
            size="14"
            class="me-1"
          />
          nuxt-form-management · v0.2
        </span>
        <h1 class="hero__title">
          Build, render &amp; collect forms<br>
          <span class="hero__title-accent">without leaving Vuetify.</span>
        </h1>
        <p class="hero__lede">
          A drag-and-drop designer, an interactive renderer, localStorage
          persistence and a built-in Jalali + Gregorian date picker —
          wired to toast notifications and confirm dialogs.
        </p>
        <div class="hero__actions">
          <v-btn
            to="/builder"
            color="primary"
            size="large"
            variant="elevated"
            prepend-icon="mdi-cursor-default-click-outline"
          >
            Open the builder
          </v-btn>
          <v-btn
            to="/list"
            size="large"
            variant="outlined"
            prepend-icon="mdi-format-list-bulleted"
          >
            View saved forms
          </v-btn>
        </div>
      </div>
    </section>

    <!-- Feature / nav cards -->
    <section class="cards">
      <v-card
        v-for="link in links"
        :key="link.to"
        :to="link.to"
        class="feature-card"
        variant="flat"
        rounded="lg"
      >
        <div
          class="feature-card__icon"
          :style="{ '--accent': link.accent }"
        >
          <v-icon
            :icon="link.icon"
            size="26"
          />
        </div>
        <h3 class="feature-card__title">
          {{ link.title }}
        </h3>
        <p class="feature-card__text">
          {{ link.subtitle }}
        </p>
        <span class="feature-card__cta">
          {{ link.cta }}
          <v-icon
            icon="mdi-arrow-right"
            size="16"
          />
        </span>
      </v-card>
    </section>
  </main>
</template>

<script setup lang="ts">
const links = [
  {
    to: '/builder',
    title: 'Builder',
    subtitle: 'Drag fields onto a 3-pane canvas, edit properties, preview live.',
    cta: 'Start designing',
    icon: 'mdi-shape-plus-outline',
    accent: '#00e5e5',
  },
  {
    to: '/list',
    title: 'Saved forms',
    subtitle: 'Every form in localStorage — edit, load, or delete with a confirm dialog.',
    cta: 'Browse forms',
    icon: 'mdi-format-list-bulleted',
    accent: '#5395cf',
  },
  {
    to: '/renderer',
    title: 'Renderer',
    subtitle: 'Fill a form, save submissions, revisit or delete past entries.',
    cta: 'Fill a form',
    icon: 'mdi-pencil-outline',
    accent: '#30e0a1',
  },
]
</script>

<style scoped>
.home {
  display: flex;
  flex-direction: column;
  gap: 28px;
}

/* ---------- hero ---------- */
.hero {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  border: 1px solid rgba(127, 157, 187, 0.7);
  background: linear-gradient(
    135.06deg,
    rgba(83, 149, 207, 0.2) -40%,
    rgb(var(--v-theme-surface)) 115%
  );
  padding: 56px 48px;
}

.hero__glow {
  position: absolute;
  inset: -40% 30% auto -10%;
  height: 420px;
  background: radial-gradient(
    circle at 30% 30%,
    rgba(var(--v-theme-primary), 0.22),
    transparent 60%
  );
  filter: blur(20px);
  pointer-events: none;
}

.hero__content {
  position: relative;
  max-width: 720px;
}

.hero__badge {
  display: inline-flex;
  align-items: center;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 12px;
  letter-spacing: 0.04em;
  color: rgb(var(--v-theme-primary));
  background: rgba(var(--v-theme-primary), 0.12);
  border: 1px solid rgba(var(--v-theme-primary), 0.4);
}

.hero__title {
  margin: 18px 0 12px;
  font-size: clamp(28px, 4vw, 44px);
  font-weight: 700;
  line-height: 1.15;
}

.hero__title-accent {
  background: linear-gradient(90deg, rgb(var(--v-theme-primary)), #5395cf);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.hero__lede {
  margin: 0 0 28px;
  font-size: 16px;
  line-height: 1.6;
  opacity: 0.75;
}

.hero__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

/* ---------- cards ---------- */
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 20px;
}

.feature-card {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  border: 1px solid rgba(127, 157, 187, 0.5) !important;
  background: linear-gradient(
    135.06deg,
    rgba(83, 149, 207, 0.1) -70%,
    rgb(var(--v-theme-surface)) 125%
  ) !important;
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
}

.feature-card:hover {
  transform: translateY(-4px);
  border-color: rgba(var(--v-theme-primary), 0.6) !important;
  box-shadow: 0 12px 32px rgba(var(--v-theme-primary), 0.2);
}

.feature-card__icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--accent);
  background: color-mix(in srgb, var(--accent) 14%, transparent);
  border: 1px solid color-mix(in srgb, var(--accent) 40%, transparent);
}

.feature-card__title {
  margin: 6px 0 0;
  font-size: 18px;
  font-weight: 600;
}

.feature-card__text {
  margin: 0;
  font-size: 13px;
  line-height: 1.55;
  opacity: 0.7;
  flex: 1;
}

.feature-card__cta {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  font-size: 13px;
  font-weight: 600;
  color: rgb(var(--v-theme-primary));
}
</style>
