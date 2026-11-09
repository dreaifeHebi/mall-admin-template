<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { RefreshCcw, Search } from '@lucide/vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import { auditRefund, fetchRefundList, processRefund } from '@/api/refunds'
import type { RefundAuditParam, RefundQueryParams, RefundRequest, RefundStatus } from '@/types/api'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const rows = ref<RefundRequest[]>([])
const total = ref(0)
const pageNum = ref(1)
const pageSize = ref(10)
const status = ref<RefundStatus | ''>('')
const refundSn = ref('')
const orderSn = ref('')
const memberUsername = ref('')
const orderId = ref('')
const dateRange = ref<string[]>([])

const auditDialog = ref({
  visible: false,
  submitting: false,
  refund: null as RefundRequest | null,
  auditStatus: 'APPROVED' as RefundAuditParam['auditStatus'],
  auditNote: '',
  immediateProcess: true
})

const statusOptions: Array<{ label: string; value: RefundStatus | '' }> = [
  { label: '全部', value: '' },
  { label: '待审核', value: 'PENDING_AUDIT' },
  { label: '审核通过', value: 'APPROVED' },
  { label: '审核拒绝', value: 'REJECTED' },
  { label: '处理中', value: 'PROCESSING' },
  { label: '退款成功', value: 'SUCCESS' },
  { label: '退款失败', value: 'FAILED' },
  { label: '已取消', value: 'CANCELLED' }
]

function statusLabel(value?: string) {
  const map: Record<string, string> = {
    PENDING_AUDIT: '待审核',
    APPROVED: '审核通过',
    REJECTED: '审核拒绝',
    PROCESSING: '处理中',
    SUCCESS: '退款成功',
    FAILED: '退款失败',
    CANCELLED: '已取消',
    PARTIAL_SUCCESS: '部分退款'
  }
  return value ? map[value] || value : '-'
}

