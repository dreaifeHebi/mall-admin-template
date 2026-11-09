<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ArrowLeft, Edit, FolderTree, Plus, RefreshCcw, Trash2 } from '@lucide/vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import {
  createProductCategory,
  deleteProductCategory,
  fetchProductAttributeCategoriesWithAttr,
  fetchProductCategory,
  fetchProductCategoryAttrInfo,
  fetchProductCategoryList,
  updateProductCategory,
  updateProductCategoryNavStatus,
  updateProductCategoryShowStatus
} from '@/api/catalog'
import ImageUpload from '@/components/ImageUpload.vue'
import { useAuthStore } from '@/stores/auth'
import type {
  ProductAttributeCategoryItem,
  ProductCategoryFormData,
  ProductCategoryQueryParams,
  ProductCategoryRecord
} from '@/types/api'

type CategoryFormState = {
  id?: number
  parentId: number
  name: string
  subTitle: string
  productUnit: string
  navStatus: number
  showStatus: number
  sort: number
  icon: string
  keywords: string
  description: string
}

type CascaderOption = {
  label: string
  value: number
  children?: CascaderOption[]
}

const loading = ref(false)
const auth = useAuthStore()
const rows = ref<ProductCategoryRecord[]>([])
const selectedRows = ref<ProductCategoryRecord[]>([])
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)
const parentId = ref(0)
const parentName = ref('Top-level Categories')
const parentOptions = ref<ProductCategoryRecord[]>([])
const attributeCategories = ref<ProductAttributeCategoryItem[]>([])

const dialogVisible = ref(false)
const dialogSubmitting = ref(false)
const dialogIsEdit = ref(false)
const form = ref<CategoryFormState>(createEmptyCategory())
const attributePaths = ref<number[][]>([])

const selectedIds = computed(() =>
  selectedRows.value
    .map(item => item.id)
    .filter((id): id is number => typeof id === 'number')
)
const canWrite = computed(() => !auth.isReadOnly)

const parentSelectOptions = computed(() =>
  parentOptions.value.filter(
    (item): item is ProductCategoryRecord & { id: number } => typeof item.id === 'number'
  )
)

const attributeOptions = computed<CascaderOption[]>(() =>
  attributeCategories.value
    .filter(category => typeof category.id === 'number')
    .map(category => ({
      label: category.name || String(category.id),
      value: Number(category.id),
      children: (category.productAttributeList || [])
        .filter(attribute => typeof attribute.id === 'number')
        .map(attribute => ({
          label: attribute.name || String(attribute.id),
          value: Number(attribute.id)
        }))
    }))
)

function createEmptyCategory(defaultParentId = parentId.value): CategoryFormState {
  return {
    parentId: defaultParentId,
    name: '',
    subTitle: '',
    productUnit: '',
    navStatus: 1,
    showStatus: 1,
    sort: 0,
    icon: '',
    keywords: '',
    description: ''
  }
}

function normalizeCategory(data: ProductCategoryRecord): CategoryFormState {
  return {
    ...createEmptyCategory(),
    ...data,
    parentId: Number(data.parentId ?? 0),
    name: data.name || '',
    subTitle: data.subTitle || '',
    productUnit: data.productUnit || '',
    navStatus: Number(data.navStatus ?? 1),
    showStatus: Number(data.showStatus ?? 1),
    sort: Number(data.sort || 0),
    icon: data.icon || '',
    keywords: data.keywords || '',
    description: data.description || ''
  }
}

function buildQuery(): ProductCategoryQueryParams {
  return {
    pageNum: pageNum.value,
    pageSize: pageSize.value
  }
}

function levelLabel(value?: number) {
  if (value === 0) {
    return 'Level 1'
  }
  if (value === 1) {
    return 'Level 2'
  }
  return value === undefined || value === null ? '-' : `Level ${value + 1}`
}

async function loadParentOptions() {
  const result = await fetchProductCategoryList(0, { pageNum: 1, pageSize: 200 })
  parentOptions.value = result.data?.list || []
}

async function loadAttributes() {
  const result = await fetchProductAttributeCategoriesWithAttr()
  attributeCategories.value = result.data || []
}

async function load() {
  loading.value = true

  try {
    const result = await fetchProductCategoryList(parentId.value, buildQuery())
    const page = result.data || {}
    rows.value = page.list || []
    total.value = Number(page.total || 0)
  } finally {
    loading.value = false
  }
}

async function reloadAll() {
  await Promise.all([load(), loadParentOptions(), loadAttributes()])
}

function handleSelectionChange(selection: ProductCategoryRecord[]) {
  selectedRows.value = selection
}

function showRootCategories() {
  parentId.value = 0
  parentName.value = 'Top-level Categories'
  pageNum.value = 1
  void load()
}

