import request from '@/services/request'
import type {
  BannerQueryParams,
  BannerRecord,
  CommonResult,
  PageResult
} from '@/types/api'

export function fetchBannerList(params: BannerQueryParams) {
  return request.get<CommonResult<PageResult<BannerRecord>>, CommonResult<PageResult<BannerRecord>>>(
    '/banner/list',
    { params }
  )
}

export function fetchBanner(id: number) {
  return request.get<CommonResult<BannerRecord>, CommonResult<BannerRecord>>(`/banner/${id}`)
}

export function createBanner(data: BannerRecord) {
  return request.post<CommonResult<number>, CommonResult<number>>('/banner/create', data)
}

export function updateBanner(id: number, data: BannerRecord) {
  return request.post<CommonResult<number>, CommonResult<number>>(`/banner/update/${id}`, data)
}

export function deleteBanner(id: number) {
  return request.delete<CommonResult<number>, CommonResult<number>>(`/banner/delete/${id}`)
}

export function updateBannerStatus(id: number, status: number) {
  return request.post<CommonResult<number>, CommonResult<number>>(
    `/banner/updateStatus/${id}`,
    null,
    { params: { status } }
  )
}
