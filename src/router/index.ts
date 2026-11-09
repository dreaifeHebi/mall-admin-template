import NProgress from 'nprogress'
import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import AdminLayout from '@/layout/AdminLayout.vue'
import AdminManagementPage from '@/pages/AdminManagementPage.vue'
import BannerPage from '@/pages/BannerPage.vue'
import BrandListPage from '@/pages/BrandListPage.vue'
import DashboardPage from '@/pages/DashboardPage.vue'
import EmailTemplatePage from '@/pages/EmailTemplatePage.vue'
import LoginPage from '@/pages/LoginPage.vue'
import MallUserPage from '@/pages/MallUserPage.vue'
import NotFoundPage from '@/pages/NotFoundPage.vue'
import OrderDetailPage from '@/pages/OrderDetailPage.vue'
import OrderListPage from '@/pages/OrderListPage.vue'
import ProductCategoryPage from '@/pages/ProductCategoryPage.vue'
import ProductEditPage from '@/pages/ProductEditPage.vue'
import ProductListPage from '@/pages/ProductListPage.vue'
import RefundDetailPage from '@/pages/RefundDetailPage.vue'
import RefundListPage from '@/pages/RefundListPage.vue'
import RoleManagementPage from '@/pages/RoleManagementPage.vue'
import SystemSettingsPage from '@/pages/SystemSettingsPage.vue'
import { setLocalizedDocumentTitle } from '@/i18n'
import { useAuthStore } from '@/stores/auth'
import type { ResourceMeta } from '@/types/api'

export interface NavItem {
  path: string
  label: string
  icon: string
}

export interface NavGroup {
  title: string
  items: NavItem[]
}

const resources: Record<string, ResourceMeta> = {
  products: {
    title: 'Products',
    description: 'Manage product data, prices, stock, publish status, recommendations, and deletion state.',
    endpoint: '/product/list',
    searchParam: 'keyword',
    columns: [
      { prop: 'id', label: 'ID', width: 90 },
      { prop: 'pic', label: 'Image', width: 86, type: 'image' },
      { prop: 'name', label: 'Product Name', minWidth: 220 },
      { prop: 'productSn', label: 'SKU', minWidth: 130 },
      { prop: 'price', label: 'Price', width: 120, type: 'money' },
      { prop: 'publishStatus', label: 'Published', width: 100, type: 'status' },
      { prop: 'recommandStatus', label: 'Featured', width: 100, type: 'status' }
    ]
  },
  brands: {
    title: 'Brands',
    description: 'Manage storefront brand cards and reuse the current backend request layer.',
    endpoint: '/brand/list',
    searchParam: 'keyword',
    columns: [
      { prop: 'id', label: 'ID', width: 90 },
      { prop: 'logo', label: 'Logo', width: 86, type: 'image' },
      { prop: 'name', label: 'Brand Name', minWidth: 180 },
      { prop: 'firstLetter', label: 'Initial', width: 100 },
      { prop: 'showStatus', label: 'Visible', width: 100, type: 'status' },
      { prop: 'factoryStatus', label: 'Maker', width: 110, type: 'status' }
    ]
  },
  categories: {
    title: 'Categories',
    description: 'Manage top-level storefront categories and extend nested category editing as needed.',
    endpoint: '/productCategory/list/0',
    searchParam: 'keyword',
    columns: [
      { prop: 'id', label: 'ID', width: 90 },
      { prop: 'icon', label: 'Icon', width: 86, type: 'image' },
      { prop: 'name', label: 'Category Name', minWidth: 180 },
      { prop: 'productCount', label: 'Products', width: 110 },
      { prop: 'navStatus', label: 'Navigation', width: 110, type: 'status' },
      { prop: 'showStatus', label: 'Visible', width: 100, type: 'status' }
    ]
  },
  orders: {
    title: 'Orders',
    description: 'Review order pages, order detail status, shipment data, and export-ready records.',
    endpoint: '/order/list',
    searchParam: 'orderSn',
    columns: [
      { prop: 'id', label: 'ID', width: 90 },
      { prop: 'orderSn', label: 'Order No.', minWidth: 180 },
      { prop: 'memberUsername', label: 'User', minWidth: 140 },
      { prop: 'totalAmount', label: 'Amount', width: 130, type: 'money' },
      { prop: 'status', label: 'Status', width: 110, type: 'tag' },
      { prop: 'createTime', label: 'Created At', minWidth: 170, type: 'datetime' }
    ]
  },
  members: {
    title: 'Members',
    description: 'Review storefront member records with demo access restrictions for public showcases.',
    endpoint: '/mallUser/list',
    searchParam: 'keyword',
    columns: [
      { prop: 'id', label: 'ID', width: 90 },
      { prop: 'avatar', label: 'Avatar', width: 86, type: 'image' },
      { prop: 'username', label: 'Username', minWidth: 160 },
      { prop: 'nickname', label: 'Nickname', minWidth: 160 },
      { prop: 'phone', label: 'Phone', minWidth: 140 },
      { prop: 'status', label: 'Status', width: 110, type: 'status' }
    ]
  },
  banners: {
    title: 'Banners',
    description: 'Manage storefront marketing banners and local image URLs.',
    endpoint: '/banner/list',
    searchParam: 'keyword',
    columns: [
      { prop: 'id', label: 'ID', width: 90 },
      { prop: 'pic', label: 'Image', width: 110, type: 'image' },
      { prop: 'name', label: 'Name', minWidth: 180 },
      { prop: 'url', label: 'Link', minWidth: 220 },
      { prop: 'sort', label: 'Sort', width: 100 },
      { prop: 'status', label: 'Status', width: 110, type: 'status' }
    ]
  },
  settings: {
    title: 'Settings',
    description: 'Manage template configuration entries for project-level customization.',
    endpoint: '/sysSetting/list',
    searchParam: 'keyword',
    columns: [
      { prop: 'id', label: 'ID', width: 90 },
      { prop: 'settingKey', label: 'Key', minWidth: 180 },
      { prop: 'settingValue', label: 'Value', minWidth: 220 },
      { prop: 'description', label: 'Description', minWidth: 220 },
      { prop: 'status', label: 'Status', width: 110, type: 'status' }
    ]
  }
}

