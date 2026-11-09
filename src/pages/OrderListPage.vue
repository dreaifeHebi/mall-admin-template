<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Download, RefreshCcw, Search, Truck } from '@lucide/vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import { confirmOrderPayment, deliverOrder, exportOrders, fetchOrderList } from '@/api/orders'
import { fetchRefundByOrderId } from '@/api/refunds'
import type { DeliveryParam, OrderQueryParams, OrderRecord, QueryParams } from '@/types/api'

const router = useRouter()

const loading = ref(false)
const exporting = ref(false)
const rows = ref<OrderRecord[]>([])
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)
const keyword = ref('')
const receiverKeyword = ref('')
const status = ref<number | ''>('')
const dateRange = ref<string[]>([])

const deliveryDialog = ref({
  visible: false,
  submitting: false,
  orderId: 0,
  orderSn: '',
  deliveryCompany: '',
  deliverySn: ''
})

const statusOptions: Array<{ label: string; value: number | '' }> = [
  { label: 'All', value: '' },
  { label: 'Pending Payment', value: 0 },
  { label: 'Awaiting Shipment', value: 1 },
  { label: 'Shipped', value: 2 },
  { label: 'Completed', value: 3 },
  { label: 'Closed', value: 4 }
]

const deliveryCompanies = ['EMS', 'FedEx', 'UPS', 'DHL', 'USPS', 'TNT', 'Aramex']

function orderStatusLabel(value?: number) {
  const map: Record<number, string> = {
    0: 'Pending Payment',
    1: 'Awaiting Shipment',
    2: 'Shipped',
    3: 'Completed',
    4: 'Closed',
    5: 'Invalid'
  }
  return value === undefined ? '-' : map[value] || 'Unknown'
}

function orderStatusType(value?: number) {
  const map: Record<number, 'primary' | 'success' | 'warning' | 'danger' | 'info'> = {
    0: 'warning',
    1: 'primary',
    2: 'success',
    3: 'success',
    4: 'info',
    5: 'danger'
  }
  return value === undefined ? 'info' : map[value] || 'info'
}

function refundStatusLabel(value?: string) {
  const map: Record<string, string> = {
    PENDING_AUDIT: 'Pending Review',
    APPROVED: 'Approved',
    REJECTED: 'Rejected',
    PROCESSING: 'Processing',
    SUCCESS: 'Refunded',
    FAILED: 'Refund Failed',
    CANCELLED: 'Cancelled',
    PARTIAL_SUCCESS: 'Partially Refunded'
  }
  return value ? map[value] || value : ''
}

function refundStatusType(value?: string) {
  const map: Record<string, 'primary' | 'success' | 'warning' | 'danger' | 'info'> = {
    PENDING_AUDIT: 'warning',
    APPROVED: 'primary',
    REJECTED: 'danger',
    PROCESSING: 'primary',
    SUCCESS: 'success',
    FAILED: 'danger',
    CANCELLED: 'info',
    PARTIAL_SUCCESS: 'success'
  }
  return value ? map[value] || 'info' : 'info'
}

function formatMoney(value?: number | string) {
  if (value === null || value === undefined || value === '') {
    return '-'
  }
  const numberValue = Number(value)
  return Number.isFinite(numberValue) ? `¥${numberValue.toFixed(2)}` : String(value)
}

