<script setup lang="ts">
import type { Component } from 'vue'

defineProps<{
  label: string
  value: string
  tone: 'blue' | 'green' | 'amber' | 'slate'
  icon: Component
}>()
</script>

<template>
  <article class="kpi-tile" :class="`tone-${tone}`">
    <div class="kpi-icon">
      <component :is="icon" :size="22" />
    </div>
    <div>
      <p>{{ label }}</p>
      <strong>{{ value }}</strong>
    </div>
  </article>
</template>