export const navigationGroups: NavGroup[] = [
  {
    title: 'Overview',
    items: [
      { path: '/dashboard', label: 'Dashboard', icon: 'LayoutDashboard' }
    ]
  },
  {
    title: 'Catalog',
    items: [
      { path: '/catalog/products', label: 'Products', icon: 'Package' },
      { path: '/catalog/brands', label: 'Brands', icon: 'Badge' },
      { path: '/catalog/categories', label: 'Categories', icon: 'PanelsTopLeft' }
    ]
  },
  {
    title: 'Operations',
    items: [
      { path: '/orders', label: 'Orders', icon: 'ShoppingCart' },
      { path: '/refunds', label: 'Refund Review', icon: 'RotateCcw' },
      { path: '/users/members', label: 'Members', icon: 'Users' },
      { path: '/marketing/banners', label: 'Banners', icon: 'Megaphone' }
    ]
  },
  {
    title: 'System',
    items: [
      { path: '/system/admins', label: 'Admins', icon: 'Users' },
      { path: '/system/roles', label: 'Roles', icon: 'ShieldCheck' },
      { path: '/system/email-templates', label: 'Email Templates', icon: 'Mail' },
      { path: '/system/settings', label: 'Settings', icon: 'Settings' }
    ]
  }
]

const demoBlockedPaths = ['/orders', '/refunds', '/users/members', '/system/admins', '/system/roles']
const demoBlockedRouteNames = new Set(['product-new', 'product-edit'])

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: LoginPage,
    meta: { title: 'Sign In' }
  },
  {
    path: '/',
    component: AdminLayout,
    redirect: '/dashboard',
    meta: { requiresAuth: true },
    children: [
      {
        path: 'dashboard',
        name: 'dashboard',
        component: DashboardPage,
        meta: { title: 'Dashboard', requiresAuth: true }
      },
      {
        path: 'catalog/products',
        name: 'products',
        component: ProductListPage,
        meta: { title: resources.products.title, requiresAuth: true }
      },
      {
        path: 'catalog/products/new',
        name: 'product-new',
        component: ProductEditPage,
        meta: { title: 'New Product', requiresAuth: true }
      },
      {
        path: 'catalog/products/:id/edit',
        name: 'product-edit',
        component: ProductEditPage,
        meta: { title: 'Edit Product', requiresAuth: true }
      },
      {
        path: 'catalog/brands',
        name: 'brands',
        component: BrandListPage,
        meta: { title: 'Brands', requiresAuth: true }
      },
      {
        path: 'catalog/categories',
        name: 'categories',
        component: ProductCategoryPage,
        meta: { title: 'Categories', requiresAuth: true }
      },
      {
        path: 'orders',
        name: 'orders',
        component: OrderListPage,
        meta: { title: 'Orders', requiresAuth: true }
      },
      {
        path: 'orders/:id',
        name: 'order-detail',
        component: OrderDetailPage,
        meta: { title: 'Order Details', requiresAuth: true }
      },
      {
        path: 'refunds',
        name: 'refunds',
        component: RefundListPage,
        meta: { title: 'Refund Review', requiresAuth: true }
      },
      {
        path: 'refunds/:id',
        name: 'refund-detail',
        component: RefundDetailPage,
        meta: { title: 'Refund Details', requiresAuth: true }
      },
      {
        path: 'users/members',
        name: 'members',
        component: MallUserPage,
        meta: { title: 'Members', requiresAuth: true }
      },
      {
        path: 'marketing/banners',
        name: 'banners',
        component: BannerPage,
        meta: { title: 'Banners', requiresAuth: true }
      },
      {
        path: 'system/settings',
        name: 'settings',
        component: SystemSettingsPage,
        meta: { title: 'Settings', requiresAuth: true }
      },
      {
        path: 'system/admins',
        name: 'admins',
        component: AdminManagementPage,
        meta: { title: 'Admins', requiresAuth: true }
      },
      {
        path: 'system/roles',
        name: 'roles',
        component: RoleManagementPage,
        meta: { title: 'Roles', requiresAuth: true }
      },
      {
        path: 'system/email-templates',
        name: 'email-templates',
        component: EmailTemplatePage,
        meta: { title: 'Email Templates', requiresAuth: true }
      }
    ]
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: NotFoundPage,
    meta: { title: 'Page Not Found' }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 })
})

router.beforeEach(async to => {
  NProgress.start()
  setLocalizedDocumentTitle(to.meta.title || 'Admin', 'Mall Admin Template')

  const auth = useAuthStore()

  if (to.path === '/login' && auth.token) {
    return { path: '/dashboard' }
  }

  if (to.meta.requiresAuth && !auth.token) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }

  if (to.meta.requiresAuth && auth.token && !auth.profileLoaded) {
    try {
      await auth.loadProfile()
    } catch {
      auth.clearSession()
      return { path: '/login', query: { redirect: to.fullPath } }
    }
  }

  if (
    to.meta.requiresAuth &&
    auth.isDemoViewer &&
    (demoBlockedPaths.some(path => to.path.startsWith(path)) ||
      demoBlockedRouteNames.has(String(to.name || '')))
  ) {
    return { path: '/dashboard' }
  }

  return true
})

router.afterEach(() => {
  NProgress.done()
})

router.onError(() => {
  NProgress.done()
})

export default router
