<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Download, Edit, Plus, RefreshCcw, Search, Trash2 } from '@lucide/vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import {
  exportProducts,
  fetchProductList,
  updateProductDeleteStatus,
  updateProductNewStatus,
  updateProductPublishStatus,
  updateProductRecommendStatus
} from '@/api/products'
import { useAuthStore } from '@/stores/auth'
import type { ProductQueryParams, ProductRecord, QueryParams } from '@/types/api'

const router = useRouter()
const auth = useAuthStore()

const loading = ref(false)
const exporting = ref(false)
const rows = ref<ProductRecord[]>([])
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)
const keyword = ref('')
const productSn = ref('')
const publishStatus = ref<number | ''>('')
const verifyStatus = ref<number | ''>('')
const canWrite = computed(() => !auth.isReadOnly)

const publishOptions: Array<{ label: string; value: number | '' }> = [
  { label: 'All', value: '' },
  { label: 'Published', value: 1 },
  { label: 'Unpublished', value: 0 }
]

const verifyOptions: Array<{ label: string; value: number | '' }> = [
  { label: 'All', value: '' },
  { label: 'Approved', value: 1 },
  { label: 'Unreviewed', value: 0 }
]

function formatMoney(value?: number | string) {
  if (value === null || value === undefined || value === '') {
    return '-'
  }
  const numberValue = Number(value)
  return Number.isFinite(numberValue) ? `¥${numberValue.toFixed(2)}` : String(value)
}

function statusLabel(value?: number, active = 'Yes', inactive = 'No') {
  if (value === 1) {
    return active
  }
  if (value === 0) {
    return inactive
  }
  return '-'
}

function statusType(value?: number) {
  return value === 1 ? 'success' : 'info'
}

function buildQuery(): ProductQueryParams {
  const query: ProductQueryParams = {
    pageNum: pageNum.value,
    pageSize: pageSize.value,
    orderBy: 'id',
    orderType: 'desc'
  }

  if (keyword.value.trim()) {
    query.keyword = keyword.value.trim()
  }
  if (productSn.value.trim()) {
    query.productSn = productSn.value.trim()
  }
  if (typeof publishStatus.value === 'number') {
    query.publishStatus = publishStatus.value
  }
  if (typeof verifyStatus.value === 'number') {
    query.verifyStatus = verifyStatus.value
  }

  return query
}

async function load() {
  loading.value = true

  try {
    const result = await fetchProductList(buildQuery())
    const page = result.data || {}
    rows.value = page.list || []
    total.value = Number(page.total || 0)
  } finally {
    loading.value = false
  }
}

function search() {
  pageNum.value = 1
  void load()
}

function resetSearch() {
  keyword.value = ''
  productSn.value = ''
  publishStatus.value = ''
  verifyStatus.value = ''
  pageNum.value = 1
  void load()
}

function addProduct() {
  void router.push('/catalog/products/new')
}

function editProduct(row: ProductRecord) {
  if (row.id) {
    void router.push(`/catalog/products/${row.id}/edit`)
  }
}

async function setPublishStatus(row: ProductRecord, nextStatus: number) {
  if (!row.id) {
    return
  }

  await updateProductPublishStatus([row.id], nextStatus)
  ElMessage.success(nextStatus === 1 ? 'Product published' : 'Product unpublished')
  await load()
}

async function setRecommendStatus(row: ProductRecord, nextStatus: number) {
  if (!row.id) {
    return
  }

  await updateProductRecommendStatus([row.id], nextStatus)
  ElMessage.success(nextStatus === 1 ? 'Product marked as featured' : 'Featured flag removed')
  await load()
}

async function setNewStatus(row: ProductRecord, nextStatus: number) {
  if (!row.id) {
    return
  }

  await updateProductNewStatus([row.id], nextStatus)
  ElMessage.success(nextStatus === 1 ? 'Product marked as new' : 'New flag removed')
  await load()
}

async function deleteProduct(row: ProductRecord) {
  if (!row.id) {
    return
  }

  try {
    await ElMessageBox.confirm(`Delete product ${row.name || row.productSn || row.id}?`, 'Delete Product', {
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      type: 'warning'
    })
    await updateProductDeleteStatus([row.id], 1)
    ElMessage.success('Product deleted')
    await load()
  } catch (error) {
    if (error !== 'cancel') {
      throw error
    }
  }
}

function downloadBlob(blob: Blob, filename: string) {
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  window.URL.revokeObjectURL(url)
}

