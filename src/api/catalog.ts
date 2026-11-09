import request from '@/services/request'
import type {
  BrandQueryParams,
  BrandRecord,
  CommonResult,
  PageResult,
  ProductAttrInfo,
  ProductAttributeCategoryItem,
  ProductCategoryFormData,
  ProductCategoryQueryParams,
  ProductCategoryRecord
} from '@/types/api'

export function fetchBrandList(params: BrandQueryParams) {
  return request.get<CommonResult<PageResult<BrandRecord>>, CommonResult<PageResult<BrandRecord>>>(
    '/brand/list',
    { params }
  )
}

export function fetchBrand(id: number) {
  return request.get<CommonResult<BrandRecord>, CommonResult<BrandRecord>>(`/brand/${id}`)
}

export function createBrand(data: BrandRecord) {
  return request.post<CommonResult<number>, CommonResult<number>>('/brand/create', data)
}

export function updateBrand(id: number, data: BrandRecord) {
  return request.post<CommonResult<number>, CommonResult<number>>(`/brand/update/${id}`, data)
}

export function deleteBrand(id: number) {
  return request.get<CommonResult<null>, CommonResult<null>>(`/brand/delete/${id}`)
}

export function batchDeleteBrands(ids: number[]) {
  return request.post<CommonResult<number>, CommonResult<number>>('/brand/delete/batch', null, {
    params: { ids: ids.join(',') }
  })
}

export function updateBrandShowStatus(ids: number[], showStatus: number) {
  return request.post<CommonResult<number>, CommonResult<number>>('/brand/update/showStatus', null, {
    params: { ids: ids.join(','), showStatus }
  })
}

export function updateBrandFactoryStatus(ids: number[], factoryStatus: number) {
  return request.post<CommonResult<number>, CommonResult<number>>(
    '/brand/update/factoryStatus',
    null,
    { params: { ids: ids.join(','), factoryStatus } }
  )
}

export function fetchProductCategoryList(parentId: number, params: ProductCategoryQueryParams) {
  return request.get<
    CommonResult<PageResult<ProductCategoryRecord>>,
    CommonResult<PageResult<ProductCategoryRecord>>
  >(`/productCategory/list/${parentId}`, { params })
}

export function fetchProductCategory(id: number) {
  return request.get<CommonResult<ProductCategoryRecord>, CommonResult<ProductCategoryRecord>>(
    `/productCategory/${id}`
  )
}

export function createProductCategory(data: ProductCategoryFormData) {
  return request.post<CommonResult<number>, CommonResult<number>>('/productCategory/create', data)
}

export function updateProductCategory(id: number, data: ProductCategoryFormData) {
  return request.post<CommonResult<number>, CommonResult<number>>(
    `/productCategory/update/${id}`,
    data
  )
}

export function deleteProductCategory(id: number) {
  return request.post<CommonResult<number>, CommonResult<number>>(`/productCategory/delete/${id}`)
}

export function updateProductCategoryShowStatus(ids: number[], showStatus: number) {
  return request.post<CommonResult<number>, CommonResult<number>>(
    '/productCategory/update/showStatus',
    null,
    { params: { ids: ids.join(','), showStatus } }
  )
}

export function updateProductCategoryNavStatus(ids: number[], navStatus: number) {
  return request.post<CommonResult<number>, CommonResult<number>>(
    '/productCategory/update/navStatus',
    null,
    { params: { ids: ids.join(','), navStatus } }
  )
}

export function fetchProductAttributeCategoriesWithAttr() {
  return request.get<
    CommonResult<ProductAttributeCategoryItem[]>,
    CommonResult<ProductAttributeCategoryItem[]>
  >('/productAttribute/category/list/withAttr')
}

export function fetchProductCategoryAttrInfo(productCategoryId: number) {
  return request.get<CommonResult<ProductAttrInfo[]>, CommonResult<ProductAttrInfo[]>>(
    `/productAttribute/attrInfo/${productCategoryId}`
  )
}
