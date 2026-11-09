import request from '@/services/request'
import type {
  CommonResult,
  PageResult,
  SysSettingQueryParams,
  SysSettingRecord
} from '@/types/api'

export function fetchSysSettingList(params: SysSettingQueryParams) {
  return request.get<CommonResult<PageResult<SysSettingRecord>>, CommonResult<PageResult<SysSettingRecord>>>(
    '/sysSetting/list',
    { params }
  )
}

export function fetchSysSetting(id: number) {
  return request.get<CommonResult<SysSettingRecord>, CommonResult<SysSettingRecord>>(
    `/sysSetting/${id}`
  )
}

export function fetchSysSettingValue(settingKey: string) {
  return request.get<CommonResult<string>, CommonResult<string>>(
    `/sysSetting/getValue/${encodeURIComponent(settingKey)}`
  )
}

export function fetchAllSysSettings() {
  return request.get<CommonResult<Record<string, string>>, CommonResult<Record<string, string>>>(
    '/sysSetting/getAllSettings'
  )
}

export function createSysSetting(data: SysSettingRecord) {
  return request.post<CommonResult<number>, CommonResult<number>>('/sysSetting/create', data)
}

export function updateSysSetting(id: number, data: SysSettingRecord) {
  return request.put<CommonResult<number>, CommonResult<number>>(`/sysSetting/update/${id}`, data)
}

export function deleteSysSetting(id: number) {
  return request.delete<CommonResult<number>, CommonResult<number>>(`/sysSetting/delete/${id}`)
}

export function batchDeleteSysSettings(ids: number[]) {
  return request.post<CommonResult<number>, CommonResult<number>>('/sysSetting/delete/batch', ids)
}

export function updateSysSettingStatus(id: number, status: number) {
  return request.post<CommonResult<number>, CommonResult<number>>('/sysSetting/updateStatus', {
    id,
    status
  })
}

export function updateSysSettingsBatch(data: Record<string, string>) {
  return request.post<CommonResult<number>, CommonResult<number>>('/sysSetting/updateBatch', data)
}
