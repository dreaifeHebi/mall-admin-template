<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Edit, Plus, RefreshCcw, Search, Trash2 } from '@lucide/vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import {
  batchDeleteBrands,
  createBrand,
  deleteBrand,
  fetchBrand,
  fetchBrandList,
  updateBrand,
  updateBrandFactoryStatus,
  updateBrandShowStatus
} from '@/api/catalog'
import ImageUpload from '@/components/ImageUpload.vue'
import { useAuthStore } from '@/stores/auth'
import type { BrandQueryParams, BrandRecord } from '@/types/api'

type BrandFormState = {
  id?: number
  name: string
  subTitle: string
  firstLetter: string
  sort: number
  factoryStatus: number
  showStatus: number
  productCount: number
  productCommentCount: number
  logo: string
  bigPic: string
  brandStory: string
}

const loading = ref(false)
const auth = useAuthStore()
const rows = ref<BrandRecord[]>([])
const selectedRows = ref<BrandRecord[]>([])
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)
const keyword = ref('')
const showStatus = ref<number | ''>('')

const dialogVisible = ref(false)
const dialogSubmitting = ref(false)
const dialogIsEdit = ref(false)
const form = ref<BrandFormState>(createEmptyBrand())

const showStatusOptions: Array<{ label: string; value: number | '' }> = [
  { label: 'All', value: '' },
  { label: 'Visible', value: 1 },
  { label: 'Hidden', value: 0 }
]

const selectedIds = computed(() =>
  selectedRows.value
    .map(item => item.id)
    .filter((id): id is number => typeof id === 'number')
)
const canWrite = computed(() => !auth.isReadOnly)

function createEmptyBrand(): BrandFormState {
  return {
    name: '',
    subTitle: '',
    firstLetter: '',
    sort: 0,
    factoryStatus: 1,
    showStatus: 1,
    productCount: 0,
    productCommentCount: 0,
    logo: '',
    bigPic: '',
    brandStory: ''
  }
}

function normalizeBrand(data: BrandRecord): BrandFormState {
  return {
    ...createEmptyBrand(),
    ...data,
    name: data.name || '',
    subTitle: data.subTitle || '',
    firstLetter: data.firstLetter || '',
    sort: Number(data.sort || 0),
    factoryStatus: Number(data.factoryStatus ?? 1),
    showStatus: Number(data.showStatus ?? 1),
    productCount: Number(data.productCount || 0),
    productCommentCount: Number(data.productCommentCount || 0),
    logo: data.logo || '',
    bigPic: data.bigPic || '',
    brandStory: data.brandStory || ''
  }
}

function statusType(value?: number) {
  return value === 1 ? 'success' : 'info'
}

function buildQuery(): BrandQueryParams {
  const query: BrandQueryParams = {
    pageNum: pageNum.value,
    pageSize: pageSize.value
  }

  if (keyword.value.trim()) {
    query.keyword = keyword.value.trim()
  }
  if (typeof showStatus.value === 'number') {
    query.showStatus = showStatus.value
  }

  return query
}

