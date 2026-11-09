import request from '@/services/request'
import type {
  CommonResult,
  PageResult,
  RefundAuditParam,
  RefundQueryParams,
  RefundRequest
} from '@/types/api'

const adminHeaders = {
  'Admin-Id': '1',
  'Admin-Name': 'admin'
}

export function fetchRefundList(params: RefundQueryParams) {
  return request.get<CommonResult<PageResult<RefundRequest>>, CommonResult<PageResult<RefundRequest>>>(
    '/admin/refund/list',
    { params, headers: adminHeaders }
  )
}

export function fetchRefundDetail(refundRequestId: number) {
  return request.get<CommonResult<RefundRequest>, CommonResult<RefundRequest>>(
    `/admin/refund/${refundRequestId}`,
    { headers: adminHeaders }
  )
}

export function auditRefund(data: RefundAuditParam) {
  return request.post<CommonResult<RefundRequest>, CommonResult<RefundRequest>>(
    '/admin/refund/audit',
    data,
    { headers: adminHeaders }
  )
}

export function processRefund(refundRequestId: number) {
  return request.post<CommonResult<RefundRequest>, CommonResult<RefundRequest>>(
    `/admin/refund/process/${refundRequestId}`,
    null,
    { headers: adminHeaders }
  )
}

export function queryRefundStatus(refundRequestId: number) {
  return request.get<CommonResult<RefundRequest>, CommonResult<RefundRequest>>(
    `/admin/refund/status/${refundRequestId}`,
    { headers: adminHeaders }
  )
}

export async function fetchRefundByOrderId(orderId: number) {
  const result = await fetchRefundList({ pageNum: 1, pageSize: 1, orderId })
  return result.data?.list?.[0] || null
}
