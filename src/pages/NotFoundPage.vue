<script setup lang="ts">
import { useRouter } from 'vue-router'
import { ArrowLeft } from '@lucide/vue'

const router = useRouter()
</script>

<template>
  <main class="not-found-page">
    <section>
      <p class="eyebrow">404</p>
      <h1>页面不存在</h1>
      <el-button type="primary" @click="router.push('/dashboard')">
        <ArrowLeft :size="16" />
        <span>返回工作台</span>
      </el-button>
    </section>
  </main>
</template>
