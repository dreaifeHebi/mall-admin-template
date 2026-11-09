import axios, {
  type AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig
} from 'axios'
import { ElMessage } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import { useAuthStore } from '@/stores/auth'
import type { CommonResult } from '@/types/api'
import { translateApiMessage } from '@/i18n'

export const apiBaseURL = import.meta.env.VITE_BASE_API || '/api'

const service = axios.create({
  baseURL: apiBaseURL,
  timeout: 15000
})

function createApiError(payload: CommonResult, fallback = 'Request failed') {
  const message = translateApiMessage(String(payload.message || fallback), fallback)
  return Object.assign(new Error(message), payload, { message })
}

service.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const auth = useAuthStore()

  if (auth.token) {
    config.headers.Authorization = auth.token
  }

  const method = String(config.method || 'get').toLowerCase()
  if (auth.isReadOnly && method !== 'get') {
    return Promise.reject(new Error('Demo viewer is read-only.'))
  }

  return config
})

service.interceptors.response.use(
  (response: AxiosResponse<CommonResult | Blob | unknown>): AxiosResponse<unknown> => {
    if (response.config.responseType === 'blob') {
      return response.data as unknown as AxiosResponse<unknown>
    }

    const payload = response.data as CommonResult
    const hasBusinessCode =
      payload &&
      typeof payload === 'object' &&
      Object.prototype.hasOwnProperty.call(payload, 'code')

    if (hasBusinessCode && Number(payload.code) !== 200) {
      const apiError = createApiError(payload)
      const message = apiError.message
      ElMessage.error(message)
      throw apiError
    }

    return payload as unknown as AxiosResponse<unknown>
  },
  (error: AxiosError<CommonResult>) => {
    const status = error.response?.status
    const message = translateApiMessage(String(error.response?.data?.message || error.message || 'Network error'))

    if (status === 401) {
      const auth = useAuthStore()
      auth.clearSession()
      ElMessage.error('Login expired')
      window.location.href = '/login'
      return Promise.reject(error)
    }

    ElMessage.error(message)
    return Promise.reject(error)
  }
)

export default service
