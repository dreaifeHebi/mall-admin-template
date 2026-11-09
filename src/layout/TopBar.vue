<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { LogOut, Menu, Server } from '@lucide/vue'
import LocaleSwitch from '@/components/LocaleSwitch.vue'
import { apiBaseURL } from '@/services/request'
import { useAuthStore } from '@/stores/auth'

const emit = defineEmits<{
  'toggle-sidebar': []
}>()

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const title = computed(() => route.meta.title || 'Dashboard')

async function logout() {
  await auth.logout()
  await router.push('/login')
}
</script>

<template>
  <header class="topbar">
    <div class="topbar-title">
      <el-button text class="icon-button" aria-label="Toggle sidebar" @click="emit('toggle-sidebar')">
        <Menu :size="20" />
      </el-button>
      <div>
        <h1>{{ title }}</h1>
        <p>
          <Server :size="14" />
          <span>{{ apiBaseURL }}</span>
        </p>
      </div>
    </div>

    <div class="topbar-actions">
      <LocaleSwitch />
      <span v-if="auth.isDemoViewer" class="status-pill">Read-only Demo</span>
      <span class="user-name">{{ auth.displayName }}</span>
      <el-button class="logout-button" @click="logout">
        <LogOut :size="16" />
        <span>Sign Out</span>
      </el-button>
    </div>
  </header>
</template>
