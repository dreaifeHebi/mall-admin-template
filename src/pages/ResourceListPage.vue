<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { RefreshCcw, Search } from '@lucide/vue'
import { fetchResourceList } from '@/api/resources'
import type { ColumnConfig, CommonResult, ResourceMeta } from '@/types/api'

type TableRow = Record<string, unknown>

const route = useRoute()
const loading = ref(false)
const keyword = ref('')
const pageNum = ref(1)
const pageSize = ref(10)
const total = ref(0)
const rows = ref<TableRow[]>([])

const resource = computed<ResourceMeta>(() => route.meta.resource as ResourceMeta)
const columns = computed<ColumnConfig[]>(() => resource.value?.columns || [])

function normalizeRows(payload: CommonResult<unknown>) {
  const source = payload.data ?? payload

  if (Array.isArray(source)) {
    return { list: source as TableRow[], total: source.length }
  }

  if (!source || typeof source !== 'object') {
    return { list: [], total: 0 }
  }

  const data = source as Record<string, unknown>
  const list = data.list || data.records || data.items || data.content || []
  const totalValue = data.total || data.totalElements || data.count

  return {
    list: Array.isArray(list) ? (list as TableRow[]) : [],
    total: Number(totalValue || (Array.isArray(list) ? list.length : 0))
  }
}

function formatValue(row: TableRow, column: ColumnConfig) {
  const value = row[column.prop]

  if (value === null || value === undefined || value === '') {
    return '-'
  }

  if (column.type === 'money') {
    return Number.isFinite(Number(value)) ? `¥${Number(value).toFixed(2)}` : String(value)
  }

  return String(value)
}

function statusType(value: unknown) {
  if (value === 1 || value === true || value === '1' || value === 'active') {
    return 'success'
  }

  if (value === 0 || value === false || value === '0' || value === 'disabled') {
    return 'info'
  }

  return 'warning'
}

function statusLabel(value: unknown) {
  if (value === 1 || value === true || value === '1' || value === 'active') {
    return '启用'
  }

  if (value === 0 || value === false || value === '0' || value === 'disabled') {
    return '停用'
  }

  return String(value ?? '-')
}

async function load() {
  if (!resource.value) {
    return
  }

  loading.value = true

  try {
    const searchParam = resource.value.searchParam || 'keyword'
    const params = {
      pageNum: pageNum.value,
      pageSize: pageSize.value,
      [searchParam]: keyword.value || undefined
    }
    const result = await fetchResourceList(resource.value.endpoint, params)
    const normalized = normalizeRows(result)
    rows.value = normalized.list
    total.value = normalized.total
  } finally {
    loading.value = false
  }
}

function search() {
  pageNum.value = 1
  void load()
}

watch(
  () => route.fullPath,
  () => {
    keyword.value = ''
    pageNum.value = 1
    void load()
  }
)

onMounted(() => {
  void load()
})
</script>

<template>
  <section class="page-stack">
    <div class="page-heading">
      <div>
        <p class="eyebrow">Resource</p>
        <h2>{{ resource.title }}</h2>
        <p class="heading-description">{{ resource.description }}</p>
      </div>
      <el-button @click="load">
        <RefreshCcw :size="16" />
        <span>刷新</span>
      </el-button>
    </div>

    <section class="content-panel">
      <div class="table-toolbar">
        <el-input
          v-model="keyword"
          clearable
          class="search-input"
          placeholder="Search keyword"
          @clear="search"
          @keyup.enter="search"
        >
          <template #prefix>
            <Search :size="16" />
          </template>
        </el-input>
        <el-button type="primary" @click="search">查询</el-button>
      </div>

      <div v-if="loading" class="table-loading">加载中...</div>
      <el-table :data="rows" border class="resource-table" empty-text="暂无数据">
        <el-table-column
          v-for="column in columns"
          :key="column.prop"
          :prop="column.prop"
          :label="column.label"
          :width="column.width"
          :min-width="column.minWidth"
        >
          <template #default="{ row }">
            <el-image
              v-if="column.type === 'image' && row[column.prop]"
              class="table-image"
              :src="String(row[column.prop])"
              fit="cover"
              lazy
            />
            <el-tag v-else-if="column.type === 'status'" :type="statusType(row[column.prop])">
              {{ statusLabel(row[column.prop]) }}
            </el-tag>
            <el-tag v-else-if="column.type === 'tag'" effect="plain">
              {{ formatValue(row, column) }}
            </el-tag>
            <span v-else>{{ formatValue(row, column) }}</span>
          </template>
        </el-table-column>
      </el-table>

      <div class="table-pagination">
        <el-pagination
          v-model:current-page="pageNum"
          v-model:page-size="pageSize"
          background
          layout="total, sizes, prev, pager, next"
          :total="total"
          :page-sizes="[10, 20, 50]"
          @size-change="load"
          @current-change="load"
        />
      </div>
    </section>
  </section>
</template>
