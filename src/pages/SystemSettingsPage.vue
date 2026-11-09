<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Edit, ListChecks, Plus, RefreshCcw, Search, Trash2 } from '@lucide/vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import {
  batchDeleteSysSettings,
  createSysSetting,
  deleteSysSetting,
  fetchAllSysSettings,
  fetchSysSetting,
  fetchSysSettingList,
  fetchSysSettingValue,
  updateSysSetting,
  updateSysSettingsBatch,
  updateSysSettingStatus
} from '@/api/settings'
import { useAuthStore } from '@/stores/auth'
import type { SysSettingQueryParams, SysSettingRecord } from '@/types/api'

type SysSettingFormState = Required<
  Pick<SysSettingRecord, 'settingKey' | 'settingValue' | 'settingName' | 'description' | 'type' | 'status'>
> & {
  id?: number
}

type BatchSettingItem = {
  settingKey: string
  settingName: string
  settingValue: string
}

const loading = ref(false)
const auth = useAuthStore()
const rows = ref<SysSettingRecord[]>([])
const selectedRows = ref<SysSettingRecord[]>([])
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)
const filters = ref({
  settingKey: '',
  settingName: '',
  type: '' as number | '',
  status: '' as number | ''
})

const dialogVisible = ref(false)
const dialogSubmitting = ref(false)
const isEdit = ref(false)
const form = ref<SysSettingFormState>(createEmptySetting())

const batchDialogVisible = ref(false)
const batchSubmitting = ref(false)
const batchSettings = ref<BatchSettingItem[]>([])
const canWrite = computed(() => !auth.isReadOnly)

const typeOptions = [
  { label: 'System Setting', value: 1 },
  { label: 'Business Setting', value: 2 },
  { label: 'Other', value: 3 }
]

const statusOptions: Array<{ label: string; value: number | '' }> = [
  { label: 'All', value: '' },
  { label: 'Enabled', value: 1 },
  { label: 'Disabled', value: 0 }
]

const selectedIds = computed(() =>
  selectedRows.value
    .map(item => item.id)
    .filter((id): id is number => typeof id === 'number')
)

function createEmptySetting(): SysSettingFormState {
  return {
    settingKey: '',
    settingValue: '',
    settingName: '',
    description: '',
    type: 1,
    status: 1
  }
}

function normalizeSetting(row: SysSettingRecord): SysSettingFormState {
  return {
    ...createEmptySetting(),
    ...row,
    settingKey: row.settingKey || '',
    settingValue: row.settingValue || '',
    settingName: row.settingName || '',
    description: row.description || '',
    type: Number(row.type || 1),
    status: Number(row.status ?? 1)
  }
}

function buildQuery(): SysSettingQueryParams {
  const query: SysSettingQueryParams = {
    pageNum: pageNum.value,
    pageSize: pageSize.value
  }
  if (filters.value.settingKey.trim()) {
    query.settingKey = filters.value.settingKey.trim()
  }
  if (filters.value.settingName.trim()) {
    query.settingName = filters.value.settingName.trim()
  }
  if (typeof filters.value.type === 'number') {
    query.type = filters.value.type
  }
  if (typeof filters.value.status === 'number') {
    query.status = filters.value.status
  }
  return query
}

