<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Edit, Plus, RefreshCcw, Search, ShieldCheck, Trash2 } from '@lucide/vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import {
  createAdmin,
  deleteAdmin,
  fetchAdminList,
  fetchAdminRoles,
  fetchAllRoles,
  updateAdmin,
  updateAdminRoles,
  updateAdminStatus
} from '@/api/users'
import type { AdminQueryParams, AdminUserRecord, RoleRecord } from '@/types/api'

type AdminFormState = AdminUserRecord & {
  password: string
}

const loading = ref(false)
const rows = ref<AdminUserRecord[]>([])
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)
const keyword = ref('')
const allRoles = ref<RoleRecord[]>([])

const dialogVisible = ref(false)
const dialogSubmitting = ref(false)
const isEdit = ref(false)
const form = ref<AdminFormState>(createEmptyAdmin())

const roleDialogVisible = ref(false)
const roleDialogSubmitting = ref(false)
const roleAdmin = ref<AdminUserRecord | null>(null)
const roleIds = ref<number[]>([])

const roleOptions = computed<Array<RoleRecord & { id: number }>>(() =>
  allRoles.value.filter((role): role is RoleRecord & { id: number } => typeof role.id === 'number')
)

function createEmptyAdmin(): AdminFormState {
  return {
    username: '',
    password: '',
    nickName: '',
    email: '',
    note: '',
    status: 1
  }
}

function formatDate(value?: string) {
  if (!value) {
    return '-'
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('zh-CN', { hour12: false })
}

function buildQuery(): AdminQueryParams {
  return {
    pageNum: pageNum.value,
    pageSize: pageSize.value,
    keyword: keyword.value.trim() || undefined
  }
}

function normalizeAdmin(row: AdminUserRecord): AdminFormState {
  return {
    ...createEmptyAdmin(),
    ...row,
    password: '',
    username: row.username || '',
    nickName: row.nickName || '',
    email: row.email || '',
    note: row.note || '',
    status: Number(row.status ?? 1)
  }
}

function buildPayload() {
  const payload: AdminUserRecord = {
    username: form.value.username?.trim(),
    nickName: form.value.nickName?.trim() || undefined,
    email: form.value.email?.trim() || undefined,
    note: form.value.note?.trim() || undefined,
    status: form.value.status
  }

  const password = form.value.password.trim()
  if (password) {
    payload.password = password
  }

  return payload
}

async function load() {
  loading.value = true

  try {
    const result = await fetchAdminList(buildQuery())
    const page = result.data || {}
    rows.value = page.list || []
    total.value = Number(page.total || 0)
  } finally {
    loading.value = false
  }
}

async function loadRoles() {
  const result = await fetchAllRoles()
  allRoles.value = result.data || []
}

async function reloadAll() {
  await Promise.all([load(), loadRoles()])
}

function search() {
  pageNum.value = 1
  void load()
}

function resetSearch() {
  keyword.value = ''
  pageNum.value = 1
  void load()
}

function openCreateDialog() {
  isEdit.value = false
  form.value = createEmptyAdmin()
  dialogVisible.value = true
}

function openEditDialog(row: AdminUserRecord) {
  isEdit.value = true
  form.value = normalizeAdmin(row)
  dialogVisible.value = true
}

function validateForm() {
  if (!form.value.username?.trim()) {
    ElMessage.warning('请填写账号')
    return false
  }
  if (!isEdit.value && !form.value.password.trim()) {
    ElMessage.warning('请填写初始密码')
    return false
  }
  if (form.value.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.value.email.trim())) {
    ElMessage.warning('邮箱格式不正确')
    return false
  }
  return true
}

async function saveAdmin() {
  if (!validateForm()) {
    return
  }

  dialogSubmitting.value = true

  try {
    const payload = buildPayload()
    if (isEdit.value && form.value.id) {
      await updateAdmin(form.value.id, payload)
      if (form.value.status === 0 || form.value.status === 1) {
        await updateAdminStatus(form.value.id, form.value.status)
      }
      ElMessage.success('管理员已更新')
    } else {
      const result = await createAdmin(payload)
      const createdId = result.data?.id
      if (createdId && form.value.status === 0) {
        await updateAdminStatus(createdId, 0)
      }
      ElMessage.success('管理员已创建')
    }
    dialogVisible.value = false
    await load()
  } finally {
    dialogSubmitting.value = false
  }
}