async function exportCurrentQuery() {
  exporting.value = true

  try {
    const params: QueryParams = { ...buildQuery() }
    delete params.pageNum
    delete params.pageSize
    const blob = await exportProducts(params)
    downloadBlob(blob, `products-${new Date().toISOString().slice(0, 10)}.csv`)
  } finally {
    exporting.value = false
  }
}

onMounted(() => {
  void load()
})
</script>

<template>
  <section class="page-stack">
    <div class="page-heading">
      <div>
        <p class="eyebrow">Products</p>
        <h2>Product Management</h2>
        <p class="heading-description">Manage product data, prices, stock, publish status, new flags, featured flags, and deletion state.</p>
      </div>
      <div class="heading-actions">
        <el-button v-if="canWrite" type="primary" @click="addProduct">
          <Plus :size="16" />
          <span>New Product</span>
        </el-button>
        <el-button v-if="canWrite" :loading="exporting" @click="exportCurrentQuery">
          <Download :size="16" />
          <span>Export Current Filter</span>
        </el-button>
        <el-button @click="load">
          <RefreshCcw :size="16" />
          <span>Refresh</span>
        </el-button>
      </div>
    </div>

    <section class="content-panel">
      <div class="filter-grid">
        <el-input v-model="keyword" clearable placeholder="Product name keyword" @clear="search" @keyup.enter="search">
          <template #prefix>
            <Search :size="16" />
          </template>
        </el-input>
        <el-input v-model="productSn" clearable placeholder="SKU" @clear="search" @keyup.enter="search" />
        <el-select v-model="publishStatus" placeholder="Publish Status" clearable>
          <el-option v-for="item in publishOptions" :key="String(item.value)" :label="item.label" :value="item.value" />
        </el-select>
        <el-select v-model="verifyStatus" placeholder="Review Status" clearable>
          <el-option v-for="item in verifyOptions" :key="String(item.value)" :label="item.label" :value="item.value" />
        </el-select>
        <div class="filter-actions">
          <el-button type="primary" @click="search">Search</el-button>
          <el-button @click="resetSearch">Reset</el-button>
        </div>
      </div>

      <el-table v-loading="loading" :data="rows" border class="resource-table" empty-text="No products yet">
        <el-table-column prop="id" label="ID" width="82" />
        <el-table-column label="Image" width="88">
          <template #default="{ row }">
            <el-image v-if="row.pic" class="table-image" :src="row.pic" fit="cover" lazy />
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="Product" min-width="240">
          <template #default="{ row }">
            <div class="product-cell">
              <div>
                <strong>{{ row.name || '-' }}</strong>
                <p>{{ row.productSn || '-' }}</p>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="brandName" label="Brand" min-width="120" />
        <el-table-column prop="productCategoryName" label="Category" min-width="120" />
        <el-table-column label="Price" width="120">
          <template #default="{ row }">{{ formatMoney(row.price) }}</template>
        </el-table-column>
        <el-table-column prop="stock" label="Stock" width="90" />
        <el-table-column label="Status" width="180">
          <template #default="{ row }">
            <div class="stacked-tags">
              <el-tag :type="statusType(row.publishStatus)" effect="plain">
                {{ statusLabel(row.publishStatus, 'Published', 'Unpublished') }}
              </el-tag>
              <el-tag :type="statusType(row.newStatus)" effect="plain">
                {{ statusLabel(row.newStatus, 'New', 'Not New') }}
              </el-tag>
              <el-tag :type="statusType(row.recommandStatus)" effect="plain">
                {{ statusLabel(row.recommandStatus, 'Featured', 'Not Featured') }}
              </el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="sort" label="Sort" width="90" />
        <el-table-column v-if="canWrite" label="Actions" width="300" fixed="right">
          <template #default="{ row }">
            <div class="row-actions">
              <el-button size="small" type="primary" @click="editProduct(row)">
                <Edit :size="14" />
                <span>Edit</span>
              </el-button>
              <el-button size="small" @click="setPublishStatus(row, row.publishStatus === 1 ? 0 : 1)">
                {{ row.publishStatus === 1 ? 'Unpublish' : 'Publish' }}
              </el-button>
              <el-button size="small" @click="setRecommendStatus(row, row.recommandStatus === 1 ? 0 : 1)">
                {{ row.recommandStatus === 1 ? 'Remove Featured' : 'Feature' }}
              </el-button>
              <el-button size="small" @click="setNewStatus(row, row.newStatus === 1 ? 0 : 1)">
                {{ row.newStatus === 1 ? 'Remove New' : 'Mark New' }}
              </el-button>
              <el-button size="small" type="danger" @click="deleteProduct(row)">
                <Trash2 :size="14" />
                <span>Delete</span>
              </el-button>
            </div>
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
