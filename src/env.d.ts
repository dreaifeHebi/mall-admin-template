/// <reference types="vite/client" />

import type { ResourceMeta } from './types/api'

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<object, object, unknown>
  export default component
}

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    requiresAuth?: boolean
    resource?: ResourceMeta
  }
}
