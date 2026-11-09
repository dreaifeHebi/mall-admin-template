<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Edit, Plus, RefreshCcw, Trash2 } from '@lucide/vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import {
  createBanner,
  deleteBanner,
  fetchBanner,
  fetchBannerList,
  updateBanner,
  updateBannerStatus
} from '@/api/marketing'
import ImageUpload from '@/components/ImageUpload.vue'
import { useAuthStore } from '@/stores/auth'
import type { BannerQueryParams, BannerRecord } from '@/types/api'

type BannerFormState = Required<Pick<BannerRecord, 'title' | 'imageUrl' | 'linkUrl' | 'sort' | 'status'>> & {
  id?: number
}

const loading = ref(false)
const auth = useAuthStore()
const rows = ref<BannerRecord[]>([])
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)

const dialogVisible = ref(false)
const dialogSubmitting = ref(false)
const isEdit = ref(false)
const form = ref<BannerFormState>(createEmptyBanner())
const canWrite = computed(() => !auth.isReadOnly)

function createEmptyBanner(): BannerFormState {
  return {
    title: '',
    imageUrl: '',
    linkUrl: '',
    sort: 0,
    status: 1
  }
}

function normalizeBanner(row: BannerRecord): BannerFormState {
  return {
    ...createEmptyBanner(),
    ...row,
    title: row.title || '',
    imageUrl: row.imageUrl || '',
    linkUrl: row.linkUrl || '',
    sort: Number(row.sort || 0),
    status: Number(row.status ?? 1)
  }
}

function buildQuery(): BannerQueryParams {
  return {
    pageNum: pageNum.value,
    pageSize: pageSize.value
  }
}

function formatDate(value?: string) {
  if (!value) {
    return '-'
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('en-US', { hour12: false })
}

async function load() {
  loading.value = true

  try {
    const result = await fetchBannerList(buildQuery())
    const page = result.data || {}
    rows.value = page.list || []
    total.value = Number(page.total || 0)
  } finally {
    loading.value = false
  }
}

function openCreateDialog() {
  isEdit.value = false
  form.value = createEmptyBanner()
  dialogVisible.value = true
}

async function openEditDialog(row: BannerRecord) {
  if (!row.id) {
    return
  }
  isEdit.value = true
  const result = await fetchBanner(row.id)
  form.value = normalizeBanner(result.data || row)
  dialogVisible.value = true
}

function validateForm() {
  if (!form.value.title.trim()) {
    ElMessage.warning('Please enter a banner title')
    return false
  }
  if (!form.value.imageUrl.trim()) {
    ElMessage.warning('Please upload or enter a banner image')
    return false
  }
  return true
}

async function saveBanner() {
  if (!validateForm()) {
    return
  }

  dialogSubmitting.value = true

  try {
    const payload: BannerRecord = {
      title: form.value.title.trim(),
      imageUrl: form.value.imageUrl.trim(),
      linkUrl: form.value.linkUrl.trim() || undefined,
      sort: form.value.sort,
      status: form.value.status
    }
    if (isEdit.value && form.value.id) {
      await updateBanner(form.value.id, payload)
      ElMessage.success('Banner updated')
    } else {
      await createBanner(payload)
      ElMessage.success('Banner created')
    }
    dialogVisible.value = false
    await load()
  } finally {
    dialogSubmitting.value = false
  }
}

async function changeStatus(row: BannerRecord, nextStatus: number) {
  if (!row.id) {
    return
  }

  try {
    await ElMessageBox.confirm('Change this banner status?', 'Banner Status', {
      confirmButtonText: 'Confirm',
      cancelButtonText: 'Cancel',
      type: 'warning'
    })
    await updateBannerStatus(row.id, nextStatus)
    ElMessage.success('Status updated')
    await load()
  } catch (error) {
    if (error !== 'cancel') {
      throw error
    }
    await load()
  }
}

async function removeBanner(row: BannerRecord) {
  if (!row.id) {
    return
  }

  try {
    await ElMessageBox.confirm(`Delete banner ${row.title || row.id}?`, 'Delete Banner', {
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      type: 'warning'
    })
    await deleteBanner(row.id)
    ElMessage.success('Banner deleted')
    await load()
  } catch (error) {
    if (error !== 'cancel') {
      throw error
    }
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
        <p class="eyebrow">Marketing</p>
        <h2>Banners</h2>
        <p class="heading-description">Manage storefront home banners, destination links, sort order, and status.</p>
      </div>
      <div class="heading-actions">
        <el-button v-if="canWrite" type="primary" @click="openCreateDialog">
          <Plus :size="16" />
          <span>New Banner</span>
        </el-button>
        <el-button @click="load">
          <RefreshCcw :size="16" />
          <span>Refresh</span>
        </el-button>
      </div>
    </div>

    <section class="content-panel">
      <el-table v-loading="loading" :data="rows" border class="resource-table" empty-text="No banners yet">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column label="Image" width="132">
          <template #default="{ row }">
            <el-image v-if="row.imageUrl" class="table-image" :src="row.imageUrl" fit="cover" lazy />
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="Title" min-width="220">
          <template #default="{ row }">
            <div class="product-cell">
              <div>
                <strong>{{ row.title || '-' }}</strong>
                <p>{{ row.linkUrl || 'No destination link set' }}</p>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="sort" label="Sort" width="90" />
        <el-table-column label="Status" width="96">
          <template #default="{ row }">
            <el-switch
              :model-value="row.status"
              :disabled="!canWrite"
              :active-value="1"
              :inactive-value="0"
              @change="changeStatus(row, Number($event))"
            />
          </template>
        </el-table-column>
        <el-table-column label="Created At" min-width="170">
          <template #default="{ row }">{{ formatDate(row.createTime) }}</template>
        </el-table-column>
        <el-table-column v-if="canWrite" label="Actions" width="210" fixed="right">
          <template #default="{ row }">
            <div class="row-actions">
              <el-button size="small" type="primary" @click="openEditDialog(row)">
                <Edit :size="14" />
                <span>Edit</span>
              </el-button>
              <el-button size="small" type="danger" @click="removeBanner(row)">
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
          :page-sizes="[5, 10, 15, 20]"
          @size-change="load"
          @current-change="load"
        />
      </div>
    </section>

    <el-dialog v-model="dialogVisible" :title="isEdit ? 'Edit Banner' : 'New Banner'" width="min(760px, 94vw)">
      <el-form label-width="112px">
        <div class="dialog-grid">
          <el-form-item label="Title" required>
            <el-input v-model="form.title" maxlength="100" />
          </el-form-item>
          <el-form-item label="Destination">
            <el-input v-model="form.linkUrl" placeholder="/products/1 or https://..." />
          </el-form-item>
          <el-form-item label="Sort">
            <el-input-number v-model="form.sort" :min="0" :max="999" class="full-control" />
          </el-form-item>
          <el-form-item label="Status">
            <el-switch v-model="form.status" :active-value="1" :inactive-value="0" />
          </el-form-item>
        </div>
        <el-form-item label="Banner Image" required>
          <ImageUpload v-model="form.imageUrl" :max-size-mb="3" />
        </el-form-item>
        <el-form-item label="Image URL">
          <el-input v-model="form.imageUrl" placeholder="You can also paste an image URL" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">Cancel</el-button>
        <el-button type="primary" :loading="dialogSubmitting" @click="saveBanner">Save</el-button>
      </template>
    </el-dialog>
  </section>
</template>
