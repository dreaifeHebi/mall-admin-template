import request from '@/services/request'
import type { AdminProfile, CommonResult, LoginCredentials, LoginResponse } from '@/types/api'

export function loginApi(credentials: LoginCredentials) {
  return request.post<CommonResult<LoginResponse>, CommonResult<LoginResponse>>(
    '/admin/login',
    credentials
  )
}

export function getAdminInfoApi() {
  return request.get<CommonResult<AdminProfile>, CommonResult<AdminProfile>>('/admin/info')
}

export function logoutApi() {
  return request.post<CommonResult, CommonResult>('/admin/logout')
}