function showChildren(row: ProductCategoryRecord) {
  if (!row.id) {
    return
  }
  parentId.value = row.id
  parentName.value = row.name || `Category ${row.id}`
  pageNum.value = 1
  void load()
}

function openCreateDialog() {
  dialogIsEdit.value = false
  form.value = createEmptyCategory(parentId.value)
  attributePaths.value = []
  dialogVisible.value = true
}

async function openEditDialog(row: ProductCategoryRecord) {
  if (!row.id) {
    return
  }

  dialogIsEdit.value = true
  dialogVisible.value = true
  const [detailResult, attrInfoResult] = await Promise.all([
    fetchProductCategory(row.id),
    fetchProductCategoryAttrInfo(row.id)
  ])
  form.value = normalizeCategory(detailResult.data || row)
  attributePaths.value = (attrInfoResult.data || [])
    .filter(
      item =>
        typeof item.attributeCategoryId === 'number' && typeof item.attributeId === 'number'
    )
    .map(item => [Number(item.attributeCategoryId), Number(item.attributeId)])
}

function validateForm() {
  if (!form.value.name.trim()) {
    ElMessage.warning('Please enter a category name')
    return false
  }
  if (form.value.sort < 0) {
    ElMessage.warning('Sort cannot be less than 0')
    return false
  }
  if (dialogIsEdit.value && form.value.id && form.value.parentId === form.value.id) {
    ElMessage.warning('The parent category cannot be itself')
    return false
  }
  return true
}

function buildPayload(): ProductCategoryFormData {
  const productAttributeIdList = attributePaths.value
    .map(path => path[path.length - 1])
    .filter((id): id is number => typeof id === 'number')

  return {
    ...form.value,
    productAttributeIdList
  }
}

async function saveCategory() {
  if (!validateForm()) {
    return
  }

  dialogSubmitting.value = true

  try {
    const payload = buildPayload()
    if (dialogIsEdit.value && form.value.id) {
      await updateProductCategory(form.value.id, payload)
      ElMessage.success('Category updated')
    } else {
      await createProductCategory(payload)
      ElMessage.success('Category created')
    }
    dialogVisible.value = false
    await reloadAll()
  } finally {
    dialogSubmitting.value = false
  }
}

async function removeCategory(row: ProductCategoryRecord) {
  if (!row.id) {
    return
  }

  try {
    await ElMessageBox.confirm(`Delete category ${row.name || row.id}?`, 'Delete Category', {
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      type: 'warning'
    })
    await deleteProductCategory(row.id)
    ElMessage.success('Category deleted')
    await reloadAll()
  } catch (error) {
    if (error !== 'cancel') {
      throw error
    }
  }
}

async function changeShowStatus(row: ProductCategoryRecord, nextStatus: number) {
  if (!row.id) {
    return
  }

  await updateProductCategoryShowStatus([row.id], nextStatus)
  ElMessage.success(nextStatus === 1 ? 'Category is visible' : 'Category is hidden')
  await load()
}

async function changeNavStatus(row: ProductCategoryRecord, nextStatus: number) {
  if (!row.id) {
    return
  }

  await updateProductCategoryNavStatus([row.id], nextStatus)
  ElMessage.success(nextStatus === 1 ? 'Category shown in navigation' : 'Category hidden from navigation')
  await load()
}

async function batchSetShowStatus(nextStatus: number) {
  if (!selectedIds.value.length) {
    ElMessage.warning('Select categories')
    return
  }

  await updateProductCategoryShowStatus(selectedIds.value, nextStatus)
  ElMessage.success('Category visibility updated')
  await load()
}

async function batchSetNavStatus(nextStatus: number) {
  if (!selectedIds.value.length) {
    ElMessage.warning('Select categories')
    return
  }

  await updateProductCategoryNavStatus(selectedIds.value, nextStatus)
  ElMessage.success('Category navigation status updated')
  await load()
}

onMounted(() => {
  void reloadAll()
})
</script>

