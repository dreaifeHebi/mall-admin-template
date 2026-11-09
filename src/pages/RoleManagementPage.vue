<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue'
import { Plus, RefreshCcw, Search, ShieldCheck, Trash2 } from '@lucide/vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import {
  allocRoleMenus,
  allocRoleResources,
  createRole,
  deleteRoles,
  fetchAllResources,
  fetchMenuTree,
  fetchResourceCategories,
  fetchRoleList,
  fetchRoleMenus,
  fetchRoleResources,
  updateRole,
  updateRoleStatus
} from '@/api/roles'
import type {
  MenuNode,
  ResourceCategoryRecord,
  ResourceRecord,
  RoleQueryParams,
  RoleRecord
} from '@/types/api'

type ResourceWithChecked = ResourceRecord & { checked: boolean }
type ResourceCategoryWithChecked = ResourceCategoryRecord & { checked: boolean }

const loading = ref(false)
const rows = ref<RoleRecord[]>([])
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)
const keyword = ref('')

const roleDialog = ref({
  visible: false,
  submitting: false,
  isEdit: false,
  role: createEmptyRole()
})

const menuDialog = ref({
  visible: false,
  submitting: false,
  role: null as RoleRecord | null,
  tree: [] as MenuNode[]
})

const resourceDialog = ref({
  visible: false,
  submitting: false,
  role: null as RoleRecord | null,
  categories: [] as ResourceCategoryWithChecked[],
  resources: [] as ResourceWithChecked[]
})

const menuTreeRef = ref()

function createEmptyRole(): RoleRecord {
  return {
    name: '',
    description: '',
    adminCount: 0,
    status: 1,
    sort: 0
  }
}

