<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, MapPin, RefreshCcw, Trash2, Truck, Wallet, XCircle } from '@lucide/vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import {
  closeOrders,
  confirmOrderPayment,
  deleteOrders,
  deliverOrder,
  fetchOrderDetail,
  updateMoneyInfo,
  updateOrderNote,
  updateReceiverInfo
} from '@/api/orders'
import { fetchRefundByOrderId } from '@/api/refunds'
import type {
  DeliveryParam,
  MoneyInfoParam,
  OrderDetail,
  OrderItem,
  ReceiverInfoParam,
  RefundRequest
} from '@/types/api'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const order = ref<OrderDetail | null>(null)
const refund = ref<RefundRequest | null>(null)

const deliveryDialog = ref({
  visible: false,
  submitting: false,
  deliveryCompany: '',
  deliverySn: ''
})

const noteDialog = ref({
  visible: false,
  submitting: false,
  note: ''
})

const receiverDialog = ref({
  visible: false,
  submitting: false,
  receiverName: '',
  receiverPhone: '',
  receiverPostCode: '',
  receiverProvince: '',
  receiverCity: '',
  receiverRegion: '',
  receiverDetailAddress: ''
})

const moneyDialog = ref({
  visible: false,
  submitting: false,
  freightAmount: 0,
  discountAmount: 0
})

const closeDialog = ref({
  visible: false,
  submitting: false,
  note: ''
})

const deliveryCompanies = ['EMS', 'FedEx', 'UPS', 'DHL', 'USPS', 'TNT', 'Aramex']
const orderId = computed(() => Number(route.params.id))

const orderItems = computed(() => order.value?.orderItemList || [])
const histories = computed(() => order.value?.historyList || [])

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

