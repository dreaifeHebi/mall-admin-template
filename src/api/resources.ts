import request from '@/services/request'
import type { CommonResult, QueryParams } from '@/types/api'

export function fetchResourceList(endpoint: string, params: QueryParams) {
  return request.get<CommonResult<unknown>, CommonResult<unknown>>(endpoint, { params })
}
