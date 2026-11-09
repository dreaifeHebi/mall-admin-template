import request from '@/services/request'
import type {
  CommonResult,
  EmailTemplateQueryParams,
  EmailTemplateRecord,
  PageResult
} from '@/types/api'

export function fetchEmailTemplateList(params: EmailTemplateQueryParams) {
  return request.get<
    CommonResult<PageResult<EmailTemplateRecord>>,
    CommonResult<PageResult<EmailTemplateRecord>>
  >('/smsEmailTemplate/list', { params })
}

export function fetchEmailTemplate(id: number) {
  return request.get<CommonResult<EmailTemplateRecord>, CommonResult<EmailTemplateRecord>>(
    `/smsEmailTemplate/${id}`
  )
}

export function createEmailTemplate(data: EmailTemplateRecord) {
  return request.post<CommonResult<number>, CommonResult<number>>('/smsEmailTemplate/create', data)
}

export function updateEmailTemplate(id: number, data: EmailTemplateRecord) {
  return request.post<CommonResult<number>, CommonResult<number>>(
    `/smsEmailTemplate/update/${id}`,
    data
  )
}

export function deleteEmailTemplate(id: number) {
  return request.post<CommonResult<number>, CommonResult<number>>(`/smsEmailTemplate/delete/${id}`)
}

export function batchDeleteEmailTemplates(ids: number[]) {
  return request.post<CommonResult<number>, CommonResult<number>>('/smsEmailTemplate/delete/batch', ids)
}

export function updateEmailTemplateStatus(id: number, status: number) {
  return request.post<CommonResult<number>, CommonResult<number>>('/smsEmailTemplate/updateStatus', {
    id,
    status
  })
}
