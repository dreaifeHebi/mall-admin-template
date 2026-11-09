<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import {
  Badge,
  LayoutDashboard,
  Mail,
  Megaphone,
  Package,
  PanelsTopLeft,
  RotateCcw,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Store,
  Users
} from '@lucide/vue'
import { navigationGroups } from '@/router'
import { useAuthStore } from '@/stores/auth'

defineProps<{
  collapsed: boolean
}>()

const iconMap = {
  Badge,
  LayoutDashboard,
  Mail,
  Megaphone,
  Package,
  PanelsTopLeft,
  RotateCcw,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Users
}

const auth = useAuthStore()
const blockedDemoPaths = ['/orders', '/refunds', '/users/members', '/system/admins', '/system/roles']
const visibleNavigationGroups = computed(() =>
  navigationGroups
    .map(group => ({
      ...group,
      items: auth.isDemoViewer
        ? group.items.filter(item => !blockedDemoPaths.some(path => item.path.startsWith(path)))
        : group.items
    }))
    .filter(group => group.items.length)
)
</script>

<template>
  <aside class="sidebar" :class="{ 'is-collapsed': collapsed }">
    <RouterLink class="sidebar-brand" to="/dashboard" title="Mall Admin">
      <Store class="brand-icon" :size="24" />
      <span v-if="!collapsed">Mall Admin</span>
    </RouterLink>

    <nav class="sidebar-nav">
      <section v-for="group in visibleNavigationGroups" :key="group.title" class="nav-group">
        <p v-if="!collapsed" class="nav-group-title">{{ group.title }}</p>
        <RouterLink
          v-for="item in group.items"
          :key="item.path"
          :to="item.path"
          class="nav-link"
          :title="item.label"
        >
          <component :is="iconMap[item.icon as keyof typeof iconMap]" :size="18" />
          <span v-if="!collapsed">{{ item.label }}</span>
        </RouterLink>
      </section>
    </nav>
  </aside>
</template>
