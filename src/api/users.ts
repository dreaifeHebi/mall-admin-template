import request from '@/services/request'
import type {
  AdminQueryParams,
  AdminUserRecord,
  CommonResult,
  MallUserQueryParams,
  MallUserRecord,
  PageResult,
  RoleRecord
} from '@/types/api'

export function fetchMallUserList(params: MallUserQueryParams) {
  return request.get<CommonResult<PageResult<MallUserRecord>>, CommonResult<PageResult<MallUserRecord>>>(
    '/mallUser/list',
    { params }
  )
}

export function fetchMallUser(id: number) {
  return request.get<CommonResult<MallUserRecord>, CommonResult<MallUserRecord>>(
    `/mallUser/${id}`
  )
}

export function updateMallUser(id: number, data: MallUserRecord) {
  return request.post<CommonResult<null>, CommonResult<null>>(`/mallUser/update/${id}`, data)
}

export function updateMallUserStatus(id: number, status: number) {
  return request.post<CommonResult<null>, CommonResult<null>>(
    `/mallUser/updateStatus/${id}`,
    null,
    { params: { status } }
  )
}

export function batchFreezeMallUsers(ids: number[]) {
  return request.post<CommonResult<null>, CommonResult<null>>('/mallUser/batchFreeze', { ids })
}

export function deleteMallUser(id: number) {
  return request.post<CommonResult<null>, CommonResult<null>>(`/mallUser/delete/${id}`)
}

export function fetchAdminList(params: AdminQueryParams) {
  return request.get<CommonResult<PageResult<AdminUserRecord>>, CommonResult<PageResult<AdminUserRecord>>>(
    '/admin/list',
    { params }
  )
}

export function createAdmin(data: AdminUserRecord) {
  return request.post<CommonResult<AdminUserRecord>, CommonResult<AdminUserRecord>>(
    '/admin/register',
    data
  )
}

export function updateAdmin(id: number, data: AdminUserRecord) {
  return request.post<CommonResult<number>, CommonResult<number>>(`/admin/update/${id}`, data)
}

export function updateAdminStatus(id: number, status: number) {
  return request.post<CommonResult<number>, CommonResult<number>>(
    `/admin/updateStatus/${id}`,
    null,
    { params: { status } }
  )
}

export function deleteAdmin(id: number) {
  return request.post<CommonResult<number>, CommonResult<number>>(`/admin/delete/${id}`)
}

export function fetchAdminRoles(adminId: number) {
  return request.get<CommonResult<RoleRecord[]>, CommonResult<RoleRecord[]>>(
    `/admin/role/${adminId}`
  )
}

export function updateAdminRoles(adminId: number, roleIds: number[]) {
  return request.post<CommonResult<number>, CommonResult<number>>('/admin/role/update', null, {
    params: {
      adminId,
      roleIds: roleIds.join(',')
    }
  })
}

export function fetchAllRoles() {
  return request.get<CommonResult<RoleRecord[]>, CommonResult<RoleRecord[]>>('/role/listAll')
}
