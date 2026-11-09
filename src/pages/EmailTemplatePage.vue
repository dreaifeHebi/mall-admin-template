<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Edit, Mail, Plus, RefreshCcw, Search, Trash2 } from '@lucide/vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import {
  batchDeleteEmailTemplates,
  createEmailTemplate,
  deleteEmailTemplate,
  fetchEmailTemplate,
  fetchEmailTemplateList,
  updateEmailTemplate,
  updateEmailTemplateStatus
} from '@/api/emailTemplates'
import { useAuthStore } from '@/stores/auth'
import type { EmailTemplateQueryParams, EmailTemplateRecord } from '@/types/api'

const loading = ref(false)
const auth = useAuthStore()
const rows = ref<EmailTemplateRecord[]>([])
const selectedRows = ref<EmailTemplateRecord[]>([])
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)
const templateName = ref('')
const triggerScene = ref<number | ''>('')
const status = ref<number | ''>('')

const templateDialog = ref({
  visible: false,
  submitting: false,
  isEdit: false,
  form: createEmptyTemplate()
})
const canWrite = computed(() => !auth.isReadOnly)

const sceneOptions = [
  { label: 'Order Notice', value: 0 },
  { label: 'Tracking Notice', value: 1 },
  { label: 'Registration Confirmation', value: 2 },
  { label: 'Order Change', value: 3 },
  { label: 'Password Reset', value: 4 }
]

const statusOptions: Array<{ label: string; value: number | '' }> = [
  { label: 'All', value: '' },
  { label: 'Enabled', value: 1 },
  { label: 'Disabled', value: 0 }
]

function createEmptyTemplate(): EmailTemplateRecord {
  return {
    templateName: '',
    triggerScene: 0,
    subject: '',
    content: '',
    status: 1,
    note: ''
  }
}

function sceneLabel(value?: number) {
  return sceneOptions.find(item => item.value === value)?.label || '-'
}