function payTypeLabel(value?: number) {
  const map: Record<number, string> = {
    0: 'Unpaid',
    1: 'Alipay',
    2: 'WeChat Pay',
    3: 'Stripe Checkout',
    99: 'Test Payment'
  }
  return value === undefined ? '-' : map[value] || 'Other'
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
  return value ? map[value] || value : '-'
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

function toFiniteMoney(value: number | string | undefined) {
  const numberValue = Number(value ?? 0)
  return Number.isFinite(numberValue) ? numberValue : Number.NaN
}

function itemSubtotal(item: OrderItem) {
  const price = Number(item.productPrice || 0)
  const quantity = Number(item.productQuantity || 0)
  return formatMoney(price * quantity)
}

function fullAddress(data: OrderDetail) {
  return [
    data.receiverProvince,
    data.receiverCity,
    data.receiverRegion,
    data.receiverDetailAddress
  ]
    .filter(Boolean)
    .join(' ')
}

function operatorLabel(value?: string) {
  const map: Record<string, string> = {
    '\u540e\u53f0\u7ba1\u7406\u5458': 'Admin'
  }
  return value ? map[value] || value : '-'
}

function operationNote(value?: string) {
  return String(value || '-')
    .replace('\u540e\u53f0\u7ba1\u7406\u5458', 'Admin')
    .replace('\u8ba2\u5355\u53d1\u8d27', 'Order shipped')
    .replace('Order \u53d1\u8d27', 'Order shipped')
    .replace('\u53d1\u8d27', 'shipped')
}

async function load() {
  if (!Number.isFinite(orderId.value)) {
    return
  }

  loading.value = true

  try {
    const result = await fetchOrderDetail(orderId.value)
    order.value = result.data || null
    refund.value = await fetchRefundByOrderId(orderId.value)
  } finally {
    loading.value = false
  }
}

function goBack() {
  void router.push('/orders')
}

function openReceiver() {
  receiverDialog.value = {
    visible: true,
    submitting: false,
    receiverName: order.value?.receiverName || '',
    receiverPhone: order.value?.receiverPhone || '',
    receiverPostCode: order.value?.receiverPostCode || '',
    receiverProvince: order.value?.receiverProvince || '',
    receiverCity: order.value?.receiverCity || '',
    receiverRegion: order.value?.receiverRegion || '',
    receiverDetailAddress: order.value?.receiverDetailAddress || ''
  }
}

async function submitReceiver() {
  if (!order.value?.id || order.value.status === undefined) {
    return
  }

  const data: ReceiverInfoParam = {
    orderId: order.value.id,
    receiverName: receiverDialog.value.receiverName.trim(),
    receiverPhone: receiverDialog.value.receiverPhone.trim(),
    receiverPostCode: receiverDialog.value.receiverPostCode.trim(),
    receiverProvince: receiverDialog.value.receiverProvince.trim(),
    receiverCity: receiverDialog.value.receiverCity.trim(),
    receiverRegion: receiverDialog.value.receiverRegion.trim(),
    receiverDetailAddress: receiverDialog.value.receiverDetailAddress.trim(),
    status: order.value.status
  }

  if (!data.receiverName || !data.receiverPhone || !data.receiverDetailAddress) {
    ElMessage.warning('Enter recipient, phone, and street address')
    return
  }

  receiverDialog.value.submitting = true

  try {
    await updateReceiverInfo(data)
    ElMessage.success('Shipping information updated')
    receiverDialog.value.visible = false
    await load()
  } finally {
    receiverDialog.value.submitting = false
  }
}

function openMoney() {
  moneyDialog.value = {
    visible: true,
    submitting: false,
    freightAmount: toFiniteMoney(order.value?.freightAmount),
    discountAmount: toFiniteMoney(order.value?.discountAmount)
  }
}

async function submitMoney() {
  if (!order.value?.id || order.value.status === undefined) {
    return
  }

  const freightAmount = toFiniteMoney(moneyDialog.value.freightAmount)
  const discountAmount = toFiniteMoney(moneyDialog.value.discountAmount)

  if (!Number.isFinite(freightAmount) || !Number.isFinite(discountAmount)) {
    ElMessage.warning('Amounts must be valid numbers')
    return
  }
  if (freightAmount < 0 || discountAmount < 0) {
    ElMessage.warning('Amounts cannot be negative')
    return
  }

  const data: MoneyInfoParam = {
    orderId: order.value.id,
    freightAmount,
    discountAmount,
    status: order.value.status
  }

  moneyDialog.value.submitting = true

  try {
    await updateMoneyInfo(data)
    ElMessage.success('Amount information updated')
    moneyDialog.value.visible = false
    await load()
  } finally {
    moneyDialog.value.submitting = false
  }
}

function openClose() {
  closeDialog.value = {
    visible: true,
    submitting: false,
    note: ''
  }
}

async function submitClose() {
  if (!order.value?.id) {
    return
  }

  const note = closeDialog.value.note.trim()
  if (!note) {
    ElMessage.warning('Enter a close reason')
    return
  }

  closeDialog.value.submitting = true

  try {
    await closeOrders([order.value.id], note)
    ElMessage.success('Order closed')
    closeDialog.value.visible = false
    await load()
  } finally {
    closeDialog.value.submitting = false
  }
}

function openDelivery() {
  deliveryDialog.value = {
    visible: true,
    submitting: false,
    deliveryCompany: order.value?.deliveryCompany || '',
    deliverySn: order.value?.deliverySn || ''
  }
}

async function submitDelivery() {
  const data: DeliveryParam = {
    deliveryCompany: deliveryDialog.value.deliveryCompany,
    deliverySn: deliveryDialog.value.deliverySn.trim()
  }

  if (!order.value?.id || !data.deliveryCompany || !data.deliverySn) {
    ElMessage.warning('Enter carrier and tracking number')
    return
  }

  deliveryDialog.value.submitting = true

  try {
    await deliverOrder(order.value.id, data)
    ElMessage.success('Order shipped')
    deliveryDialog.value.visible = false
    await load()
  } finally {
    deliveryDialog.value.submitting = false
  }
}

async function confirmPayment() {
  if (!order.value?.id) {
    return
  }

  try {
    await ElMessageBox.confirm(`Mark order ${order.value.orderSn || order.value.id} as paid?`, 'Confirm Payment', {
      confirmButtonText: 'Confirm',
      cancelButtonText: 'Cancel',
      type: 'warning'
    })
    await confirmOrderPayment({
      orderId: order.value.id,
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

function openNote() {
  noteDialog.value = {
    visible: true,
    submitting: false,
    note: order.value?.note || ''
  }
}

async function submitNote() {
  if (!order.value?.id || order.value.status === undefined) {
    return
  }

  noteDialog.value.submitting = true

  try {
    await updateOrderNote({
      id: order.value.id,
      note: noteDialog.value.note,
      status: order.value.status
    })
    ElMessage.success('Note updated')
    noteDialog.value.visible = false
    await load()
  } finally {
    noteDialog.value.submitting = false
  }
}

async function deleteCurrentOrder() {
  if (!order.value?.id) {
    return
  }

  try {
    await ElMessageBox.confirm(`Delete order ${order.value.orderSn || order.value.id}?`, 'Delete Order', {
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      type: 'warning'
    })
    await deleteOrders([order.value.id])
    ElMessage.success('Order deleted')
    void router.push('/orders')
  } catch (error) {
    if (error !== 'cancel') {
      throw error
    }
  }
}

function openRefund() {
  if (refund.value?.id) {
    void router.push(`/refunds/${refund.value.id}`)
  } else {
    void router.push({ path: '/refunds', query: { orderId: String(orderId.value) } })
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
        <p class="eyebrow">Order Detail</p>
        <h2>{{ order?.orderSn || 'Order Details' }}</h2>
        <p class="heading-description">Review order, item, shipping, payment, logistics, and operation records.</p>
      </div>
      <div class="heading-actions">
        <el-button @click="goBack">
          <ArrowLeft :size="16" />
          <span>Back</span>
        </el-button>
        <el-button @click="load">
          <RefreshCcw :size="16" />
          <span>Refresh</span>
        </el-button>
      </div>
    </div>

    <div v-loading="loading" class="page-stack">
      <section v-if="order" class="content-panel">
        <div class="detail-actions">
          <el-tag :type="orderStatusType(order.status)" effect="plain">
            {{ orderStatusLabel(order.status) }}
          </el-tag>
          <el-button v-if="order.status === 0 || order.status === 1" @click="openReceiver">
            <MapPin :size="16" />
            <span>Edit Shipping</span>
          </el-button>
          <el-button v-if="order.status === 0" @click="openMoney">
            <Wallet :size="16" />
            <span>Edit Amount</span>
          </el-button>
          <el-button v-if="order.status === 0" type="warning" @click="openClose">
            <XCircle :size="16" />
            <span>Close Order</span>
          </el-button>
          <el-button v-if="order.status === 0" type="success" @click="confirmPayment">Confirm Payment</el-button>
          <el-button v-if="order.status === 1" type="primary" @click="openDelivery">
            <Truck :size="16" />
            <span>Ship</span>
          </el-button>
          <el-button v-if="order.status === 4" type="danger" @click="deleteCurrentOrder">
            <Trash2 :size="16" />
            <span>Delete Order</span>
          </el-button>
          <el-button @click="openNote">Note</el-button>
          <el-button v-if="refund" type="success" @click="openRefund">
            Refund: {{ refundStatusLabel(refund.status) }}
          </el-button>
        </div>

        <el-descriptions title="Order Information" :column="3" border>
          <el-descriptions-item label="Order ID">{{ order.id }}</el-descriptions-item>
          <el-descriptions-item label="Order No.">{{ order.orderSn }}</el-descriptions-item>
          <el-descriptions-item label="Order Time">{{ formatDate(order.createTime) }}</el-descriptions-item>
          <el-descriptions-item label="User">{{ order.memberUsername || '-' }}</el-descriptions-item>
          <el-descriptions-item label="Order Amount">{{ formatMoney(order.totalAmount) }}</el-descriptions-item>
          <el-descriptions-item label="Payable Amount">{{ formatMoney(order.payAmount) }}</el-descriptions-item>
          <el-descriptions-item label="Shipping">{{ formatMoney(order.freightAmount || 0) }}</el-descriptions-item>
          <el-descriptions-item label="Admin Discount">{{ formatMoney(order.discountAmount || 0) }}</el-descriptions-item>
          <el-descriptions-item label="Promotion">{{ formatMoney(order.promotionAmount || 0) }}</el-descriptions-item>
          <el-descriptions-item label="Coupon">{{ formatMoney(order.couponAmount || 0) }}</el-descriptions-item>
          <el-descriptions-item label="Note">{{ order.note || '-' }}</el-descriptions-item>
        </el-descriptions>
      </section>

      <section v-if="order" class="content-panel">
        <div class="panel-title">
          <h3>Items</h3>
        </div>
        <el-table :data="orderItems" border class="resource-table" empty-text="No items">
          <el-table-column label="Products" min-width="260">
            <template #default="{ row }">
              <div class="product-cell">
                <el-image v-if="row.productPic" class="table-image" :src="row.productPic" fit="cover" />
                <div>
                  <strong>{{ row.productName || '-' }}</strong>
                  <p>{{ row.productSn || row.productBrand || '-' }}</p>
                </div>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="productAttr" label="Spec" min-width="180" />
          <el-table-column label="Unit Price" width="120">
            <template #default="{ row }">{{ formatMoney(row.productPrice) }}</template>
          </el-table-column>
          <el-table-column prop="productQuantity" label="Quantity" width="90" />
          <el-table-column label="Subtotal" width="120">
            <template #default="{ row }">{{ itemSubtotal(row) }}</template>
          </el-table-column>
        </el-table>
      </section>

      <section v-if="order" class="detail-grid">
        <div class="content-panel">
          <el-descriptions title="Shipping Information" :column="1" border>
            <el-descriptions-item label="Recipient">{{ order.receiverName || '-' }}</el-descriptions-item>
            <el-descriptions-item label="Phone">{{ order.receiverPhone || '-' }}</el-descriptions-item>
            <el-descriptions-item label="Postcode">{{ order.receiverPostCode || '-' }}</el-descriptions-item>
            <el-descriptions-item label="Address">{{ fullAddress(order) || '-' }}</el-descriptions-item>
          </el-descriptions>
        </div>

        <div class="content-panel">
          <el-descriptions title="Payment and Logistics" :column="1" border>
            <el-descriptions-item label="Payment Method">{{ payTypeLabel(order.payType) }}</el-descriptions-item>
            <el-descriptions-item label="Payment Time">{{ formatDate(order.paymentTime) }}</el-descriptions-item>
            <el-descriptions-item label="Carrier">{{ order.deliveryCompany || '-' }}</el-descriptions-item>
            <el-descriptions-item label="Tracking No.">{{ order.deliverySn || '-' }}</el-descriptions-item>
            <el-descriptions-item label="Shipped At">{{ formatDate(order.deliveryTime) }}</el-descriptions-item>
          </el-descriptions>
        </div>
      </section>

      <section v-if="order" class="content-panel">
        <div class="panel-title">
          <h3>Operation Records</h3>
        </div>
        <el-table :data="histories" border class="resource-table" empty-text="No operation records">
          <el-table-column label="Time" min-width="170">
            <template #default="{ row }">{{ formatDate(row.createTime) }}</template>
          </el-table-column>
          <el-table-column label="Operator" min-width="120">
            <template #default="{ row }">{{ operatorLabel(row.operateMan) }}</template>
          </el-table-column>
          <el-table-column label="Status" width="120">
            <template #default="{ row }">{{ orderStatusLabel(row.orderStatus) }}</template>
          </el-table-column>
          <el-table-column label="Note" min-width="220">
            <template #default="{ row }">{{ operationNote(row.note) }}</template>
          </el-table-column>
        </el-table>
      </section>

      <section v-if="!loading && !order" class="content-panel empty-state">Order not found</section>
    </div>

    <el-dialog v-model="receiverDialog.visible" title="Edit Shipping Information" width="640px">
      <el-form label-width="92px">
        <div class="dialog-grid">
          <el-form-item label="Recipient" required>
            <el-input v-model="receiverDialog.receiverName" placeholder="Enter recipient name" />
          </el-form-item>
          <el-form-item label="Phone" required>
            <el-input v-model="receiverDialog.receiverPhone" placeholder="Enter contact phone" />
          </el-form-item>
          <el-form-item label="Postcode">
            <el-input v-model="receiverDialog.receiverPostCode" placeholder="Enter postal code" />
          </el-form-item>
          <el-form-item label="State">
            <el-input v-model="receiverDialog.receiverProvince" placeholder="Enter state or province" />
          </el-form-item>
          <el-form-item label="City">
            <el-input v-model="receiverDialog.receiverCity" placeholder="Enter city" />
          </el-form-item>
          <el-form-item label="District">
            <el-input v-model="receiverDialog.receiverRegion" placeholder="Enter district or region" />
          </el-form-item>
        </div>
        <el-form-item label="Street" required>
          <el-input
            v-model="receiverDialog.receiverDetailAddress"
            type="textarea"
            :rows="3"
            placeholder="Enter street address"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="receiverDialog.visible = false">Cancel</el-button>
        <el-button type="primary" :loading="receiverDialog.submitting" @click="submitReceiver">
          Save Shipping
        </el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="moneyDialog.visible" title="Edit Amount Information" width="520px">
      <div v-if="order" class="dialog-summary">
        <span>Items: {{ formatMoney(order.totalAmount) }}</span>
        <span>Promotion: {{ formatMoney(order.promotionAmount || 0) }}</span>
        <span>Coupon: {{ formatMoney(order.couponAmount || 0) }}</span>
        <span>Current Payable: {{ formatMoney(order.payAmount) }}</span>
      </div>
      <el-form label-width="92px">
        <el-form-item label="Shipping" required>
          <el-input-number
            v-model="moneyDialog.freightAmount"
            :min="0"
            :precision="2"
            :controls="false"
            class="full-control"
          />
        </el-form-item>
        <el-form-item label="Discount" required>
          <el-input-number
            v-model="moneyDialog.discountAmount"
            :min="0"
            :precision="2"
            :controls="false"
            class="full-control"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="moneyDialog.visible = false">Cancel</el-button>
        <el-button type="primary" :loading="moneyDialog.submitting" @click="submitMoney">
          Save Amounts
        </el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="closeDialog.visible" title="Close Order" width="460px">
      <el-input v-model="closeDialog.note" type="textarea" :rows="4" placeholder="Enter close reason" />
      <template #footer>
        <el-button @click="closeDialog.visible = false">Cancel</el-button>
        <el-button type="warning" :loading="closeDialog.submitting" @click="submitClose">
          Close Order
        </el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="deliveryDialog.visible" title="Ship Order" width="460px">
      <el-form label-width="92px">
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

    <el-dialog v-model="noteDialog.visible" title="Order Note" width="460px">
      <el-input v-model="noteDialog.note" type="textarea" :rows="4" placeholder="Enter order note" />
      <template #footer>
        <el-button @click="noteDialog.visible = false">Cancel</el-button>
        <el-button type="primary" :loading="noteDialog.submitting" @click="submitNote">
          Save
        </el-button>
      </template>
    </el-dialog>
  </section>
</template>
