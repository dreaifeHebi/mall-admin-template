<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, RefreshCcw } from '@lucide/vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'
import { auditRefund, fetchRefundDetail, processRefund, queryRefundStatus } from '@/api/refunds'
import type { RefundAuditParam, RefundRequest } from '@/types/api'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const refund = ref<RefundRequest | null>(null)
const refundId = computed(() => Number(route.params.id))

const auditDialog = ref({
  visible: false,
  submitting: false,
  auditStatus: 'APPROVED' as RefundAuditParam['auditStatus'],
  auditNote: '',
  immediateProcess: true
})

function statusLabel(value?: string) {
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

async function load() {
  if (!Number.isFinite(refundId.value)) {
    return
  }

  loading.value = true

  try {
    const result = await fetchRefundDetail(refundId.value)
    refund.value = result.data || null
  } finally {
    loading.value = false
  }
}

function goBack() {
  void router.push('/refunds')
}

function viewOrder() {
  if (refund.value?.orderId) {
    void router.push(`/orders/${refund.value.orderId}`)
  }
}

function openAudit(auditStatus: RefundAuditParam['auditStatus']) {
  auditDialog.value = {
    visible: true,
    submitting: false,
    auditStatus,
    auditNote: '',
    immediateProcess: auditStatus === 'APPROVED'
  }
}

async function submitAudit() {
  if (!refund.value?.id) {
    return
  }

  auditDialog.value.submitting = true

  try {
    await auditRefund({
      refundRequestId: refund.value.id,
      auditStatus: auditDialog.value.auditStatus,
      auditNote: auditDialog.value.auditNote,
      immediateProcess:
        auditDialog.value.auditStatus === 'APPROVED' && auditDialog.value.immediateProcess
    })
    ElMessage.success('Review submitted')
    auditDialog.value.visible = false
    await load()
  } finally {
    auditDialog.value.submitting = false
  }
}

async function processCurrentRefund() {
  if (!refund.value?.id) {
    return
  }

  try {
    await ElMessageBox.confirm(`Process refund ${refund.value.refundSn || refund.value.id}?`, 'Process Refund', {
      confirmButtonText: 'Confirm',
      cancelButtonText: 'Cancel',
      type: 'warning'
    })
    await processRefund(refund.value.id)
    ElMessage.success('Refund processed')
    await load()
  } catch (error) {
    if (error !== 'cancel') {
      throw error
    }
  }
}

async function refreshStatus() {
  if (!refund.value?.id) {
    return
  }

  const result = await queryRefundStatus(refund.value.id)
  refund.value = result.data || refund.value
  ElMessage.success('Status refreshed')
}

onMounted(() => {
  void load()
})
</script>

<template>
  <section class="page-stack">
    <div class="page-heading">
      <div>
        <p class="eyebrow">Refund Detail</p>
        <h2>{{ refund?.refundSn || 'Refund Details' }}</h2>
        <p class="heading-description">Review refund request details, audit information, and processing results.</p>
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

    <section v-loading="loading" class="content-panel">
      <template v-if="refund">
        <div class="detail-actions">
          <el-tag :type="statusType(refund.status)" effect="plain">{{ statusLabel(refund.status) }}</el-tag>
          <el-button @click="viewOrder">View Order</el-button>
          <el-button @click="refreshStatus">Refresh Status</el-button>
          <el-button
            v-if="refund.status === 'PENDING_AUDIT'"
            type="primary"
            @click="openAudit('APPROVED')"
          >
            Approve
          </el-button>
          <el-button
            v-if="refund.status === 'PENDING_AUDIT'"
            type="danger"
            @click="openAudit('REJECTED')"
          >
            Reject
          </el-button>
          <el-button
            v-if="refund.status === 'APPROVED' || refund.status === 'FAILED'"
            type="success"
            @click="processCurrentRefund"
          >
            Process Refund
          </el-button>
        </div>

        <el-descriptions title="Refund Request" :column="2" border>
          <el-descriptions-item label="Refund No.">{{ refund.refundSn }}</el-descriptions-item>
          <el-descriptions-item label="Order No.">{{ refund.orderSn }}</el-descriptions-item>
          <el-descriptions-item label="Member">{{ refund.memberUsername || '-' }}</el-descriptions-item>
          <el-descriptions-item label="Refund Amount">{{ formatMoney(refund.refundAmount) }}</el-descriptions-item>
          <el-descriptions-item label="Applied At">{{ formatDate(refund.applyTime) }}</el-descriptions-item>
          <el-descriptions-item label="Refunded At">{{ formatDate(refund.refundTime) }}</el-descriptions-item>
          <el-descriptions-item label="Reason" :span="2">
            {{ refund.refundReason || '-' }}
          </el-descriptions-item>
        </el-descriptions>

        <div class="section-spacer" />

        <el-descriptions title="Audit and Processing" :column="2" border>
          <el-descriptions-item label="Auditor">{{ refund.auditorName || '-' }}</el-descriptions-item>
          <el-descriptions-item label="Reviewed At">{{ formatDate(refund.auditTime) }}</el-descriptions-item>
          <el-descriptions-item label="Provider Refund No.">
            {{ refund.thirdPartyRefundId || '-' }}
          </el-descriptions-item>
          <el-descriptions-item label="Updated At">{{ formatDate(refund.updateTime) }}</el-descriptions-item>
          <el-descriptions-item label="Audit Note" :span="2">
            {{ refund.auditNote || '-' }}
          </el-descriptions-item>
        </el-descriptions>
      </template>
      <template v-else-if="!loading">
        <div class="empty-state">Refund request not found</div>
      </template>
    </section>

    <el-dialog v-model="auditDialog.visible" title="Refund Audit" width="520px">
      <el-form label-width="90px">
        <el-form-item label="Result">
          <el-radio-group v-model="auditDialog.auditStatus">
            <el-radio value="APPROVED">Approve</el-radio>
            <el-radio value="REJECTED">Reject</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="Audit Note">
          <el-input v-model="auditDialog.auditNote" type="textarea" :rows="4" placeholder="Enter audit note" />
        </el-form-item>
        <el-form-item v-if="auditDialog.auditStatus === 'APPROVED'" label="Process">
          <el-checkbox v-model="auditDialog.immediateProcess">Process refund immediately after approval</el-checkbox>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="auditDialog.visible = false">Cancel</el-button>
        <el-button type="primary" :loading="auditDialog.submitting" @click="submitAudit">
          Submit Review
        </el-button>
      </template>
    </el-dialog>
  </section>
</template>