function statusType(value?: string) {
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

function buildQuery(): RefundQueryParams {
  const query: RefundQueryParams = {
    pageNum: pageNum.value,
    pageSize: pageSize.value
  }

  if (status.value) {
    query.status = status.value
  }
  if (refundSn.value.trim()) {
    query.refundSn = refundSn.value.trim()
  }
  if (orderSn.value.trim()) {
    query.orderSn = orderSn.value.trim()
  }
  if (memberUsername.value.trim()) {
    query.memberUsername = memberUsername.value.trim()
  }
  if (orderId.value.trim() && Number.isFinite(Number(orderId.value))) {
    query.orderId = Number(orderId.value)
  }
  if (dateRange.value.length === 2) {
    query.startDate = dateRange.value[0]
    query.endDate = dateRange.value[1]
  }

  return query
}

async function load() {
  loading.value = true

  try {
    const result = await fetchRefundList(buildQuery())
    const page = result.data || {}
    rows.value = page.list || []
    total.value = Number(page.total || 0)
  } finally {
    loading.value = false
  }
}

function search() {
  pageNum.value = 1
  void load()
}

function resetSearch() {
  status.value = ''
  refundSn.value = ''
  orderSn.value = ''
  memberUsername.value = ''
  orderId.value = ''
  dateRange.value = []
  pageNum.value = 1
  void load()
}

function viewRefund(row: RefundRequest) {
  if (row.id) {
    void router.push(`/refunds/${row.id}`)
  }
}

function viewOrder(row: RefundRequest) {
  if (row.orderId) {
    void router.push(`/orders/${row.orderId}`)
  }
}

function openAudit(row: RefundRequest, auditStatus: RefundAuditParam['auditStatus']) {
  auditDialog.value = {
    visible: true,
    submitting: false,
    refund: row,
    auditStatus,
    auditNote: '',
    immediateProcess: auditStatus === 'APPROVED'
  }
}

async function submitAudit() {
  const current = auditDialog.value.refund

  if (!current?.id) {
    return
  }

  auditDialog.value.submitting = true

  try {
    await auditRefund({
      refundRequestId: current.id,
      auditStatus: auditDialog.value.auditStatus,
      auditNote: auditDialog.value.auditNote,
      immediateProcess:
        auditDialog.value.auditStatus === 'APPROVED' && auditDialog.value.immediateProcess
    })
    ElMessage.success('审核完成')
    auditDialog.value.visible = false
    await load()
  } finally {
    auditDialog.value.submitting = false
  }
}

async function processRow(row: RefundRequest) {
  if (!row.id) {
    return
  }

  try {
    await ElMessageBox.confirm(`确认处理退款单 ${row.refundSn || row.id}？`, '处理退款', {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await processRefund(row.id)
    ElMessage.success('退款处理成功')
    await load()
  } catch (error) {
    if (error !== 'cancel') {
      throw error
    }
  }
}

onMounted(() => {
  const queryOrderId = route.query.orderId
  if (typeof queryOrderId === 'string') {
    orderId.value = queryOrderId
  }
  void load()
})
</script>

<template>
  <section class="page-stack">
    <div class="page-heading">
      <div>
        <p class="eyebrow">Refunds</p>
        <h2>退款审核</h2>
        <p class="heading-description">审核会员退款申请，并在本地模板流程中完成退款处理。</p>
      </div>
      <el-button @click="load">
        <RefreshCcw :size="16" />
        <span>刷新</span>
      </el-button>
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
          v-model="refundSn"
          clearable
          placeholder="Refund No."
          @clear="search"
          @keyup.enter="search"
        >
          <template #prefix>
            <Search :size="16" />
          </template>
        </el-input>
        <el-input v-model="orderSn" clearable placeholder="Order No." @clear="search" @keyup.enter="search" />
        <el-input
          v-model="memberUsername"
          clearable
          placeholder="Member username"
          @clear="search"
          @keyup.enter="search"
        />
        <el-input v-model="orderId" clearable placeholder="Order ID" @clear="search" @keyup.enter="search" />
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          value-format="YYYY-MM-DD"
          start-placeholder="Start date"
          end-placeholder="End date"
          range-separator="to"
        />
        <div class="filter-actions">
          <el-button type="primary" @click="search">查询</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </div>
      </div>

      <el-table v-loading="loading" :data="rows" border class="resource-table" empty-text="暂无退款申请">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="refundSn" label="退款单号" min-width="190" />
        <el-table-column prop="orderSn" label="订单号" min-width="180" />
        <el-table-column prop="memberUsername" label="会员" min-width="130" />
        <el-table-column label="金额" width="120">
          <template #default="{ row }">{{ formatMoney(row.refundAmount) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)" effect="plain">{{ statusLabel(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="申请时间" min-width="170">
          <template #default="{ row }">{{ formatDate(row.applyTime) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="280" fixed="right">
          <template #default="{ row }">
            <div class="row-actions">
              <el-button size="small" @click="viewRefund(row)">详情</el-button>
              <el-button size="small" @click="viewOrder(row)">订单</el-button>
              <el-button
                v-if="row.status === 'PENDING_AUDIT'"
                size="small"
                type="primary"
                @click="openAudit(row, 'APPROVED')"
              >
                通过
              </el-button>
              <el-button
                v-if="row.status === 'PENDING_AUDIT'"
                size="small"
                type="danger"
                @click="openAudit(row, 'REJECTED')"
              >
                拒绝
              </el-button>
              <el-button
                v-if="row.status === 'APPROVED' || row.status === 'FAILED'"
                size="small"
                type="success"
                @click="processRow(row)"
              >
                处理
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

    <el-dialog v-model="auditDialog.visible" title="Refund Audit" width="520px">
      <div v-if="auditDialog.refund" class="dialog-summary">
        <strong>{{ auditDialog.refund.refundSn }}</strong>
        <span>{{ auditDialog.refund.orderSn }}</span>
        <span>{{ formatMoney(auditDialog.refund.refundAmount) }}</span>
      </div>
      <el-form label-width="90px">
        <el-form-item label="审核结果">
          <el-radio-group v-model="auditDialog.auditStatus">
            <el-radio value="APPROVED">Approve</el-radio>
            <el-radio value="REJECTED">Reject</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="审核备注">
          <el-input v-model="auditDialog.auditNote" type="textarea" :rows="4" placeholder="Enter audit note" />
        </el-form-item>
        <el-form-item v-if="auditDialog.auditStatus === 'APPROVED'" label="处理方式">
          <el-checkbox v-model="auditDialog.immediateProcess">审核通过后立即处理退款</el-checkbox>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="auditDialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="auditDialog.submitting" @click="submitAudit">
          提交审核
        </el-button>
      </template>
    </el-dialog>
  </section>
</template>
