<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Edit, RefreshCcw, Search, Snowflake, Trash2 } from '@lucide/vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import {
  batchFreezeMallUsers,
  deleteMallUser,
  fetchMallUser,
  fetchMallUserList,
  updateMallUser,
  updateMallUserStatus
} from '@/api/users'
import ImageUpload from '@/components/ImageUpload.vue'
import type { MallUserQueryParams, MallUserRecord } from '@/types/api'

type MallUserFormState = {
  id?: number
  username: string
  nickname: string
  phone: string
  email: string
  avatar: string
  gender: number
  birthday: string
  city: string
  job: string
  personalizedSignature: string
  status: number
  emailVerified: number
  sourceType?: number
}

const loading = ref(false)
const rows = ref<MallUserRecord[]>([])
const selectedRows = ref<MallUserRecord[]>([])
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)
const keyword = ref('')
const status = ref<number | ''>('')

const dialogVisible = ref(false)
const dialogSubmitting = ref(false)
const form = ref<MallUserFormState>(createEmptyUser())

const statusOptions: Array<{ label: string; value: number | '' }> = [
  { label: '全部', value: '' },
  { label: '正常', value: 1 },
  { label: '冻结', value: 0 }
]

const genderOptions = [
  { label: '未知', value: 0 },
  { label: '男', value: 1 },
  { label: '女', value: 2 }
]

const selectedIds = computed(() =>
  selectedRows.value
    .map(item => item.id)
    .filter((id): id is number => typeof id === 'number')
)
function createEmptyUser(): MallUserFormState {
  return {
    username: '',
    nickname: '',
    phone: '',
    email: '',
    avatar: '',
    gender: 0,
    birthday: '',
    city: '',
    job: '',
    personalizedSignature: '',
    status: 1,
    emailVerified: 0
  }
}

function normalizeUser(data: MallUserRecord): MallUserFormState {
  return {
    ...createEmptyUser(),
    ...data,
    username: data.username || '',
    nickname: data.nickname || '',
    phone: data.phone || '',
    email: data.email || '',
    avatar: data.avatar || '',
    gender: Number(data.gender ?? 0),
    birthday: data.birthday ? String(data.birthday).slice(0, 10) : '',
    city: data.city || '',
    job: data.job || '',
    personalizedSignature: data.personalizedSignature || '',
    status: Number(data.status ?? 1),
    emailVerified: Number(data.emailVerified ?? 0)
  }
}

function buildQuery(): MallUserQueryParams {
  const query: MallUserQueryParams = {
    pageNum: pageNum.value,
    pageSize: pageSize.value
  }
  if (keyword.value.trim()) {
    query.keyword = keyword.value.trim()
  }
  if (typeof status.value === 'number') {
    query.status = status.value
  }
  return query
}

function formatDate(value?: string) {
  if (!value) {
    return '-'
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('zh-CN', { hour12: false })
}

function statusType(value?: number) {
  return value === 1 ? 'success' : 'danger'
}

async function load() {
  loading.value = true

  try {
    const result = await fetchMallUserList(buildQuery())
    const page = result.data || {}
    rows.value = page.list || []
    total.value = Number(page.total || 0)
  } finally {
    loading.value = false
  }
}

async function reloadAll() {
  await load()
}

function search() {
  pageNum.value = 1
  void load()
}

function resetSearch() {
  keyword.value = ''
  status.value = ''
  pageNum.value = 1
  void load()
}

function handleSelectionChange(selection: MallUserRecord[]) {
  selectedRows.value = selection
}

async function openEditDialog(row: MallUserRecord) {
  if (!row.id) {
    return
  }
  const result = await fetchMallUser(row.id)
  form.value = normalizeUser(result.data || row)
  dialogVisible.value = true
}

function validateForm() {
  if (!form.value.username.trim()) {
    ElMessage.warning('请填写用户名')
    return false
  }
  if (form.value.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.value.email.trim())) {
    ElMessage.warning('邮箱格式不正确')
    return false
  }
  if (form.value.phone.trim() && !/^1[3-9]\d{9}$/.test(form.value.phone.trim())) {
    ElMessage.warning('手机号格式不正确')
    return false
  }
  return true
}

async function saveUser() {
  if (!form.value.id || !validateForm()) {
    return
  }

  dialogSubmitting.value = true

  try {
    await updateMallUser(form.value.id, {
      ...form.value,
      birthday: form.value.birthday || undefined,
      email: form.value.email.trim() || undefined,
      phone: form.value.phone.trim() || undefined
    })
    if (form.value.status === 0 || form.value.status === 1) {
      await updateMallUserStatus(form.value.id, form.value.status)
    }
    ElMessage.success('商城用户已更新')
    dialogVisible.value = false
    await load()
  } finally {
    dialogSubmitting.value = false
  }
}

async function changeStatus(row: MallUserRecord, nextStatus: number) {
  if (!row.id) {
    return
  }

  const action = nextStatus === 1 ? '解冻' : '冻结'
  try {
    await ElMessageBox.confirm(`确认${action}用户 ${row.username || row.id}？`, `${action}用户`, {
      confirmButtonText: action,
      cancelButtonText: '取消',
      type: 'warning'
    })
    await updateMallUserStatus(row.id, nextStatus)
    ElMessage.success(`${action}成功`)
    await load()
  } catch (error) {
    if (error !== 'cancel') {
      throw error
    }
  }
}

