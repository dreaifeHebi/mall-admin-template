<script setup lang="ts">
import { Badge, Database, Package, ShoppingCart } from '@lucide/vue'
import KpiTile from '@/components/KpiTile.vue'

const kpis = [
  { label: '前端框架', value: 'Vue 3 + Vite', tone: 'blue' as const, icon: Package },
  { label: '接口协议', value: 'mall-admin API', tone: 'green' as const, icon: Database },
  { label: '数据库', value: 'PostgreSQL 16', tone: 'amber' as const, icon: Badge },
  { label: '部署输出', value: 'dist static', tone: 'slate' as const, icon: ShoppingCart }
]

const tasks = [
  '商品、品牌、分类、会员、轮播图和系统设置都有独立的管理页面。',
  '订单支持列表、详情、确认收款、发货、备注和退款审核。',
  '角色可以分配菜单和资源，邮件模板可以直接启用或停用。',
  '后端使用 PostgreSQL 和本地文件上传，前端通过 VITE_BASE_API 访问 admin 服务。',
  'Actions 保留手动 S3 同步开关，默认只构建，不自动部署。'
]
</script>

<template>
  <section class="page-stack">
    <div class="page-heading">
      <div>
        <p class="eyebrow">Mall Template</p>
        <h2>管理端工作台</h2>
      </div>
      <el-tag type="success" effect="plain">Vue 3 Template</el-tag>
    </div>

    <div class="kpi-grid">
      <KpiTile
        v-for="item in kpis"
        :key="item.label"
        :label="item.label"
        :value="item.value"
        :tone="item.tone"
        :icon="item.icon"
      />
    </div>

    <section class="content-panel">
      <div class="panel-title">
        <h3>模板内容</h3>
      </div>
      <ul class="status-list">
        <li v-for="task in tasks" :key="task">{{ task }}</li>
      </ul>
    </section>
  </section>
</template>
