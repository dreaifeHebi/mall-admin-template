import request from '@/services/request'
import type {
  CommonResult,
  PageResult,
  ProductBrandOption,
  ProductCategoryOption,
  ProductFormData,
  ProductQueryParams,
  ProductRecord,
  QueryParams
} from '@/types/api'

export function fetchProductList(params: ProductQueryParams) {
  return request.get<CommonResult<PageResult<ProductRecord>>, CommonResult<PageResult<ProductRecord>>>(
    '/product/list',
    { params }
  )
}

export function fetchProductUpdateInfo(id: number) {
  return request.get<CommonResult<ProductFormData>, CommonResult<ProductFormData>>(
    `/product/updateInfo/${id}`
  )
}

export function createProduct(data: ProductFormData) {
  return request.post<CommonResult<number>, CommonResult<number>>('/product/create', data)
}

export function updateProduct(id: number, data: ProductFormData) {
  return request.post<CommonResult<number>, CommonResult<number>>(`/product/update/${id}`, data)
}

export function updateProductPublishStatus(ids: number[], publishStatus: number) {
  return request.post<CommonResult<number>, CommonResult<number>>(
    '/product/update/publishStatus',
    null,
    { params: { ids: ids.join(','), publishStatus } }
  )
}

export function updateProductRecommendStatus(ids: number[], recommendStatus: number) {
  return request.post<CommonResult<number>, CommonResult<number>>(
    '/product/update/recommendStatus',
    null,
    { params: { ids: ids.join(','), recommendStatus } }
  )
}

export function updateProductNewStatus(ids: number[], newStatus: number) {
  return request.post<CommonResult<number>, CommonResult<number>>(
    '/product/update/newStatus',
    null,
    { params: { ids: ids.join(','), newStatus } }
  )
}

export function updateProductDeleteStatus(ids: number[], deleteStatus: number) {
  return request.post<CommonResult<number>, CommonResult<number>>(
    '/product/update/deleteStatus',
    null,
    { params: { ids: ids.join(','), deleteStatus } }
  )
}

export function exportProducts(params: QueryParams) {
  return request.post<Blob, Blob>('/product/export', null, {
    params,
    responseType: 'blob'
  })
}

export function fetchProductBrands() {
  return request.get<CommonResult<PageResult<ProductBrandOption>>, CommonResult<PageResult<ProductBrandOption>>>(
    '/brand/list',
    { params: { pageNum: 1, pageSize: 200 } }
  )
}

export function fetchProductCategoryTree() {
  return request.get<
    CommonResult<ProductCategoryOption[]>,
    CommonResult<ProductCategoryOption[]>
  >('/productCategory/list/withChildren')
}