<template>
  <section class="page-stack">
    <div class="page-heading">
      <div>
        <p class="eyebrow">Catalog</p>
        <h2>Product Categories</h2>
        <p class="heading-description">Maintain level-one and level-two categories, navigation visibility, icons, keywords, descriptions, and filter attribute links.</p>
      </div>
      <div class="heading-actions">
        <el-button v-if="parentId !== 0" @click="showRootCategories">
          <ArrowLeft :size="16" />
          <span>Back to Top Level</span>
        </el-button>
        <el-button v-if="canWrite" type="primary" @click="openCreateDialog">
          <Plus :size="16" />
          <span>New Category</span>
        </el-button>
        <el-button @click="reloadAll">
          <RefreshCcw :size="16" />
          <span>Refresh</span>
        </el-button>
      </div>
    </div>

    <section class="content-panel">
      <div class="panel-title-row">
        <h3>Current: {{ parentName }}</h3>
        <div v-if="canWrite" class="row-actions">
          <el-button :disabled="!selectedIds.length" @click="batchSetShowStatus(1)">Show Selected</el-button>
          <el-button :disabled="!selectedIds.length" @click="batchSetShowStatus(0)">Hide Selected</el-button>
          <el-button :disabled="!selectedIds.length" @click="batchSetNavStatus(1)">Show in Navigation</el-button>
          <el-button :disabled="!selectedIds.length" @click="batchSetNavStatus(0)">Hide from Navigation</el-button>
        </div>
      </div>

      <el-table
        v-loading="loading"
        :data="rows"
        border
        class="resource-table"
        empty-text="No categories yet"
        @selection-change="handleSelectionChange"
      >
        <el-table-column v-if="canWrite" type="selection" width="46" />
        <el-table-column prop="id" label="ID" width="78" />
        <el-table-column label="Icon" width="88">
          <template #default="{ row }">
            <el-image v-if="row.icon" class="table-image" :src="row.icon" fit="cover" lazy />
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="Category" min-width="230">
          <template #default="{ row }">
            <div class="product-cell">
              <div>
                <strong>{{ row.name || '-' }}</strong>
                <p>{{ row.subTitle || row.description || '-' }}</p>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="Level" width="86">
          <template #default="{ row }">{{ levelLabel(row.level) }}</template>
        </el-table-column>
        <el-table-column prop="productCount" label="Products" width="96" />
        <el-table-column prop="productUnit" label="Unit" width="90" />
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
        <el-table-column label="Navigation" width="96">
          <template #default="{ row }">
            <el-switch
              :model-value="row.navStatus"
              :disabled="!canWrite"
              :active-value="1"
              :inactive-value="0"
              @change="(value: string | number | boolean) => changeNavStatus(row, Number(value))"
            />
          </template>
        </el-table-column>
        <el-table-column prop="keywords" label="Keywords" min-width="140" />
        <el-table-column label="Actions" width="280" fixed="right">
          <template #default="{ row }">
            <div class="row-actions">
              <el-button
                v-if="row.level === 0"
                size="small"
                @click="showChildren(row)"
              >
                <FolderTree :size="14" />
                <span>Children</span>
              </el-button>
              <el-button v-if="canWrite" size="small" type="primary" @click="openEditDialog(row)">
                <Edit :size="14" />
                <span>Edit</span>
              </el-button>
              <el-button v-if="canWrite" size="small" type="danger" @click="removeCategory(row)">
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

    <el-dialog v-model="dialogVisible" :title="dialogIsEdit ? 'Edit Category' : 'New Category'" width="min(900px, 94vw)">
      <el-form label-width="118px">
        <div class="dialog-grid">
          <el-form-item label="Category Name" required>
            <el-input v-model="form.name" placeholder="Enter category name" />
          </el-form-item>
          <el-form-item label="Parent">
            <el-select v-model="form.parentId" class="full-control">
              <el-option label="No parent category" :value="0" />
              <el-option
                v-for="item in parentSelectOptions"
                :key="item.id"
                :label="item.name || String(item.id)"
                :value="item.id"
                :disabled="dialogIsEdit && item.id === form.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="Subtitle">
            <el-input v-model="form.subTitle" placeholder="Storefront subtitle" />
          </el-form-item>
          <el-form-item label="Unit">
            <el-input v-model="form.productUnit" placeholder="piece, box, pack, etc." />
          </el-form-item>
          <el-form-item label="Sort">
            <el-input-number v-model="form.sort" :min="0" :precision="0" class="full-control" />
          </el-form-item>
          <el-form-item label="Keywords">
            <el-input v-model="form.keywords" />
          </el-form-item>
          <el-form-item label="Visible">
            <el-switch v-model="form.showStatus" :active-value="1" :inactive-value="0" />
          </el-form-item>
          <el-form-item label="Navigation">
            <el-switch v-model="form.navStatus" :active-value="1" :inactive-value="0" />
          </el-form-item>
        </div>

        <el-form-item label="Category Icon">
          <ImageUpload v-model="form.icon" />
        </el-form-item>
        <el-form-item label="Icon URL">
          <el-input v-model="form.icon" placeholder="You can also paste an image URL" />
        </el-form-item>
        <el-form-item label="Filter Attributes">
          <el-cascader
            v-model="attributePaths"
            :options="attributeOptions"
            :props="{ multiple: true }"
            clearable
            filterable
            collapse-tags
            collapse-tags-tooltip
            class="full-control"
            placeholder="Select filter attributes for this category"
          />
        </el-form-item>
        <el-form-item label="Description">
          <el-input v-model="form.description" type="textarea" :rows="4" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">Cancel</el-button>
        <el-button type="primary" :loading="dialogSubmitting" @click="saveCategory">Save</el-button>
      </template>
    </el-dialog>
  </section>
</template>