async function load() {
  loading.value = true

  try {
    const result = await fetchBrandList(buildQuery())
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
  showStatus.value = ''
  pageNum.value = 1
  void load()
}

function handleSelectionChange(selection: BrandRecord[]) {
  selectedRows.value = selection
}

function openCreateDialog() {
  dialogIsEdit.value = false
  form.value = createEmptyBrand()
  dialogVisible.value = true
}

async function openEditDialog(row: BrandRecord) {
  if (!row.id) {
    return
  }

  dialogIsEdit.value = true
  dialogVisible.value = true
  const result = await fetchBrand(row.id)
  form.value = normalizeBrand(result.data || row)
}

function validateForm() {
  if (!form.value.name.trim()) {
    ElMessage.warning('Please enter a brand name')
    return false
  }
  if (!form.value.logo.trim()) {
    ElMessage.warning('Please upload or enter a brand logo')
    return false
  }
  if (form.value.sort < 0) {
    ElMessage.warning('Sort cannot be less than 0')
    return false
  }
  return true
}

async function saveBrand() {
  if (!validateForm()) {
    return
  }

  dialogSubmitting.value = true

  try {
    const payload: BrandRecord = {
      ...form.value,
      firstLetter: form.value.firstLetter.trim()
        ? form.value.firstLetter.trim().slice(0, 1).toUpperCase()
        : undefined
    }
    if (dialogIsEdit.value && form.value.id) {
      await updateBrand(form.value.id, payload)
      ElMessage.success('Brand updated')
    } else {
      await createBrand(payload)
      ElMessage.success('Brand created')
    }
    dialogVisible.value = false
    await load()
  } finally {
    dialogSubmitting.value = false
  }
}

async function removeBrand(row: BrandRecord) {
  if (!row.id) {
    return
  }

  try {
    await ElMessageBox.confirm(`Delete brand ${row.name || row.id}?`, 'Delete Brand', {
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      type: 'warning'
    })
    await deleteBrand(row.id)
    ElMessage.success('Brand deleted')
    await load()
  } catch (error) {
    if (error !== 'cancel') {
      throw error
    }
  }
}

async function batchRemove() {
  if (!selectedIds.value.length) {
    ElMessage.warning('Select brands to delete')
    return
  }

  try {
    await ElMessageBox.confirm(`Delete ${selectedIds.value.length} selected brands?`, 'Batch Delete Brands', {
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      type: 'warning'
    })
    await batchDeleteBrands(selectedIds.value)
    ElMessage.success('Brands deleted')
    await load()
  } catch (error) {
    if (error !== 'cancel') {
      throw error
    }
  }
}

async function changeShowStatus(row: BrandRecord, nextStatus: number) {
  if (!row.id) {
    return
  }

  await updateBrandShowStatus([row.id], nextStatus)
  ElMessage.success(nextStatus === 1 ? 'Brand is visible' : 'Brand is hidden')
  await load()
}

async function changeFactoryStatus(row: BrandRecord, nextStatus: number) {
  if (!row.id) {
    return
  }

  await updateBrandFactoryStatus([row.id], nextStatus)
  ElMessage.success(nextStatus === 1 ? 'Marked as maker' : 'Maker flag removed')
  await load()
}

async function batchSetShowStatus(nextStatus: number) {
  if (!selectedIds.value.length) {
    ElMessage.warning('Select brands')
    return
  }

  await updateBrandShowStatus(selectedIds.value, nextStatus)
  ElMessage.success('Brand visibility updated')
  await load()
}

onMounted(() => {
  void load()
})
</script>

<template>
  <section class="page-stack">
    <div class="page-heading">
      <div>
        <p class="eyebrow">Catalog</p>
        <h2>Brand Management</h2>
        <p class="heading-description">Maintain product brands, logos, brand stories, storefront visibility, and maker status.</p>
      </div>
      <div class="heading-actions">
        <el-button v-if="canWrite" type="primary" @click="openCreateDialog">
          <Plus :size="16" />
          <span>New Brand</span>
        </el-button>
        <el-button @click="load">
          <RefreshCcw :size="16" />
          <span>Refresh</span>
        </el-button>
      </div>
    </div>

    <section class="content-panel">
      <div class="filter-grid">
        <el-input v-model="keyword" clearable placeholder="Brand name keyword" @clear="search" @keyup.enter="search">
          <template #prefix>
            <Search :size="16" />
          </template>
        </el-input>
        <el-select v-model="showStatus" clearable placeholder="Visibility">
          <el-option v-for="item in showStatusOptions" :key="String(item.value)" :label="item.label" :value="item.value" />
        </el-select>
        <div class="filter-actions">
          <el-button type="primary" @click="search">Search</el-button>
          <el-button @click="resetSearch">Reset</el-button>
        </div>
      </div>

      <div v-if="canWrite" class="table-toolbar">
        <div class="row-actions">
          <el-button :disabled="!selectedIds.length" @click="batchSetShowStatus(1)">Show Selected</el-button>
          <el-button :disabled="!selectedIds.length" @click="batchSetShowStatus(0)">Hide Selected</el-button>
          <el-button :disabled="!selectedIds.length" type="danger" @click="batchRemove">
            <Trash2 :size="14" />
            <span>Batch Delete</span>
          </el-button>
        </div>
      </div>

      <el-table
        v-loading="loading"
        :data="rows"
        border
        class="resource-table"
        empty-text="No brands yet"
        @selection-change="handleSelectionChange"
      >
        <el-table-column v-if="canWrite" type="selection" width="46" />
        <el-table-column prop="id" label="ID" width="78" />
        <el-table-column label="Logo" width="88">
          <template #default="{ row }">
            <el-image v-if="row.logo" class="table-image" :src="row.logo" fit="cover" lazy />
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="Brand" min-width="220">
          <template #default="{ row }">
            <div class="product-cell">
              <div>
                <strong>{{ row.name || '-' }}</strong>
                <p>{{ row.subTitle || row.brandStory || '-' }}</p>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="firstLetter" label="Initial" width="90" />
        <el-table-column prop="productCount" label="Products" width="96" />
        <el-table-column prop="sort" label="Sort" width="86" />
        <el-table-column label="Visible" width="96">
          <template #default="{ row }">
            <el-switch
              :model-value="row.showStatus"
              :disabled="!canWrite"
              :active-value="1"
              :inactive-value="0"
              @change="(value: string | number | boolean) => changeShowStatus(row, Number(value))"
            />
          </template>
        </el-table-column>
        <el-table-column label="Maker" width="100">
          <template #default="{ row }">
            <el-switch
              :model-value="row.factoryStatus"
              :disabled="!canWrite"
              :active-value="1"
              :inactive-value="0"
              @change="(value: string | number | boolean) => changeFactoryStatus(row, Number(value))"
            />
          </template>
        </el-table-column>
        <el-table-column label="Status" width="100">
          <template #default="{ row }">
            <el-tag :type="statusType(row.showStatus)" effect="plain">
              {{ row.showStatus === 1 ? 'Visible' : 'Hidden' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column v-if="canWrite" label="Actions" width="190" fixed="right">
          <template #default="{ row }">
            <div class="row-actions">
              <el-button size="small" type="primary" @click="openEditDialog(row)">
                <Edit :size="14" />
                <span>Edit</span>
              </el-button>
              <el-button size="small" type="danger" @click="removeBrand(row)">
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

    <el-dialog v-model="dialogVisible" :title="dialogIsEdit ? 'Edit Brand' : 'New Brand'" width="min(860px, 94vw)">
      <el-form label-width="112px">
        <div class="dialog-grid">
          <el-form-item label="Brand Name" required>
            <el-input v-model="form.name" placeholder="Enter brand name" />
          </el-form-item>
          <el-form-item label="Subtitle">
            <el-input v-model="form.subTitle" placeholder="Storefront subtitle" />
          </el-form-item>
          <el-form-item label="Initial">
            <el-input v-model="form.firstLetter" maxlength="1" placeholder="Leave blank to use the name initial" />
          </el-form-item>
          <el-form-item label="Sort">
            <el-input-number v-model="form.sort" :min="0" :precision="0" class="full-control" />
          </el-form-item>
          <el-form-item label="Visible">
            <el-switch v-model="form.showStatus" :active-value="1" :inactive-value="0" />
          </el-form-item>
          <el-form-item label="Maker">
            <el-switch v-model="form.factoryStatus" :active-value="1" :inactive-value="0" />
          </el-form-item>
        </div>
        <el-form-item label="Brand Logo" required>
          <ImageUpload v-model="form.logo" />
        </el-form-item>
        <el-form-item label="Logo URL">
          <el-input v-model="form.logo" placeholder="You can also paste an image URL" />
        </el-form-item>
        <el-form-item label="Hero Image">
          <ImageUpload v-model="form.bigPic" />
        </el-form-item>
        <el-form-item label="Hero URL">
          <el-input v-model="form.bigPic" placeholder="You can also paste a brand hero image URL" />
        </el-form-item>
        <el-form-item label="Brand Story">
          <el-input v-model="form.brandStory" type="textarea" :rows="5" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">Cancel</el-button>
        <el-button type="primary" :loading="dialogSubmitting" @click="saveBrand">Save</el-button>
      </template>
    </el-dialog>
  </section>
</template>