function formatDate(value?: string) {
  if (!value) {
    return '-'
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('en-US', { hour12: false })
}

function typeLabel(type?: number) {
  return typeOptions.find(item => item.value === type)?.label || 'Other'
}

function typeTag(type?: number) {
  if (type === 1) {
    return 'primary'
  }
  if (type === 2) {
    return 'success'
  }
  return 'info'
}

function truncated(value?: string) {
  if (!value) {
    return '-'
  }
  return value.length > 50 ? `${value.slice(0, 50)}...` : value
}

async function load() {
  loading.value = true

  try {
    const result = await fetchSysSettingList(buildQuery())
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
  filters.value = {
    settingKey: '',
    settingName: '',
    type: '',
    status: ''
  }
  pageNum.value = 1
  void load()
}

function handleSelectionChange(selection: SysSettingRecord[]) {
  selectedRows.value = selection
}

function openCreateDialog() {
  isEdit.value = false
  form.value = createEmptySetting()
  dialogVisible.value = true
}

async function openEditDialog(row: SysSettingRecord) {
  if (!row.id) {
    return
  }
  isEdit.value = true
  const result = await fetchSysSetting(row.id)
  form.value = normalizeSetting(result.data || row)
  dialogVisible.value = true
}

function validateForm() {
  if (!form.value.settingKey.trim() || form.value.settingKey.trim().length < 2) {
    ElMessage.warning('Setting key must be at least 2 characters')
    return false
  }
  if (!form.value.settingValue.trim()) {
    ElMessage.warning('Please enter a setting value')
    return false
  }
  if (!form.value.settingName.trim()) {
    ElMessage.warning('Please enter a setting name')
    return false
  }
  return true
}

async function saveSetting() {
  if (!validateForm()) {
    return
  }

  dialogSubmitting.value = true

  try {
    const payload: SysSettingRecord = {
      settingKey: form.value.settingKey.trim(),
      settingValue: form.value.settingValue,
      settingName: form.value.settingName.trim(),
      description: form.value.description.trim() || undefined,
      type: form.value.type,
      status: form.value.status
    }
    if (isEdit.value && form.value.id) {
      await updateSysSetting(form.value.id, payload)
      ElMessage.success('System setting updated')
    } else {
      await createSysSetting(payload)
      ElMessage.success('System setting created')
    }
    dialogVisible.value = false
    await load()
  } finally {
    dialogSubmitting.value = false
  }
}

async function changeStatus(row: SysSettingRecord, nextStatus: number) {
  if (!row.id) {
    return
  }

  try {
    await ElMessageBox.confirm('Change this system setting status?', 'System Setting Status', {
      confirmButtonText: 'Confirm',
      cancelButtonText: 'Cancel',
      type: 'warning'
    })
    await updateSysSettingStatus(row.id, nextStatus)
    ElMessage.success('Status updated')
    await load()
  } catch (error) {
    if (error !== 'cancel') {
      throw error
    }
    await load()
  }
}

async function showSettingValue(row: SysSettingRecord) {
  if (!row.settingKey) {
    return
  }
  const result = await fetchSysSettingValue(row.settingKey)
  await ElMessageBox.alert(result.data || '', row.settingName || row.settingKey, {
    confirmButtonText: 'Close'
  })
}

async function removeSetting(row: SysSettingRecord) {
  if (!row.id) {
    return
  }

  try {
    await ElMessageBox.confirm(`Delete system setting ${row.settingKey || row.id}?`, 'Delete System Setting', {
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      type: 'warning'
    })
    await deleteSysSetting(row.id)
    ElMessage.success('System setting deleted')
    await load()
  } catch (error) {
    if (error !== 'cancel') {
      throw error
    }
  }
}

async function batchDelete() {
  if (!selectedIds.value.length) {
    ElMessage.warning('Select system settings to delete')
    return
  }

  try {
    await ElMessageBox.confirm(`Delete ${selectedIds.value.length} selected system settings?`, 'Batch Delete', {
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      type: 'warning'
    })
    await batchDeleteSysSettings(selectedIds.value)
    ElMessage.success('Batch delete complete')
    await load()
  } catch (error) {
    if (error !== 'cancel') {
      throw error
    }
  }
}

async function openBatchDialog() {
  const result = await fetchAllSysSettings()
  const settings = result.data || {}
  batchSettings.value = Object.entries(settings).map(([settingKey, settingValue]) => {
    const row = rows.value.find(item => item.settingKey === settingKey)
    return {
      settingKey,
      settingValue,
      settingName: row?.settingName || settingKey
    }
  })
  batchDialogVisible.value = true
}

async function saveBatchSettings() {
  const payload: Record<string, string> = {}
  for (const item of batchSettings.value) {
    payload[item.settingKey] = item.settingValue
  }

  batchSubmitting.value = true

  try {
    await updateSysSettingsBatch(payload)
    ElMessage.success('Batch update complete')
    batchDialogVisible.value = false
    await load()
  } finally {
    batchSubmitting.value = false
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
        <p class="eyebrow">System</p>
        <h2>System Settings</h2>
        <p class="heading-description">Manage system configuration entries, business configuration entries, status, and batch setting values.</p>
      </div>
      <div class="heading-actions">
        <el-button v-if="canWrite" type="primary" @click="openCreateDialog">
          <Plus :size="16" />
          <span>New Setting</span>
        </el-button>
        <el-button v-if="canWrite" @click="openBatchDialog">
          <ListChecks :size="16" />
          <span>Batch Update</span>
        </el-button>
        <el-button v-if="canWrite" :disabled="!selectedIds.length" type="danger" @click="batchDelete">
          <Trash2 :size="16" />
          <span>Batch Delete</span>
        </el-button>
        <el-button @click="load">
          <RefreshCcw :size="16" />
          <span>Refresh</span>
        </el-button>
      </div>
    </div>

    <section class="content-panel">
      <div class="filter-grid">
        <el-input v-model="filters.settingKey" clearable placeholder="Setting Key" @clear="search" @keyup.enter="search">
          <template #prefix>
            <Search :size="16" />
          </template>
        </el-input>
        <el-input v-model="filters.settingName" clearable placeholder="Setting Name" @clear="search" @keyup.enter="search" />
        <el-select v-model="filters.type" clearable placeholder="Type">
          <el-option v-for="item in typeOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
        <el-select v-model="filters.status" clearable placeholder="Status">
          <el-option v-for="item in statusOptions" :key="String(item.value)" :label="item.label" :value="item.value" />
        </el-select>
        <div class="filter-actions">
          <el-button type="primary" @click="search">Search</el-button>
          <el-button @click="resetSearch">Reset</el-button>
        </div>
      </div>

      <el-table
        v-loading="loading"
        :data="rows"
        border
        class="resource-table"
        empty-text="No system settings yet"
        @selection-change="handleSelectionChange"
      >
        <el-table-column v-if="canWrite" type="selection" width="46" />
        <el-table-column prop="id" label="ID" width="76" />
        <el-table-column label="Setting" min-width="230">
          <template #default="{ row }">
            <div class="product-cell">
              <div>
                <strong>{{ row.settingKey || '-' }}</strong>
                <p>{{ row.settingName || '-' }}</p>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="Value" min-width="240">
          <template #default="{ row }">{{ truncated(row.settingValue) }}</template>
        </el-table-column>
        <el-table-column label="Type" width="110">
          <template #default="{ row }">
            <el-tag :type="typeTag(row.type)" effect="plain">{{ typeLabel(row.type) }}</el-tag>
          </template>
        </el-table-column>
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
        <el-table-column label="Actions" :width="canWrite ? 270 : 120" fixed="right">
          <template #default="{ row }">
            <div class="row-actions">
              <el-button size="small" @click="showSettingValue(row)">View Value</el-button>
              <el-button v-if="canWrite" size="small" type="primary" @click="openEditDialog(row)">
                <Edit :size="14" />
                <span>Edit</span>
              </el-button>
              <el-button v-if="canWrite" size="small" type="danger" @click="removeSetting(row)">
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

    <el-dialog v-model="dialogVisible" :title="isEdit ? 'Edit System Setting' : 'New System Setting'" width="min(760px, 94vw)">
      <el-form label-width="104px">
        <div class="dialog-grid">
          <el-form-item label="Setting Key" required>
            <el-input v-model="form.settingKey" :disabled="isEdit" />
          </el-form-item>
          <el-form-item label="Setting Name" required>
            <el-input v-model="form.settingName" />
          </el-form-item>
          <el-form-item label="Type" required>
            <el-select v-model="form.type" class="full-control">
              <el-option v-for="item in typeOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="Enabled">
            <el-switch v-model="form.status" :active-value="1" :inactive-value="0" />
          </el-form-item>
        </div>
        <el-form-item label="Setting Value" required>
          <el-input v-model="form.settingValue" type="textarea" :rows="4" />
        </el-form-item>
        <el-form-item label="Description">
          <el-input v-model="form.description" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">Cancel</el-button>
        <el-button type="primary" :loading="dialogSubmitting" @click="saveSetting">Save</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="batchDialogVisible" title="Batch Update Settings" width="min(820px, 94vw)">
      <el-empty v-if="!batchSettings.length" description="No enabled settings" />
      <el-form v-else label-width="160px">
        <el-form-item v-for="item in batchSettings" :key="item.settingKey" :label="item.settingName">
          <el-input v-model="item.settingValue" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="batchDialogVisible = false">Cancel</el-button>
        <el-button type="primary" :disabled="!batchSettings.length" :loading="batchSubmitting" @click="saveBatchSettings">
          Save
        </el-button>
      </template>
    </el-dialog>
  </section>
</template>
