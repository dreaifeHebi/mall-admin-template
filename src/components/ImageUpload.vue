<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage, type UploadFile, type UploadFiles, type UploadProps, type UploadUserFile } from 'element-plus'
import { Plus, UploadCloud } from '@lucide/vue'
import 'element-plus/es/components/message/style/css'
import { apiBaseURL } from '@/services/request'
import { useAuthStore } from '@/stores/auth'

type ModelValue = string | string[]

const props = withDefaults(
  defineProps<{
    modelValue: ModelValue
    multiple?: boolean
    maxCount?: number
    maxSizeMb?: number
    accept?: string
  }>(),
  {
    multiple: false,
    maxCount: 5,
    maxSizeMb: 1,
    accept: 'image/jpeg,image/png,image/webp'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: ModelValue]
}>()

const auth = useAuthStore()
const previewVisible = ref(false)
const previewUrl = ref('')

const uploadAction = computed(() => `${apiBaseURL.replace(/\/$/, '')}/minio/upload`)
const headers = computed<Record<string, string>>(() => {
  if (!auth.token) {
    return {} as Record<string, string>
  }

  return { Authorization: auth.token }
})
const tipText = computed(() => {
  const types = props.accept
    .split(',')
    .map(item => item.replace('image/', '').toUpperCase())
    .join('/')
  return `支持 ${types}，单张不超过 ${props.maxSizeMb}MB`
})

const fileList = computed<UploadUserFile[]>(() => {
  const urls = Array.isArray(props.modelValue)
    ? props.modelValue
    : props.modelValue
      ? [props.modelValue]
      : []

  return urls.map(url => ({
    name: url.split('/').pop() || url,
    url
  }))
})

function emitUrls(files: UploadFiles) {
  const urls = files.map(file => file.url).filter(Boolean) as string[]
  emit('update:modelValue', props.multiple ? urls : urls[0] || '')
}

function extractUploadedUrl(response: unknown) {
  if (!response || typeof response !== 'object') {
    return ''
  }

  const payload = response as Record<string, unknown>
  const data = payload.data

  if (data && typeof data === 'object' && 'url' in data) {
    return String((data as { url?: string }).url || '')
  }

  if ('url' in payload) {
    return String(payload.url || '')
  }

  return ''
}

const beforeUpload: UploadProps['beforeUpload'] = file => {
  const allowedTypes = props.accept.split(',').map(item => item.trim())
  const isAllowedType = allowedTypes.includes(file.type)
  const isAllowedSize = file.size / 1024 / 1024 <= props.maxSizeMb

  if (!isAllowedType) {
    ElMessage.error(`图片格式仅支持 ${props.accept}`)
    return false
  }

  if (!isAllowedSize) {
    ElMessage.error(`图片大小不能超过 ${props.maxSizeMb}MB`)
    return false
  }

  return true
}

const handleSuccess: UploadProps['onSuccess'] = (response, uploadFile, uploadFiles) => {
  const url = extractUploadedUrl(response)

  if (!url) {
    ElMessage.error('上传成功但未返回图片地址')
    return
  }

  uploadFile.url = url
  emitUrls(props.multiple ? uploadFiles : [uploadFile])
}

const handleRemove: UploadProps['onRemove'] = (_uploadFile, uploadFiles) => {
  emitUrls(uploadFiles)
}

const handlePreview: UploadProps['onPreview'] = (uploadFile: UploadFile) => {
  if (!uploadFile.url) {
    return
  }

  previewUrl.value = uploadFile.url
  previewVisible.value = true
}

const handleExceed: UploadProps['onExceed'] = () => {
  ElMessage.warning(`最多只能上传 ${props.multiple ? props.maxCount : 1} 张图片`)
}
</script>

<template>
  <div class="image-upload">
    <el-upload
      :action="uploadAction"
      :headers="headers"
      :accept="accept"
      :multiple="multiple"
      :limit="multiple ? maxCount : 1"
      :file-list="fileList"
      :list-type="multiple ? 'picture-card' : 'picture'"
      :before-upload="beforeUpload"
      :on-success="handleSuccess"
      :on-remove="handleRemove"
      :on-preview="handlePreview"
      :on-exceed="handleExceed"
    >
      <Plus v-if="multiple" :size="22" />
      <el-button v-else type="primary">
        <UploadCloud :size="16" />
        <span>上传图片</span>
      </el-button>
      <template #tip>
        <div class="image-upload-tip">{{ tipText }}</div>
      </template>
    </el-upload>

    <el-dialog v-model="previewVisible" width="min(720px, 92vw)">
      <img class="image-upload-preview" :src="previewUrl" alt="preview" />
    </el-dialog>
  </div>
</template>
