<template>
  <view class="container" v-if="order">
    <!-- 状态区 -->
    <view class="status-banner" :class="statusClass">
      <text class="status-text status-text-large">{{ getStatusText(order.status) }}</text>
    </view>

    <!-- 患者信息 -->
    <view class="card">
      <text class="card-title">患者信息</text>
      <view class="patient-row">
        <view class="patient-avatar">
          <text class="patient-avatar-text">{{ (order.patientName || '未')[0] }}</text>
        </view>
        <view class="patient-info">
          <text class="patient-name">{{ order.patientName || '未知患者' }}
            <text class="patient-meta" v-if="order.patientGender || order.patientAge">
              {{ order.patientGender }}{{ order.patientAge ? `，${order.patientAge}岁` : '' }}
            </text>
          </text>
          <text class="patient-order-no">订单号：{{ order.orderNo || order.id }}</text>
        </view>
      </view>
    </view>

    <!-- 订单详情 -->
    <view class="card">
      <text class="card-title">订单详情</text>
      <view class="info-item">
        <text class="info-label">服务项目</text>
        <text class="info-value">{{ order.serviceName || '-' }}</text>
      </view>
      <view class="info-item">
        <text class="info-label">所在医院</text>
        <text class="info-value">{{ order.hospitalName || '-' }}</text>
      </view>
      <view class="info-item">
        <text class="info-label">科室床号</text>
        <text class="info-value">{{ formatDeptBed(order) }}</text>
      </view>
      <view class="info-item">
        <text class="info-label">开始时间</text>
        <text class="info-value">{{ formatDate(order.startDate) }}</text>
      </view>
      <view class="info-item">
        <text class="info-label">结束时间</text>
        <text class="info-value">{{ formatDate(order.endDate) }}</text>
      </view>
      <view class="info-item">
        <text class="info-label">服务天数</text>
        <text class="info-value">{{ order.days || '-' }} 天</text>
      </view>
      <view class="info-item">
        <text class="info-label">用户备注</text>
        <text class="info-value condition">{{ order.notes || '-' }}</text>
      </view>
      <view class="info-item">
        <text class="info-label">护理需求/备注</text>
        <text class="info-value condition">{{ order.dispatchRequirements || order.specialCareInstructions || order.managerNotes || '-' }}</text>
      </view>
      <view class="info-item" v-if="order.patientCondition">
        <text class="info-label">病人情况</text>
        <text class="info-value condition">{{ order.patientCondition }}</text>
      </view>
    </view>

    <!-- 服务日志（未接单不显示） -->
    <view class="card" v-if="order.status !== 'WAITING_NURSE_ACCEPT'">
      <view class="log-header">
        <text class="card-title no-border">服务日志</text>
        <text class="log-count" v-if="logs.length">{{ logs.length }} 条</text>
      </view>
      <view v-if="logs.length === 0" class="empty-log">
        <text class="empty-log-text">暂无护理日志</text>
      </view>
      <view v-else class="log-list">
        <view v-for="log in logs" :key="log.id" class="log-item">
          <view class="log-item-head">
            <text class="log-date">{{ formatDate(log.date || log.createdAt) }}</text>
            <text :class="['log-type-tag', log.status === 'ABNORMAL' ? 'log-abnormal' : '']">
              {{ getLogHeadTag(log) }}
            </text>
          </view>
          <text class="log-content">{{ log.content }}</text>
        </view>
      </view>
    </view>
  </view>

  <view v-else class="loading-page">
    <text class="loading-text">{{ loadError || '加载中...' }}</text>
  </view>

  <!-- 底部操作 -->
  <view class="bottom-bar" v-if="order">
    <view class="btn-back" @click="goBack">返回</view>

    <template v-if="order.status === 'WAITING_NURSE_ACCEPT'">
      <view class="btn-danger" :class="{ disabled: actionLoading }" @click="handleReject">拒绝</view>
      <view class="btn-primary" :class="{ disabled: actionLoading }" @click="handleAccept">接受</view>
    </template>

    <template v-else-if="order.status === 'IN_SERVICE'">
      <template v-if="canCompleteService(order)">
        <view class="btn-success" :class="{ disabled: actionLoading }" @click="handleCompleteService">完成服务</view>
        <view class="btn-primary" :class="{ disabled: actionLoading }" @click="goWriteLog">添加护理日志</view>
      </template>
      <template v-else>
        <view class="btn-primary" :class="{ disabled: actionLoading }" @click="goWriteLog">添加护理日志</view>
      </template>
    </template>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { get, post, patch } from '../../utils/request.js'

const order = ref(null)
const logs = ref([])
const loadError = ref('')
const actionLoading = ref(false)
let orderId = null
let fromPage = 'home'
let fromStatus = 'ALL'

onLoad((options) => {
  orderId = options.id
  fromPage = options?.from || 'home'
  fromStatus = options?.status || 'ALL'
  if (orderId) {
    loadOrder()
    loadLogs()
  } else {
    loadError.value = '参数错误'
  }
})

