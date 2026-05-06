<template>
  <main class="playground-home">
    <h2>Demos</h2>
    <ul class="link-list">
      <li>
        <NuxtLink to="/builder">
          <strong>Builder</strong>
          <span>Drag-and-drop form designer with live preview.</span>
        </NuxtLink>
      </li>
      <li>
        <NuxtLink to="/list">
          <strong>List</strong>
          <span>All saved forms in localStorage with edit / load / delete.</span>
        </NuxtLink>
      </li>
      <li>
        <NuxtLink to="/renderer">
          <strong>Renderer</strong>
          <span>Pick a saved form and fill it; submissions persist locally.</span>
        </NuxtLink>
      </li>
    </ul>
  </main>
</template>