function formatDate(value?: string) {
  if (!value) {
    return '-'
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return date.toLocaleString('zh-CN', { hour12: false })
}

function buildQuery(): OrderQueryParams {
  const query: OrderQueryParams = {
    pageNum: pageNum.value,
    pageSize: pageSize.value,
    orderBy: 'create_time',
    orderDirection: 'desc'
  }

  if (keyword.value.trim()) {
    query.keyword = keyword.value.trim()
  }
  if (receiverKeyword.value.trim()) {
    query.receiverKeyword = receiverKeyword.value.trim()
  }
  if (typeof status.value === 'number') {
    query.status = status.value
  }
  if (dateRange.value.length === 2) {
    query.startDate = dateRange.value[0]
    query.endDate = dateRange.value[1]
  }

  return query
}

async function attachRefundFlags(list: OrderRecord[]) {
  rows.value = await Promise.all(
    list.map(async order => {
      if (!order.id) {
        return order
      }

      try {
        const refund = await fetchRefundByOrderId(order.id)
        return {
          ...order,
          refundId: refund?.id,
          refundStatus: refund?.status
        }
      } catch {
        return order
      }
    })
  )
}

async function load() {
  loading.value = true

  try {
    const result = await fetchOrderList(buildQuery())
    const page = result.data || {}
    total.value = Number(page.total || 0)
    await attachRefundFlags(page.list || [])
  } finally {
    loading.value = false
  }
}

function search() {
  pageNum.value = 1
  void load()
}

function resetSearch() {
  keyword.value = ''
  receiverKeyword.value = ''
  status.value = ''
  dateRange.value = []
  pageNum.value = 1
  void load()
}

function viewOrder(row: OrderRecord) {
  if (row.id) {
    void router.push(`/orders/${row.id}`)
  }
}

function viewRefund(row: OrderRecord) {
  if (row.refundId) {
    void router.push(`/refunds/${row.refundId}`)
  } else if (row.id) {
    void router.push({ path: '/refunds', query: { orderId: String(row.id) } })
  }
}

function openDelivery(row: OrderRecord) {
  deliveryDialog.value = {
    visible: true,
    submitting: false,
    orderId: row.id || 0,
    orderSn: row.orderSn || '',
    deliveryCompany: '',
    deliverySn: ''
  }
}

async function submitDelivery() {
  const data: DeliveryParam = {
    deliveryCompany: deliveryDialog.value.deliveryCompany,
    deliverySn: deliveryDialog.value.deliverySn.trim()
  }

  if (!deliveryDialog.value.orderId || !data.deliveryCompany || !data.deliverySn) {
    ElMessage.warning('Enter carrier and tracking number')
    return
  }

  deliveryDialog.value.submitting = true

  try {
    await deliverOrder(deliveryDialog.value.orderId, data)
    ElMessage.success('Order shipped')
    deliveryDialog.value.visible = false
    await load()
  } finally {
    deliveryDialog.value.submitting = false
  }
}

async function confirmPayment(row: OrderRecord) {
  if (!row.id) {
    return
  }

  try {
    await ElMessageBox.confirm(`Mark order ${row.orderSn || row.id} as paid?`, 'Confirm Payment', {
      confirmButtonText: 'Confirm',
      cancelButtonText: 'Cancel',
      type: 'warning'
    })
    await confirmOrderPayment({
      orderId: row.id,
      payType: 3,
      note: 'Admin confirmed payment'
    })
    ElMessage.success('Payment confirmed')
    await load()
  } catch (error) {
    if (error !== 'cancel') {
      throw error
    }
  }
}

function downloadBlob(blob: Blob, filename: string) {
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  window.URL.revokeObjectURL(url)
}

async function exportCurrentQuery() {
  exporting.value = true

  try {
    const params: QueryParams = { ...buildQuery() }
    delete params.pageNum
    delete params.pageSize
    const blob = await exportOrders(params)
    downloadBlob(blob, `orders-${new Date().toISOString().slice(0, 10)}.csv`)
  } finally {
    exporting.value = false
  }
}

onMounted(() => {
  void load()
})
</script>

<template>
  <section class="page-stack">
    <div class="page-heading">
      <div>
        <p class="eyebrow">Orders</p>
        <h2>Orders</h2>
        <p class="heading-description">Search orders, confirm payment, ship orders, and review linked refund requests.</p>
      </div>
      <div class="heading-actions">
        <el-button :loading="exporting" @click="exportCurrentQuery">
          <Download :size="16" />
          <span>Export Current Filter</span>
        </el-button>
        <el-button @click="load">
          <RefreshCcw :size="16" />
          <span>Refresh</span>
        </el-button>
      </div>
    </div>

    <section class="content-panel">
      <div class="status-tabs">
        <el-radio-group v-model="status" @change="search">
          <el-radio-button v-for="item in statusOptions" :key="String(item.value)" :value="item.value">
            {{ item.label }}
          </el-radio-button>
        </el-radio-group>
      </div>

      <div class="filter-grid">
        <el-input
          v-model="keyword"
          clearable
          placeholder="Order number keyword"
          @clear="search"
          @keyup.enter="search"
        >
          <template #prefix>
            <Search :size="16" />
          </template>
        </el-input>
        <el-input
          v-model="receiverKeyword"
          clearable
          placeholder="Recipient / Phone"
          @clear="search"
          @keyup.enter="search"
        />
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          value-format="YYYY-MM-DD"
          start-placeholder="Start date"
          end-placeholder="End date"
          range-separator="to"
        />
        <div class="filter-actions">
          <el-button type="primary" @click="search">Search</el-button>
          <el-button @click="resetSearch">Reset</el-button>
        </div>
      </div>

      <el-table v-loading="loading" :data="rows" border class="resource-table" empty-text="No orders">
        <el-table-column prop="id" label="ID" width="86" />
        <el-table-column prop="orderSn" label="Order No." min-width="180" />
        <el-table-column prop="memberUsername" label="User" min-width="130" />
        <el-table-column label="Amount" width="128">
          <template #default="{ row }">{{ formatMoney(row.payAmount || row.totalAmount) }}</template>
        </el-table-column>
        <el-table-column label="Status" width="168">
          <template #default="{ row }">
            <div class="stacked-tags">
              <el-tag :type="orderStatusType(row.status)" effect="plain">
                {{ orderStatusLabel(row.status) }}
              </el-tag>
              <el-tag v-if="row.refundStatus" :type="refundStatusType(row.refundStatus)" effect="plain">
                {{ refundStatusLabel(row.refundStatus) }}
              </el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="Order Time" min-width="190">
          <template #default="{ row }">{{ formatDate(row.createTime) }}</template>
        </el-table-column>
        <el-table-column label="Actions" width="268" fixed="right">
          <template #default="{ row }">
            <div class="row-actions">
              <el-button size="small" @click="viewOrder(row)">Details</el-button>
              <el-button v-if="row.status === 0" size="small" type="warning" @click="confirmPayment(row)">
                Confirm Payment
              </el-button>
              <el-button v-if="row.status === 1" size="small" type="primary" @click="openDelivery(row)">
                <Truck :size="14" />
                <span>Ship</span>
              </el-button>
              <el-button v-if="row.refundStatus" size="small" type="success" @click="viewRefund(row)">
                Refund
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <div class="table-pagination">
        <el-pagination
          v-model:current-page="pageNum"
          v-model:page-size="pageSize"
          background
          layout="total, sizes, prev, pager, next"
          :total="total"
          :page-sizes="[10, 20, 50]"
          @size-change="load"
          @current-change="load"
        />
      </div>
    </section>

    <el-dialog v-model="deliveryDialog.visible" title="Ship Order" width="460px">
      <el-form label-width="92px">
        <el-form-item label="Order No.">
          <span>{{ deliveryDialog.orderSn }}</span>
        </el-form-item>
        <el-form-item label="Carrier" required>
          <el-select v-model="deliveryDialog.deliveryCompany" placeholder="Select carrier" class="full-control">
            <el-option v-for="company in deliveryCompanies" :key="company" :label="company" :value="company" />
          </el-select>
        </el-form-item>
        <el-form-item label="Tracking No." required>
          <el-input v-model="deliveryDialog.deliverySn" placeholder="Enter tracking number" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="deliveryDialog.visible = false">Cancel</el-button>
        <el-button type="primary" :loading="deliveryDialog.submitting" @click="submitDelivery">
          Confirm Shipment
        </el-button>
      </template>
    </el-dialog>
  </section>
</template>