onShow(() => {
  if (orderId) {
    loadOrder()
    loadLogs()
  }
})

const statusClass = computed(() => {
  const s = order.value?.status
  if (s === 'IN_SERVICE') return 'in-service'
  if (s === 'PENDING_SERVICE') return 'pending-service'
  if (s === 'COMPLETED') return 'completed'
  return ''
})

const loadOrder = async () => {
  try {
    const res = await get(`/api/care/orders/${orderId}`, {}, { showLoading: true })
    order.value = res?.id ? res : (res?.data || null)
    if (!order.value) loadError.value = '订单数据异常'
  } catch (e) {
    loadError.value = '加载失败，请返回重试'
  }
}

const loadLogs = async () => {
  try {
    const res = await get('/api/care/nurse/logs', { orderId }, { showLoading: false })
    logs.value = Array.isArray(res) ? res : (res?.data || [])
  } catch (e) {
    logs.value = []
  }
}

const goBack = () => {
  if (fromPage === 'orders') {
    uni.reLaunch({ url: `/pages/nurse/orders?status=${fromStatus}` })
  } else {
    uni.reLaunch({ url: '/pages/nurse/index' })
  }
}

const goWriteLog = () => {
  const name = encodeURIComponent(order.value?.patientName || '')
  uni.navigateTo({
    url: `/pages/nurse/service-log-add?orderId=${orderId}&patientName=${name}`
  })
}

const handleAccept = async () => {
  if (!orderId || actionLoading.value) return
  actionLoading.value = true
  try {
    await post('/api/care/nurse/orders/accept', { orderId }, { showLoading: true })
    uni.showToast({ title: '已接受', icon: 'success' })
    await loadOrder()
  } catch (e) {
  } finally {
    actionLoading.value = false
  }
}

const handleReject = async () => {
  if (!orderId || actionLoading.value) return

  const confirmRes = await new Promise(resolve => {
    uni.showModal({
      title: '确认拒绝',
      content: '确认要拒绝该服务单吗？',
      confirmText: '确认拒绝',
      cancelText: '取消',
      success: resolve,
      fail: () => resolve({ confirm: false })
    })
  })
  if (!confirmRes?.confirm) return

  actionLoading.value = true
  try {
    await patch(`/api/care/orders/${orderId}/status`, { status: 'PENDING_ASSIGN', reason: '护工拒绝接单' }, { showLoading: true })
    uni.showToast({ title: '已拒绝', icon: 'none' })
    setTimeout(() => uni.navigateBack(), 400)
  } catch (e) {
  } finally {
    actionLoading.value = false
  }
}

const handleCompleteService = async () => {
  if (!orderId || actionLoading.value) return

  const confirmRes = await new Promise(resolve => {
    uni.showModal({
      title: '确认完成',
      content: '确认该服务已完成吗？完成后订单将变为已完成状态。',
      confirmText: '确认完成',
      cancelText: '取消',
      success: resolve,
      fail: () => resolve({ confirm: false })
    })
  })
  if (!confirmRes?.confirm) return

  actionLoading.value = true
  try {
    await patch(`/api/care/orders/${orderId}/status`, { status: 'COMPLETED' }, { showLoading: true })
    uni.showToast({ title: '已完成服务', icon: 'success' })
    await loadOrder()
    await loadLogs()
  } catch (e) {
  } finally {
    actionLoading.value = false
  }
}

const canCompleteService = (item) => {
  // 只要已开始服务，就允许手动完成（支持提前完成）
  return !!item && ['IN_SERVICE', 'ACTIVE'].includes(item.status)
}

const getStatusText = (status) => {
  const map = {
    PENDING_SERVICE: '待服务',
    IN_SERVICE: '服务中',
    COMPLETED: '已完成',
    WAITING_NURSE_ACCEPT: '待接单',
    PENDING_ASSIGN: '待派单',
    PENDING_PAY: '待支付'
  }
  return map[status] || status || '-'
}

const getStatusIcon = (status) => {
  const map = {
    PENDING_SERVICE: '🕒',
    IN_SERVICE: '🏥',
    COMPLETED: '🎉',
    WAITING_NURSE_ACCEPT: '🧑‍⚕️',
    PENDING_ASSIGN: '⏳',
    PENDING_PAY: '💳'
  }
  return map[status] || '📋'
}

