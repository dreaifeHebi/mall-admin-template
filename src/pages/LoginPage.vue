<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { FormInstance, FormRules } from 'element-plus'
import { Lock, Store, User } from '@lucide/vue'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const formRef = ref<FormInstance>()
const loading = ref(false)

const form = reactive({
  username: '',
  password: ''
})

const previewAccount = {
  username: 'demo_viewer',
  password: '123456'
}

const rules: FormRules = {
  username: [{ required: true, message: 'Please enter a username', trigger: 'blur' }],
  password: [{ required: true, message: 'Please enter a password', trigger: 'blur' }]
}

function fillPreviewAccount() {
  form.username = previewAccount.username
  form.password = previewAccount.password
}

async function submit() {
  await formRef.value?.validate()
  loading.value = true

  try {
    await auth.login(form)
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/dashboard'
    await router.push(redirect)
  } catch {
    // API errors are already displayed by the request interceptor.
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main class="login-page">
    <section class="login-panel">
      <div class="login-brand">
        <Store :size="30" />
        <div>
          <h1>Mall Admin</h1>
          <p>Template Console</p>
        </div>
      </div>

      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @keyup.enter="submit">
        <el-form-item label="Username" prop="username">
          <el-input v-model="form.username" size="large" autocomplete="username">
            <template #prefix>
              <User :size="18" />
            </template>
          </el-input>
        </el-form-item>
        <el-form-item label="Password" prop="password">
          <el-input
            v-model="form.password"
            size="large"
            type="password"
            autocomplete="current-password"
            show-password
          >
            <template #prefix>
              <Lock :size="18" />
            </template>
          </el-input>
        </el-form-item>
        <div class="preview-account">
          <div>
            <span>Read-only preview</span>
            <strong>{{ previewAccount.username }} / {{ previewAccount.password }}</strong>
          </div>
          <el-button size="small" @click="fillPreviewAccount">Fill</el-button>
        </div>
        <el-button type="primary" size="large" :loading="loading" class="login-submit" @click="submit">
          Sign In
        </el-button>
      </el-form>
    </section>
  </main>
</template>