function formatDate(value?: string) {
  if (!value) {
    return '-'
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('en-US', { hour12: false })
}

function buildQuery(): EmailTemplateQueryParams {
  const query: EmailTemplateQueryParams = {
    pageNum: pageNum.value,
    pageSize: pageSize.value
  }

  if (templateName.value.trim()) {
    query.templateName = templateName.value.trim()
  }
  if (typeof triggerScene.value === 'number') {
    query.triggerScene = triggerScene.value
  }
  if (typeof status.value === 'number') {
    query.status = status.value
  }

  return query
}

async function load() {
  loading.value = true

  try {
    const result = await fetchEmailTemplateList(buildQuery())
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
  templateName.value = ''
  triggerScene.value = ''
  status.value = ''
  pageNum.value = 1
  void load()
}

function handleSelectionChange(selection: EmailTemplateRecord[]) {
  selectedRows.value = selection
}

function openCreateDialog() {
  templateDialog.value = {
    visible: true,
    submitting: false,
    isEdit: false,
    form: createEmptyTemplate()
  }
}

async function openEditDialog(row: EmailTemplateRecord) {
  if (!row.id) {
    return
  }

  const result = await fetchEmailTemplate(row.id)
  templateDialog.value = {
    visible: true,
    submitting: false,
    isEdit: true,
    form: { ...createEmptyTemplate(), ...(result.data || {}) }
  }
}

function validateTemplate() {
  const form = templateDialog.value.form
  if (!form.templateName?.trim()) {
    ElMessage.warning('Please enter a template name')
    return false
  }
  if (form.triggerScene === undefined || form.triggerScene === null) {
    ElMessage.warning('Please select a trigger scene')
    return false
  }
  if (!form.subject?.trim()) {
    ElMessage.warning('Please enter an email subject')
    return false
  }
  if (!form.content?.trim()) {
    ElMessage.warning('Please enter email content')
    return false
  }
  return true
}

async function saveTemplate() {
  if (!validateTemplate()) {
    return
  }

  templateDialog.value.submitting = true

  try {
    const form = templateDialog.value.form
    if (templateDialog.value.isEdit && form.id) {
      await updateEmailTemplate(form.id, form)
      ElMessage.success('Email template updated')
    } else {
      await createEmailTemplate(form)
      ElMessage.success('Email template created')
    }
    templateDialog.value.visible = false
    await load()
  } finally {
    templateDialog.value.submitting = false
  }
}

async function changeStatus(row: EmailTemplateRecord, nextStatus: number) {
  if (!row.id) {
    return
  }

  try {
    await ElMessageBox.confirm('Change this template status?', 'Template Status', {
      confirmButtonText: 'Confirm',
      cancelButtonText: 'Cancel',
      type: 'warning'
    })
    await updateEmailTemplateStatus(row.id, nextStatus)
    ElMessage.success('Status updated')
    await load()
  } catch (error) {
    if (error !== 'cancel') {
      throw error
    }
    await load()
  }
}

async function deleteTemplate(row: EmailTemplateRecord) {
  if (!row.id) {
    return
  }

  try {
    await ElMessageBox.confirm(`Delete template ${row.templateName || row.id}?`, 'Delete Email Template', {
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      type: 'warning'
    })
    await deleteEmailTemplate(row.id)
    ElMessage.success('Email template deleted')
    await load()
  } catch (error) {
    if (error !== 'cancel') {
      throw error
    }
  }
}

async function deleteSelected() {
  const ids = selectedRows.value
    .filter(row => typeof row.id === 'number')
    .map(row => row.id as number)
  if (!ids.length) {
    ElMessage.warning('Select templates to delete')
    return
  }

  try {
    await ElMessageBox.confirm(`Delete ${ids.length} selected email templates?`, 'Batch Delete', {
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      type: 'warning'
    })
    await batchDeleteEmailTemplates(ids)
    ElMessage.success('Batch delete complete')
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
        <p class="eyebrow">Email</p>
        <h2>Email Templates</h2>
        <p class="heading-description">Maintain email content for order notices, tracking notices, registration confirmation, order changes, and password recovery.</p>
      </div>
      <div class="heading-actions">
        <el-button v-if="canWrite" type="primary" @click="openCreateDialog">
          <Plus :size="16" />
          <span>Add Template</span>
        </el-button>
        <el-button @click="load">
          <RefreshCcw :size="16" />
          <span>Refresh</span>
        </el-button>
      </div>
    </div>

    <section class="content-panel">
      <div class="filter-grid">
        <el-input
          v-model="templateName"
          clearable
          placeholder="Template Name"
          @clear="search"
          @keyup.enter="search"
        >
          <template #prefix>
            <Search :size="16" />
          </template>
        </el-input>
        <el-select v-model="triggerScene" placeholder="Trigger Scene" clearable>
          <el-option v-for="item in sceneOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
        <el-select v-model="status" placeholder="Status" clearable>
          <el-option v-for="item in statusOptions" :key="String(item.value)" :label="item.label" :value="item.value" />
        </el-select>
        <div class="filter-actions">
          <el-button type="primary" @click="search">Search</el-button>
          <el-button @click="resetSearch">Reset</el-button>
          <el-button v-if="canWrite" type="danger" @click="deleteSelected">Batch Delete</el-button>
        </div>
      </div>

      <el-table
        v-loading="loading"
        :data="rows"
        border
        class="resource-table"
        empty-text="No email templates yet"
        @selection-change="handleSelectionChange"
      >
        <el-table-column v-if="canWrite" type="selection" width="52" />
        <el-table-column prop="id" label="ID" width="76" />
        <el-table-column prop="templateName" label="Template Name" min-width="160" />
        <el-table-column label="Trigger Scene" width="140">
          <template #default="{ row }">{{ sceneLabel(row.triggerScene) }}</template>
        </el-table-column>
        <el-table-column prop="subject" label="Email Subject" min-width="220" />
        <el-table-column label="Status" width="92">
          <template #default="{ row }">
            <el-switch
              :model-value="row.status"
              :disabled="!canWrite"
              :active-value="1"
              :inactive-value="0"
              @change="value => changeStatus(row, Number(value))"
            />
          </template>
        </el-table-column>
        <el-table-column label="Created At" min-width="170">
          <template #default="{ row }">{{ formatDate(row.createTime) }}</template>
        </el-table-column>
        <el-table-column v-if="canWrite" label="Actions" width="160" fixed="right">
          <template #default="{ row }">
            <div class="row-actions">
              <el-button size="small" type="primary" @click="openEditDialog(row)">
                <Edit :size="14" />
                <span>Edit</span>
              </el-button>
              <el-button size="small" type="danger" @click="deleteTemplate(row)">
                <Trash2 :size="14" />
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

    <el-dialog
      v-model="templateDialog.visible"
      :title="templateDialog.isEdit ? 'Edit Email Template' : 'Add Email Template'"
      width="720px"
    >
      <el-form label-width="96px">
        <div class="form-grid">
          <el-form-item label="Template Name" required>
            <el-input v-model="templateDialog.form.templateName" />
          </el-form-item>
          <el-form-item label="Trigger Scene" required>
            <el-select v-model="templateDialog.form.triggerScene" class="full-control">
              <el-option v-for="item in sceneOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
        </div>
        <el-form-item label="Email Subject" required>
          <el-input v-model="templateDialog.form.subject" />
        </el-form-item>
        <el-form-item label="Email Body" required>
          <el-input v-model="templateDialog.form.content" type="textarea" :rows="10" />
        </el-form-item>
        <el-form-item label="Status">
          <el-radio-group v-model="templateDialog.form.status">
            <el-radio :value="1">Enabled</el-radio>
            <el-radio :value="0">Disabled</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="Note">
          <el-input v-model="templateDialog.form.note" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="templateDialog.visible = false">Cancel</el-button>
        <el-button type="primary" :loading="templateDialog.submitting" @click="saveTemplate">Save</el-button>
      </template>
    </el-dialog>
  </section>
</template>