function formatDate(value?: string) {
  if (!value) {
    return '-'
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('zh-CN', { hour12: false })
}

function buildQuery(): RoleQueryParams {
  return {
    pageNum: pageNum.value,
    pageSize: pageSize.value,
    keyword: keyword.value.trim() || undefined
  }
}

async function load() {
  loading.value = true

  try {
    const result = await fetchRoleList(buildQuery())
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
  pageNum.value = 1
  void load()
}

function openCreateRole() {
  roleDialog.value = {
    visible: true,
    submitting: false,
    isEdit: false,
    role: createEmptyRole()
  }
}

function openEditRole(row: RoleRecord) {
  roleDialog.value = {
    visible: true,
    submitting: false,
    isEdit: true,
    role: { ...createEmptyRole(), ...row }
  }
}

async function saveRole() {
  const role = roleDialog.value.role
  if (!role.name?.trim()) {
    ElMessage.warning('请填写角色名称')
    return
  }

  roleDialog.value.submitting = true

  try {
    if (roleDialog.value.isEdit && role.id) {
      await updateRole(role.id, role)
      ElMessage.success('角色已更新')
    } else {
      await createRole(role)
      ElMessage.success('角色已创建')
    }
    roleDialog.value.visible = false
    await load()
  } finally {
    roleDialog.value.submitting = false
  }
}

async function changeStatus(row: RoleRecord, nextStatus: number) {
  if (!row.id) {
    return
  }

  try {
    await ElMessageBox.confirm('确认修改该角色状态？', '角色状态', {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await updateRoleStatus(row.id, nextStatus)
    ElMessage.success('状态已更新')
    await load()
  } catch (error) {
    if (error !== 'cancel') {
      throw error
    }
    await load()
  }
}

async function deleteRole(row: RoleRecord) {
  if (!row.id) {
    return
  }

  try {
    await ElMessageBox.confirm(`确认删除角色 ${row.name || row.id}？`, '删除角色', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await deleteRoles([row.id])
    ElMessage.success('角色已删除')
    await load()
  } catch (error) {
    if (error !== 'cancel') {
      throw error
    }
  }
}

function collectMenuIds(nodes: MenuNode[] | undefined) {
  const ids: number[] = []
  for (const node of nodes || []) {
    if (typeof node.id === 'number') {
      ids.push(node.id)
    }
    ids.push(...collectMenuIds(node.children))
  }
  return ids
}

async function openMenuDialog(row: RoleRecord) {
  if (!row.id) {
    return
  }

  menuDialog.value = {
    visible: true,
    submitting: false,
    role: row,
    tree: []
  }

  const [treeResult, roleMenuResult] = await Promise.all([
    fetchMenuTree(),
    fetchRoleMenus(row.id)
  ])
  menuDialog.value.tree = treeResult.data || []
  const selectedLeafIds = (roleMenuResult.data || [])
    .filter(menu => menu.parentId !== 0 && typeof menu.id === 'number')
    .map(menu => menu.id as number)
  await nextTick()
  menuTreeRef.value?.setCheckedKeys(selectedLeafIds)
}

async function saveMenuAlloc() {
  const roleId = menuDialog.value.role?.id
  if (!roleId) {
    return
  }

  menuDialog.value.submitting = true

  try {
    const checkedKeys = menuTreeRef.value?.getCheckedKeys(false) || []
    const halfCheckedKeys = menuTreeRef.value?.getHalfCheckedKeys() || []
    const selectedIds = Array.from(new Set([...checkedKeys, ...halfCheckedKeys].map(Number)))
    await allocRoleMenus(roleId, selectedIds)
    ElMessage.success('菜单分配已保存')
    menuDialog.value.visible = false
  } finally {
    menuDialog.value.submitting = false
  }
}

function resourcesByCategory(categoryId?: number) {
  return resourceDialog.value.resources.filter(resource => resource.categoryId === categoryId)
}

function syncCategoryChecked(category: ResourceCategoryWithChecked) {
  const children = resourcesByCategory(category.id)
  category.checked = children.length > 0 && children.every(resource => resource.checked)
}

function categoryIndeterminate(category: ResourceCategoryWithChecked) {
  const children = resourcesByCategory(category.id)
  const checkedCount = children.filter(resource => resource.checked).length
  return checkedCount > 0 && checkedCount < children.length
}

function toggleCategory(category: ResourceCategoryWithChecked) {
  resourcesByCategory(category.id).forEach(resource => {
    resource.checked = category.checked
  })
}

function toggleResource(resource: ResourceWithChecked) {
  const category = resourceDialog.value.categories.find(item => item.id === resource.categoryId)
  if (category) {
    syncCategoryChecked(category)
  }
}

async function openResourceDialog(row: RoleRecord) {
  if (!row.id) {
    return
  }

  resourceDialog.value = {
    visible: true,
    submitting: false,
    role: row,
    categories: [],
    resources: []
  }

  const [categoryResult, resourceResult, roleResourceResult] = await Promise.all([
    fetchResourceCategories(),
    fetchAllResources(),
    fetchRoleResources(row.id)
  ])
  const selectedIds = new Set((roleResourceResult.data || []).map(item => item.id))
  resourceDialog.value.categories = (categoryResult.data || []).map(item => ({
    ...item,
    checked: false
  }))
  resourceDialog.value.resources = (resourceResult.data || []).map(item => ({
    ...item,
    checked: selectedIds.has(item.id)
  }))
  resourceDialog.value.categories.forEach(syncCategoryChecked)
}

async function saveResourceAlloc() {
  const roleId = resourceDialog.value.role?.id
  if (!roleId) {
    return
  }

  resourceDialog.value.submitting = true

  try {
    const selectedIds = resourceDialog.value.resources
      .filter(resource => resource.checked && typeof resource.id === 'number')
      .map(resource => resource.id as number)
    await allocRoleResources(roleId, selectedIds)
    ElMessage.success('资源分配已保存')
    resourceDialog.value.visible = false
  } finally {
    resourceDialog.value.submitting = false
  }
}

function clearMenuSelection() {
  menuTreeRef.value?.setCheckedKeys([])
}

function clearResourceSelection() {
  resourceDialog.value.resources.forEach(resource => {
    resource.checked = false
  })
  resourceDialog.value.categories.forEach(category => {
    category.checked = false
  })
}

onMounted(() => {
  void load()
})
</script>

<template>
  <section class="page-stack">
    <div class="page-heading">
      <div>
        <p class="eyebrow">Roles</p>
        <h2>角色权限</h2>
        <p class="heading-description">管理后台角色、启用状态，并分配菜单和接口资源权限。</p>
      </div>
      <div class="heading-actions">
        <el-button type="primary" @click="openCreateRole">
          <Plus :size="16" />
          <span>添加角色</span>
        </el-button>
        <el-button @click="load">
          <RefreshCcw :size="16" />
          <span>刷新</span>
        </el-button>
      </div>
    </div>

    <section class="content-panel">
      <div class="table-toolbar">
        <el-input
          v-model="keyword"
          clearable
          class="search-input"
          placeholder="Role name"
          @clear="search"
          @keyup.enter="search"
        >
          <template #prefix>
            <Search :size="16" />
          </template>
        </el-input>
        <div class="filter-actions">
          <el-button type="primary" @click="search">查询</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </div>
      </div>

      <el-table v-loading="loading" :data="rows" border class="resource-table" empty-text="暂无角色">
        <el-table-column prop="id" label="ID" width="82" />
        <el-table-column prop="name" label="角色名称" min-width="150" />
        <el-table-column prop="description" label="描述" min-width="220" />
        <el-table-column prop="adminCount" label="用户数" width="96" />
        <el-table-column label="创建时间" min-width="170">
          <template #default="{ row }">{{ formatDate(row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="启用" width="96">
          <template #default="{ row }">
            <el-switch
              :model-value="row.status"
              :active-value="1"
              :inactive-value="0"
              @change="value => changeStatus(row, Number(value))"
            />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="320" fixed="right">
          <template #default="{ row }">
            <div class="row-actions">
              <el-button size="small" @click="openMenuDialog(row)">
                <ShieldCheck :size="14" />
                <span>菜单</span>
              </el-button>
              <el-button size="small" @click="openResourceDialog(row)">资源</el-button>
              <el-button size="small" type="primary" @click="openEditRole(row)">编辑</el-button>
              <el-button size="small" type="danger" @click="deleteRole(row)">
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

    <el-dialog v-model="roleDialog.visible" :title="roleDialog.isEdit ? 'Edit Role' : 'Add Role'" width="520px">
      <el-form label-width="92px">
        <el-form-item label="角色名称" required>
          <el-input v-model="roleDialog.role.name" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="roleDialog.role.description" type="textarea" :rows="4" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="roleDialog.role.sort" :precision="0" class="full-control" />
        </el-form-item>
        <el-form-item label="启用">
          <el-switch v-model="roleDialog.role.status" :active-value="1" :inactive-value="0" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="roleDialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="roleDialog.submitting" @click="saveRole">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="menuDialog.visible"
      :title="`Assign Menus - ${menuDialog.role?.name || ''}`"
      width="560px"
    >
      <el-tree
        ref="menuTreeRef"
        :data="menuDialog.tree"
        show-checkbox
        default-expand-all
        node-key="id"
        :props="{ children: 'children', label: 'title' }"
      />
      <template #footer>
        <el-button @click="clearMenuSelection">清空</el-button>
        <el-button @click="menuDialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="menuDialog.submitting" @click="saveMenuAlloc">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="resourceDialog.visible"
      :title="`Assign Resources - ${resourceDialog.role?.name || ''}`"
      width="760px"
    >
      <div class="permission-category-list">
        <section
          v-for="category in resourceDialog.categories"
          :key="category.id"
          class="permission-category"
        >
          <div class="permission-category-head">
            <el-checkbox
              v-model="category.checked"
              :indeterminate="categoryIndeterminate(category)"
              @change="toggleCategory(category)"
            >
              {{ category.name || '未分类' }}
            </el-checkbox>
          </div>
          <div class="permission-resource-grid">
            <el-checkbox
              v-for="resource in resourcesByCategory(category.id)"
              :key="resource.id"
              v-model="resource.checked"
              @change="toggleResource(resource)"
            >
              {{ resource.name }}
            </el-checkbox>
          </div>
        </section>
      </div>
      <template #footer>
        <el-button @click="clearResourceSelection">清空</el-button>
        <el-button @click="resourceDialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="resourceDialog.submitting" @click="saveResourceAlloc">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>