async function batchFreeze() {
  if (!selectedIds.value.length) {
    ElMessage.warning('请选择要冻结的用户')
    return
  }

  try {
    await ElMessageBox.confirm(`确认冻结选中的 ${selectedIds.value.length} 个用户？`, '批量冻结', {
      confirmButtonText: '冻结',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await batchFreezeMallUsers(selectedIds.value)
    ElMessage.success('批量冻结成功')
    await load()
  } catch (error) {
    if (error !== 'cancel') {
      throw error
    }
  }
}

async function removeUser(row: MallUserRecord) {
  if (!row.id) {
    return
  }

  try {
    await ElMessageBox.confirm(`确认删除商城用户 ${row.username || row.id}？`, '删除商城用户', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await deleteMallUser(row.id)
    ElMessage.success('商城用户已删除')
    await load()
  } catch (error) {
    if (error !== 'cancel') {
      throw error
    }
  }
}

onMounted(() => {
  void reloadAll()
})
</script>

<template>
  <section class="page-stack">
    <div class="page-heading">
      <div>
        <p class="eyebrow">Users</p>
        <h2>商城用户</h2>
        <p class="heading-description">管理商城会员资料、邮箱验证、状态冻结、批量冻结和账号删除。</p>
      </div>
      <div class="heading-actions">
        <el-button :disabled="!selectedIds.length" type="danger" @click="batchFreeze">
          <Snowflake :size="16" />
          <span>批量冻结</span>
        </el-button>
        <el-button @click="reloadAll">
          <RefreshCcw :size="16" />
          <span>刷新</span>
        </el-button>
      </div>
    </div>

    <section class="content-panel">
      <div class="filter-grid">
        <el-input v-model="keyword" clearable placeholder="Username / Nickname / Phone / Email" @clear="search" @keyup.enter="search">
          <template #prefix>
            <Search :size="16" />
          </template>
        </el-input>
        <el-select v-model="status" clearable placeholder="Account status">
          <el-option v-for="item in statusOptions" :key="String(item.value)" :label="item.label" :value="item.value" />
        </el-select>
        <div class="filter-actions">
          <el-button type="primary" @click="search">查询</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </div>
      </div>

      <el-table
        v-loading="loading"
        :data="rows"
        border
        class="resource-table"
        empty-text="暂无商城用户"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="46" />
        <el-table-column prop="id" label="ID" width="78" />
        <el-table-column label="头像" width="88">
          <template #default="{ row }">
            <el-image v-if="row.avatar" class="table-image" :src="row.avatar" fit="cover" lazy />
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="用户" min-width="220">
          <template #default="{ row }">
            <div class="product-cell">
              <div>
                <strong>{{ row.username || '-' }}</strong>
                <p>{{ row.nickname || row.email || row.phone || '-' }}</p>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="phone" label="手机" min-width="130" />
        <el-table-column prop="email" label="邮箱" min-width="180" />
        <el-table-column label="状态" width="96">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)" effect="plain">
              {{ row.status === 1 ? '正常' : '冻结' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="注册时间" min-width="170">
          <template #default="{ row }">{{ formatDate(row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="280" fixed="right">
          <template #default="{ row }">
            <div class="row-actions">
              <el-button size="small" type="primary" @click="openEditDialog(row)">
                <Edit :size="14" />
                <span>编辑</span>
              </el-button>
              <el-button size="small" @click="changeStatus(row, row.status === 1 ? 0 : 1)">
                {{ row.status === 1 ? '冻结' : '解冻' }}
              </el-button>
              <el-button size="small" type="danger" @click="removeUser(row)">
                <Trash2 :size="14" />
                <span>删除</span>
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

    <el-dialog v-model="dialogVisible" title="Edit Mall User" width="min(900px, 94vw)">
      <el-form label-width="118px">
        <div class="dialog-grid">
          <el-form-item label="用户名" required>
            <el-input v-model="form.username" />
          </el-form-item>
          <el-form-item label="昵称">
            <el-input v-model="form.nickname" />
          </el-form-item>
          <el-form-item label="手机">
            <el-input v-model="form.phone" />
          </el-form-item>
          <el-form-item label="邮箱">
            <el-input v-model="form.email" />
          </el-form-item>
          <el-form-item label="性别">
            <el-select v-model="form.gender" class="full-control">
              <el-option v-for="item in genderOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="生日">
            <el-date-picker v-model="form.birthday" value-format="YYYY-MM-DD" class="full-control" />
          </el-form-item>
          <el-form-item label="状态">
            <el-select v-model="form.status" class="full-control">
              <el-option label="正常" :value="1" />
              <el-option label="冻结" :value="0" />
            </el-select>
          </el-form-item>
          <el-form-item label="邮箱验证">
            <el-switch v-model="form.emailVerified" :active-value="1" :inactive-value="0" />
          </el-form-item>
          <el-form-item label="来源">
            <el-input-number v-model="form.sourceType" :precision="0" class="full-control" />
          </el-form-item>
          <el-form-item label="城市">
            <el-input v-model="form.city" />
          </el-form-item>
          <el-form-item label="职业">
            <el-input v-model="form.job" />
          </el-form-item>
        </div>
        <el-form-item label="头像">
          <ImageUpload v-model="form.avatar" />
        </el-form-item>
        <el-form-item label="头像 URL">
          <el-input v-model="form.avatar" placeholder="Paste an avatar URL" />
        </el-form-item>
        <el-form-item label="个性签名">
          <el-input v-model="form.personalizedSignature" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="dialogSubmitting" @click="saveUser">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>
