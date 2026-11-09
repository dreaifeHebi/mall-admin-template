import request from '@/services/request'
import type {
  CommonResult,
  DeliveryParam,
  MoneyInfoParam,
  OrderDetail,
  OrderNoteParam,
  OrderQueryParams,
  OrderRecord,
  PageResult,
  PaymentConfirmParam,
  QueryParams,
  ReceiverInfoParam
} from '@/types/api'

export function fetchOrderList(params: OrderQueryParams) {
  return request.get<CommonResult<PageResult<OrderRecord>>, CommonResult<PageResult<OrderRecord>>>(
    '/order/list',
    { params }
  )
}

export function fetchOrderDetail(id: number) {
  return request.get<CommonResult<OrderDetail>, CommonResult<OrderDetail>>(`/order/${id}`)
}

export function deliverOrder(orderId: number, data: DeliveryParam) {
  return request.post<CommonResult<number>, CommonResult<number>>(`/order/delivery/${orderId}`, data)
}

export function confirmOrderPayment(data: PaymentConfirmParam) {
  return request.post<CommonResult<number>, CommonResult<number>>('/order/confirm/pay', data)
}

export function updateOrderNote(data: OrderNoteParam) {
  return request.post<CommonResult<number>, CommonResult<number>>('/order/update/note', null, {
    params: data
  })
}

export function updateReceiverInfo(data: ReceiverInfoParam) {
  return request.post<CommonResult<number>, CommonResult<number>>('/order/update/receiverInfo', data)
}

export function updateMoneyInfo(data: MoneyInfoParam) {
  return request.post<CommonResult<number>, CommonResult<number>>('/order/update/moneyInfo', data)
}

export function closeOrders(ids: number[], note: string) {
  return request.post<CommonResult<number>, CommonResult<number>>('/order/update/close', null, {
    params: {
      ids: ids.join(','),
      note
    }
  })
}

export function deleteOrders(ids: number[]) {
  return request.post<CommonResult<number>, CommonResult<number>>('/order/delete', null, {
    params: {
      ids: ids.join(',')
    }
  })
}

export function exportOrders(params: QueryParams) {
  return request.post<Blob, Blob>('/order/export', null, {
    params,
    responseType: 'blob'
  })
}
