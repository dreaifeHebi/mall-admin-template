import request from '@/services/request'
import type {
  CommonResult,
  MenuNode,
  PageResult,
  ResourceCategoryRecord,
  ResourceRecord,
  RoleQueryParams,
  RoleRecord
} from '@/types/api'

export function fetchRoleList(params: RoleQueryParams) {
  return request.get<CommonResult<PageResult<RoleRecord>>, CommonResult<PageResult<RoleRecord>>>(
    '/role/list',
    { params }
  )
}

export function createRole(data: RoleRecord) {
  return request.post<CommonResult<number>, CommonResult<number>>('/role/create', data)
}

export function updateRole(id: number, data: RoleRecord) {
  return request.post<CommonResult<number>, CommonResult<number>>(`/role/update/${id}`, data)
}

export function updateRoleStatus(id: number, status: number) {
  return request.post<CommonResult<number>, CommonResult<number>>(`/role/updateStatus/${id}`, null, {
    params: { status }
  })
}

export function deleteRoles(ids: number[]) {
  return request.post<CommonResult<number>, CommonResult<number>>('/role/delete', null, {
    params: { ids: ids.join(',') }
  })
}

export function fetchMenuTree() {
  return request.get<CommonResult<MenuNode[]>, CommonResult<MenuNode[]>>('/menu/treeList')
}

export function fetchRoleMenus(roleId: number) {
  return request.get<CommonResult<MenuNode[]>, CommonResult<MenuNode[]>>(`/role/listMenu/${roleId}`)
}

export function allocRoleMenus(roleId: number, menuIds: number[]) {
  return request.post<CommonResult<number>, CommonResult<number>>('/role/allocMenu', null, {
    params: {
      roleId,
      menuIds: menuIds.join(',')
    }
  })
}

export function fetchAllResources() {
  return request.get<CommonResult<ResourceRecord[]>, CommonResult<ResourceRecord[]>>('/resource/listAll')
}

export function fetchResourceCategories() {
  return request.get<
    CommonResult<ResourceCategoryRecord[]>,
    CommonResult<ResourceCategoryRecord[]>
  >('/resourceCategory/listAll')
}

export function fetchRoleResources(roleId: number) {
  return request.get<CommonResult<ResourceRecord[]>, CommonResult<ResourceRecord[]>>(
    `/role/listResource/${roleId}`
  )
}

export function allocRoleResources(roleId: number, resourceIds: number[]) {
  return request.post<CommonResult<number>, CommonResult<number>>('/role/allocResource', null, {
    params: {
      roleId,
      resourceIds: resourceIds.join(',')
    }
  })
}
