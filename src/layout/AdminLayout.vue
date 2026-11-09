<script setup lang="ts">
import { ref } from 'vue'
import { RouterView } from 'vue-router'
import AppSidebar from './AppSidebar.vue'
import TopBar from './TopBar.vue'

const sidebarCollapsed = ref(false)
</script>

<template>
  <div class="app-shell">
    <AppSidebar :collapsed="sidebarCollapsed" />
    <div class="app-main">
      <TopBar @toggle-sidebar="sidebarCollapsed = !sidebarCollapsed" />
      <main class="app-content">
        <RouterView />
      </main>
    </div>
  </div>
</template>