const formatDate = (dateStr) => {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return dateStr
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const formatDeptBed = (item) => {
  const dept = item?.departmentName || item?.department || '-'
  const bed = item?.bedNumber || '-'
  return `${dept} / ${bed}床`
}

const splitCareItems = (careItems) => {
  if (!careItems) return []
  return String(careItems)
    .split(/[、,，]/)
    .map(i => i.trim())
    .filter(Boolean)
}

const getLogHeadTag = (log) => {
  const tasks = splitCareItems(log?.careItems)
  if (tasks.length > 0) return tasks[0]
  return log?.type || '日常记录'
}
</script>

<style scoped>
.container {
  min-height: 100vh;
  background: #f4f6fb;
  padding-bottom: 160rpx;
}

.status-banner {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 48rpx 32rpx;
  background: linear-gradient(135deg, #f59e0b, #ea580c);
}
.status-banner.in-service { background: linear-gradient(135deg, #f59e0b, #ea580c); }
.status-banner.pending-service { background: linear-gradient(135deg, #fbbf24, #f59e0b); }
.status-banner.completed { background: linear-gradient(135deg, #22c55e, #16a34a); }

.status-icon {
  font-size: 80rpx;
  margin-bottom: 16rpx;
}

.status-text {
  font-size: 36rpx;
  font-weight: bold;
  color: #fff;
}

.card {
  background: #fff;
  margin: 16rpx 24rpx;
  border-radius: 20rpx;
  padding: 28rpx;
  box-shadow: 0 4rpx 16rpx rgba(31, 41, 55, 0.06);
}

.card-title {
  display: block;
  font-size: 30rpx;
  font-weight: bold;
  color: #111827;
  margin-bottom: 20rpx;
  padding-bottom: 16rpx;
  border-bottom: 2rpx solid #f3f4f6;
}

.card-title.no-border {
  border-bottom: none;
  margin-bottom: 0;
  padding-bottom: 0;
}

.patient-row {
  display: flex;
  align-items: center;
  gap: 20rpx;
}

.patient-avatar {
  width: 88rpx;
  height: 88rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #f59e0b, #ea580c);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.patient-avatar-text {
  font-size: 38rpx;
  color: #fff;
  font-weight: bold;
}

.patient-info {
  flex: 1;
}

.patient-name {
  display: block;
  font-size: 34rpx;
  font-weight: bold;
  color: #111827;
  margin-bottom: 8rpx;
}

.patient-meta {
  font-size: 26rpx;
  font-weight: 500;
  color: #6b7280;
}

.patient-order-no {
  display: block;
  font-size: 22rpx;
  color: #9ca3af;
}

.info-item {
  display: flex;
  padding: 14rpx 0;
  border-bottom: 2rpx solid #f9fafb;
}

.info-item:last-child { border-bottom: none; }

.info-label {
  font-size: 26rpx;
  color: #9ca3af;
  width: 150rpx;
  flex-shrink: 0;
}

.info-value {
  font-size: 26rpx;
  color: #374151;
  flex: 1;
  text-align: right;
}

.info-value.condition {
  text-align: right;
  line-height: 1.6;
}

.log-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16rpx;
}

.log-count {
  font-size: 22rpx;
  color: #9ca3af;
}

.empty-log {
  text-align: center;
  padding: 32rpx 0;
}

.empty-log-text {
  font-size: 24rpx;
  color: #9ca3af;
}

.log-list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.log-item {
  padding: 16rpx;
  background: #f9fafb;
  border-radius: 12rpx;
}

.log-item-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10rpx;
}

.log-date {
  font-size: 24rpx;
  font-weight: 600;
  color: #4b5563;
}

.log-type-tag {
  font-size: 20rpx;
  padding: 4rpx 14rpx;
  border-radius: 16rpx;
  background: #f3f4f6;
  color: #6b7280;
}

.log-abnormal {
  background: #fef2f2;
  color: #dc2626;
}

.task-tags {
  margin-bottom: 10rpx;
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
}

.task-tag {
  font-size: 20rpx;
  color: #4f46e5;
  background: #eef2ff;
  border: 1rpx solid #c7d2fe;
  border-radius: 999rpx;
  padding: 4rpx 14rpx;
}

.log-content {
  font-size: 24rpx;
  color: #6b7280;
  line-height: 1.6;
}

.bottom-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 20rpx 32rpx;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  background: #fff;
  box-shadow: 0 -4rpx 16rpx rgba(31, 41, 55, 0.08);
  display: flex;
  gap: 16rpx;
  align-items: center;
}

.btn-back {
  flex: 1;
  padding: 26rpx;
  background: #f3f4f6;
  color: #374151;
  border-radius: 16rpx;
  font-size: 28rpx;
  font-weight: 600;
  text-align: center;
}

.btn-primary {
  flex: 2;
  background: linear-gradient(135deg, #f59e0b, #ea580c);
  color: #fff;
  text-align: center;
  padding: 26rpx;
  border-radius: 16rpx;
  font-size: 28rpx;
  font-weight: bold;
}

.btn-danger {
  flex: 1;
  background: #fff1f2;
  color: #e11d48;
  text-align: center;
  padding: 26rpx;
  border-radius: 16rpx;
  font-size: 28rpx;
  font-weight: 700;
  border: 1rpx solid #fecdd3;
}

.btn-success {
  flex: 1;
  background: #dcfce7;
  color: #166534;
  text-align: center;
  padding: 26rpx;
  border-radius: 16rpx;
  font-size: 28rpx;
  font-weight: 700;
  border: 1rpx solid #86efac;
}

.btn-primary.disabled,
.btn-danger.disabled,
.btn-success.disabled {
  opacity: 0.6;
  pointer-events: none;
}

.loading-page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
}

.loading-text {
  font-size: 28rpx;
  color: #9ca3af;
}
</style>