async function changeStatus(row: AdminUserRecord, nextStatus: number) {
  if (!row.id) {
    return
  }

  try {
    await ElMessageBox.confirm('确认修改该管理员状态？', '管理员状态', {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await updateAdminStatus(row.id, nextStatus)
    ElMessage.success('状态已更新')
    await load()
  } catch (error) {
    if (error !== 'cancel') {
      throw error
    }
    await load()
  }
}

async function removeAdmin(row: AdminUserRecord) {
  if (!row.id) {
    return
  }

  try {
    await ElMessageBox.confirm(`确认删除管理员 ${row.username || row.id}？`, '删除管理员', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await deleteAdmin(row.id)
    ElMessage.success('管理员已删除')
    await load()
  } catch (error) {
    if (error !== 'cancel') {
      throw error
    }
  }
}

async function openRoleDialog(row: AdminUserRecord) {
  if (!row.id) {
    return
  }

  roleAdmin.value = row
  roleDialogVisible.value = true
  const [allRoleResult, adminRoleResult] = await Promise.all([
    fetchAllRoles(),
    fetchAdminRoles(row.id)
  ])
  allRoles.value = allRoleResult.data || []
  roleIds.value = (adminRoleResult.data || [])
    .map(role => role.id)
    .filter((id): id is number => typeof id === 'number')
}

async function saveRoleAlloc() {
  const adminId = roleAdmin.value?.id
  if (!adminId) {
    return
  }

  roleDialogSubmitting.value = true

  try {
    await updateAdminRoles(adminId, roleIds.value)
    ElMessage.success('角色分配已保存')
    roleDialogVisible.value = false
  } finally {
    roleDialogSubmitting.value = false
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
        <p class="eyebrow">System</p>
        <h2>管理员</h2>
        <p class="heading-description">管理后台账号、启停状态、基础资料和角色分配。</p>
      </div>
      <div class="heading-actions">
        <el-button type="primary" @click="openCreateDialog">
          <Plus :size="16" />
          <span>新增管理员</span>
        </el-button>
        <el-button @click="reloadAll">
          <RefreshCcw :size="16" />
          <span>刷新</span>
        </el-button>
      </div>
    </div>

    <section class="content-panel">
      <div class="filter-grid">
        <el-input v-model="keyword" clearable placeholder="Account / Name" @clear="search" @keyup.enter="search">
          <template #prefix>
            <Search :size="16" />
          </template>
        </el-input>
        <div class="filter-actions">
          <el-button type="primary" @click="search">查询</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </div>
      </div>

      <el-table v-loading="loading" :data="rows" border class="resource-table" empty-text="暂无管理员">
        <el-table-column prop="id" label="ID" width="88" />
        <el-table-column label="账号" min-width="170">
          <template #default="{ row }">
            <div class="product-cell">
              <div>
                <strong>{{ row.username || '-' }}</strong>
                <p>{{ row.nickName || row.email || '-' }}</p>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="nickName" label="姓名" min-width="140" />
        <el-table-column prop="email" label="邮箱" min-width="190" />
        <el-table-column label="创建时间" min-width="170">
          <template #default="{ row }">{{ formatDate(row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="最后登录" min-width="170">
          <template #default="{ row }">{{ formatDate(row.loginTime) }}</template>
        </el-table-column>
        <el-table-column label="启用" width="96">
          <template #default="{ row }">
            <el-switch
              :model-value="row.status"
              :active-value="1"
              :inactive-value="0"
              @change="changeStatus(row, Number($event))"
            />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="300" fixed="right">
          <template #default="{ row }">
            <div class="row-actions">
              <el-button size="small" @click="openRoleDialog(row)">
                <ShieldCheck :size="14" />
                <span>角色</span>
              </el-button>
              <el-button size="small" type="primary" @click="openEditDialog(row)">
                <Edit :size="14" />
                <span>编辑</span>
              </el-button>
              <el-button size="small" type="danger" @click="removeAdmin(row)">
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

    <el-dialog v-model="dialogVisible" :title="isEdit ? 'Edit Admin' : 'New Admin'" width="min(760px, 94vw)">
      <el-form label-width="104px">
        <div class="dialog-grid">
          <el-form-item label="账号" required>
            <el-input v-model="form.username" :disabled="isEdit" />
          </el-form-item>
          <el-form-item :label="isEdit ? '新密码' : '初始密码'" :required="!isEdit">
            <el-input v-model="form.password" type="password" show-password placeholder="Leave blank to keep current password" />
          </el-form-item>
          <el-form-item label="姓名">
            <el-input v-model="form.nickName" />
          </el-form-item>
          <el-form-item label="邮箱">
            <el-input v-model="form.email" />
          </el-form-item>
          <el-form-item label="启用">
            <el-switch v-model="form.status" :active-value="1" :inactive-value="0" />
          </el-form-item>
        </div>
        <el-form-item label="备注">
          <el-input v-model="form.note" type="textarea" :rows="4" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="dialogSubmitting" @click="saveAdmin">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="roleDialogVisible" title="Assign Roles" width="min(560px, 94vw)">
      <el-form label-width="84px">
        <el-form-item label="管理员">
          <el-input :model-value="roleAdmin?.username || '-'" disabled />
        </el-form-item>
        <el-form-item label="角色">
          <el-select v-model="roleIds" multiple clearable class="full-control" placeholder="Select roles">
            <el-option
              v-for="role in roleOptions"
              :key="role.id"
              :label="role.name || String(role.id)"
              :value="role.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="roleDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="roleDialogSubmitting" @click="saveRoleAlloc">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>
