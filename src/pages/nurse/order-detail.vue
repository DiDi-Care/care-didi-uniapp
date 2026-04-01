<template>
  <view class="container" v-if="order">
    <!-- 状态区 -->
    <view class="status-banner" :style="bannerStyle">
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
        <view class="patient-phone-btn" v-if="order.contactPhone" @click="callPhone(order.contactPhone)">
          <image class="patient-phone-icon" src="/static/manager/icon-phone.png" mode="aspectFit" />
          <text class="patient-phone-text">{{ order.contactPhone }}</text>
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

    <!-- 服务日志 — 可收缩 -->
    <view class="card" v-if="order.status !== 'WAITING_NURSE_ACCEPT'">
      <view class="log-header" @click="logExpanded = !logExpanded">
        <view class="log-header-left">
          <text class="card-title no-border">服务日志</text>
          <text class="log-count" v-if="logs.length">{{ logs.length }} 条</text>
        </view>
        <image
          class="log-toggle-arrow"
          :class="{ expanded: logExpanded }"
          src="/static/manager/icon-arrow-right.png"
          mode="aspectFit"
        />
      </view>
      <view v-if="logExpanded">
        <view v-if="logs.length === 0" class="empty-log">
          <text class="empty-log-text">暂无护理日志</text>
        </view>
        <view v-else class="log-list">
          <view v-for="log in logs" :key="log.id" class="log-item log-item-clickable" @click="goLogDetail(log)">
            <view v-if="log.pendingTaskCount > 0" class="log-badge">{{ log.pendingTaskCount > 99 ? '99+' : log.pendingTaskCount }}</view>
            <view class="log-item-head">
              <text class="log-date">{{ formatDate(log.date || log.createdAt) }}</text>
              <text :class="['log-type-tag', log.status === 'ABNORMAL' ? 'log-abnormal' : '']">
                {{ getLogHeadTag(log) }}
              </text>
            </view>
            <view class="log-body">
              <text class="log-content">{{ log.content }}</text>
              <image class="log-arrow" src="/static/manager/icon-arrow-right.png" mode="aspectFit" />
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 班组免陪照护：经手记录入口 -->
    <view v-if="order.careMode === 'TEAM'" class="card team-section">
      <view class="team-section-header">
        <text class="card-title">服务经手记录</text>
        <view class="team-link" @click="goShiftHistory">
          <text class="team-link-text">查看全部</text>
          <image class="log-arrow" src="/static/manager/icon-arrow-right.png" mode="aspectFit" />
        </view>
      </view>
      <view class="team-info-row">
        <text class="team-info-label">服务班组</text>
        <text class="team-info-val">{{ order.teamName || order.teamId || '-' }}</text>
      </view>
      <view class="team-info-row">
        <text class="team-info-label">累计换班</text>
        <text class="team-info-val">{{ order.shiftCount || 0 }}次</text>
      </view>
    </view>

  </view>

  <view v-else class="loading-page">
    <text class="loading-text">{{ loadError || '加载中...' }}</text>
  </view>

  <!-- 底部操作 -->
  <view class="bottom-bar" v-if="order">
    <view class="btn-back" @click="goBack">返回</view>

    <template v-if="order.status === 'WAITING_TEAM_ACCEPT' && isTeamLeader">
      <view class="btn-danger" :class="{ disabled: actionLoading }" @click="handleTeamReject">拒绝</view>
      <view class="btn-primary" :class="{ disabled: actionLoading }" @click="handleTeamAccept">确认接单</view>
    </template>

    <template v-else-if="order.status === 'WAITING_NURSE_ACCEPT'">
      <view class="btn-danger" :class="{ disabled: actionLoading }" @click="handleReject">拒绝</view>
      <view class="btn-primary" :class="{ disabled: actionLoading }" @click="handleAccept">接受</view>
    </template>

    <template v-else-if="order.status === 'PENDING_SERVICE'">
      <view
        v-if="order.careMode === 'TEAM' ? isMyDuty : true"
        class="btn-primary"
        :class="{ disabled: actionLoading }"
        @click="handleStartService"
      >开始服务</view>
    </template>

    <template v-else-if="order.status === 'IN_SERVICE'">
      <view
        v-if="order.careMode === 'TEAM' ? isMyDuty : false"
        class="btn-shift"
        @click="goShiftChange"
      >换班</view>
      <view
        v-if="(order.careMode === 'TEAM' ? isTeamLeader : true) && completeFlag.hasAnyLog"
        class="btn-success"
        :class="{ disabled: !completeFlag.hasApprovedLog || completeFlag.hasPendingTasks || actionLoading }"
        @click="handleCompleteService"
      >{{ completeButtonLabel }}</view>
      <view
        v-if="order.careMode === 'TEAM' ? isMyDuty : true"
        class="btn-primary"
        :class="{ disabled: actionLoading }"
        @click="goWriteLog"
      >添加护理日志</view>
    </template>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { get, post, patch } from '../../utils/request.js'
import { getStatusLabel, getStatusBorderColor } from '../../utils/order-status.js'

const order = ref(null)
const logs = ref([])
const loadError = ref('')
const currentNurseId = ref('')
const logExpanded = ref(false)
const actionLoading = ref(false)
const isTeamLeader = ref(false)
const completeFlag = ref({ hasAnyLog: false, hasApprovedLog: false, hasPendingAuditLog: false, hasPendingTasks: false })
let orderId = null
let fromPage = 'home'
let fromStatus = 'ALL'

onLoad((options) => {
  orderId = options.id
  fromPage = options?.from || 'home'
  fromStatus = options?.status || 'ALL'
  try {
    const raw = uni.getStorageSync('userInfo')
    if (raw) {
      const u = JSON.parse(raw)
      currentNurseId.value = u.nurseId || u.id || ''
      isTeamLeader.value = u.teamRole === 'LEADER'
    }
  } catch (e) {}
  if (orderId) {
    loadOrder()
    loadLogs()
    loadCompleteFlag()
  } else {
    loadError.value = '参数错误'
  }
})

onShow(() => {
  if (orderId) {
    loadOrder()
    loadLogs()
    loadCompleteFlag()
  }
})

const bannerStyle = computed(() => {
  const c = getStatusBorderColor(order.value?.status)
  return { background: `linear-gradient(135deg, ${c}, ${c}dd)` }
})

const isMyDuty = computed(() => {
  if (!order.value || !currentNurseId.value) return false
  if (currentNurseId.value === 'matched') return true
  if (currentNurseId.value === 'not-mine') return false
  return currentNurseId.value === order.value.nurseId
})

const completeButtonLabel = computed(() => {
  const f = completeFlag.value
  if (f.hasPendingTasks) return '有待整改任务'
  if (!f.hasApprovedLog) return '待审核'
  return '完成服务'
})

const loadOrder = async () => {
  try {
    const res = await get(`/api/care/orders/${orderId}`, {}, { showLoading: true })
    order.value = res?.id ? res : (res?.data || null)
    if (!order.value) loadError.value = '订单数据异常'
    if (order.value?.careMode === 'TEAM') {
      checkMyDuty()
    }
  } catch (e) {
    loadError.value = '加载失败，请返回重试'
  }
}

const checkMyDuty = async () => {
  try {
    const res = await get('/api/care/nurse/orders', { statuses: 'PENDING_SERVICE,IN_SERVICE', pageSize: 100 }, { showLoading: false, showError: false })
    const records = res?.records || (Array.isArray(res) ? res : [])
    const match = records.find(r => r.id === orderId && r.isMyDuty === true)
    if (match) {
      currentNurseId.value = order.value?.nurseId || 'matched'
    } else {
      currentNurseId.value = 'not-mine'
    }
  } catch (e) {
    currentNurseId.value = ''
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

const loadCompleteFlag = async () => {
  try {
    const res = await get(`/api/care/orders/${orderId}/complete-check`, {}, { showLoading: false, showError: false })
    if (res && typeof res === 'object') {
      completeFlag.value = {
        hasAnyLog: !!res.hasAnyLog,
        hasApprovedLog: !!res.hasApprovedLog,
        hasPendingAuditLog: !!res.hasPendingAuditLog,
        hasPendingTasks: !!res.hasPendingTasks
      }
    }
  } catch (e) {}
}

const goBack = () => {
  if (fromPage === 'orders') {
    uni.reLaunch({ url: `/pages/nurse/orders?status=${fromStatus}` })
  } else {
    uni.reLaunch({ url: '/pages/nurse/index' })
  }
}

const handleStartService = async () => {
  if (!orderId || actionLoading.value) return
  actionLoading.value = true
  try {
    await patch(`/api/care/orders/${orderId}/status`, { status: 'IN_SERVICE' }, { showLoading: true })
    uni.showToast({ title: '已开始服务', icon: 'success' })
    await loadOrder()
    loadLogs()
    loadCompleteFlag()
  } catch (e) {
    uni.showToast({ title: e?.message || '操作失败', icon: 'none' })
  } finally {
    actionLoading.value = false
  }
}

const goWriteLog = () => {
  const name = encodeURIComponent(order.value?.patientName || '')
  uni.navigateTo({
    url: `/pages/nurse/service-log-add?orderId=${orderId}&patientName=${name}`
  })
}

const goShiftChange = () => {
  uni.navigateTo({ url: `/pages/nurse/shift-change?orderId=${orderId}` })
}

const goShiftHistory = () => {
  uni.navigateTo({ url: `/pages/nurse/shift-change-history?orderId=${orderId}` })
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

const handleTeamAccept = async () => {
  if (!orderId || actionLoading.value) return
  actionLoading.value = true
  try {
    const userInfo = JSON.parse(uni.getStorageSync('userInfo') || '{}')
    await post('/api/care/dispatch/team-accept', {
      orderId,
      acceptedBy: userInfo.nurseId || userInfo.id || '',
      acceptedByName: userInfo.name || userInfo.nurseName || ''
    }, { showLoading: true })
    uni.showToast({ title: '已接单', icon: 'success' })
    await loadOrder()
  } catch (e) {
    uni.showToast({ title: e?.message || '接单失败', icon: 'none' })
  } finally {
    actionLoading.value = false
  }
}

const handleTeamReject = async () => {
  if (!orderId || actionLoading.value) return
  const confirmRes = await new Promise(resolve => {
    uni.showModal({
      title: '拒绝接单',
      content: '拒绝后订单将退回给项目经理重新派单，确认拒绝？',
      confirmText: '确认拒绝',
      cancelText: '取消',
      success: resolve,
      fail: () => resolve({ confirm: false })
    })
  })
  if (!confirmRes?.confirm) return
  actionLoading.value = true
  try {
    const userInfo = JSON.parse(uni.getStorageSync('userInfo') || '{}')
    await post('/api/care/dispatch/team-reject', {
      orderId,
      rejectedBy: userInfo.nurseId || userInfo.id || '',
      rejectedByName: userInfo.name || userInfo.nurseName || '',
      reason: '班组长拒绝接单'
    }, { showLoading: true })
    uni.showToast({ title: '已拒绝', icon: 'none' })
    setTimeout(() => uni.navigateBack(), 400)
  } catch (e) {
    uni.showToast({ title: e?.message || '操作失败', icon: 'none' })
  } finally {
    actionLoading.value = false
  }
}

const handleCompleteService = async () => {
  if (!orderId || actionLoading.value) return
  if (!completeFlag.value.hasApprovedLog) {
    uni.showToast({ title: '护理日志待审核中，请等待质检员审核', icon: 'none' })
    return
  }
  if (completeFlag.value.hasPendingTasks) {
    uni.showToast({ title: '存在未完成的质检整改任务，请先处理', icon: 'none' })
    return
  }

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

const getStatusText = (status) => getStatusLabel(status)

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

function callPhone(phone) {
  if (!phone) return
  uni.makePhoneCall({ phoneNumber: phone })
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

const goLogDetail = (log) => {
  if (!log?.id) return
  uni.navigateTo({ url: `/pages/nurse/service-log-detail?id=${log.id}` })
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
  align-items: flex-end;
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

.patient-phone-btn {
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 10rpx 20rpx;
  background: #f0fdf4;
  border-radius: 12rpx;
  flex-shrink: 0;
  align-self: flex-end;
}

.patient-phone-icon {
  width: 32rpx;
  height: 32rpx;
}

.patient-phone-text {
  font-size: 24rpx;
  color: #16a34a;
  font-weight: 600;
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
  cursor: pointer;
  margin-bottom: 16rpx;
}

.log-header-left {
  display: flex;
  align-items: center;
  gap: 12rpx;
  flex: 1;
}

.log-toggle-arrow {
  width: 28rpx;
  height: 28rpx;
  opacity: 0.35;
  flex-shrink: 0;
  transform: rotate(90deg);
  transition: transform 0.25s ease;
}

.log-toggle-arrow.expanded {
  transform: rotate(270deg);
}

.log-count {
  font-size: 22rpx;
  color: #9ca3af;
}

.log-list {
  margin-top: 16rpx;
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
  position: relative;
  padding: 16rpx;
  background: #f9fafb;
  border-radius: 12rpx;
}
.log-item-clickable:active { background: #f3f4f6; }
.log-body { display: flex; align-items: center; justify-content: space-between; }
.log-arrow { width: 28rpx; height: 28rpx; flex-shrink: 0; opacity: 0.35; }
.log-badge {
  position: absolute;
  top: -10rpx;
  right: -6rpx;
  min-width: 36rpx;
  height: 36rpx;
  line-height: 36rpx;
  padding: 0 10rpx;
  background: #ef4444;
  color: #fff;
  font-size: 20rpx;
  font-weight: 700;
  border-radius: 999rpx;
  text-align: center;
  z-index: 1;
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
  white-space: nowrap;
}

.btn-primary.disabled,
.btn-danger.disabled {
  opacity: 0.6;
  pointer-events: none;
}
.btn-success.disabled {
  opacity: 0.6;
}
.btn-shift {
  flex: 1;
  background: linear-gradient(135deg, #3b82f6, #1d4ed8);
  color: #fff;
  font-size: 28rpx;
  font-weight: 600;
  height: 88rpx;
  line-height: 88rpx;
  text-align: center;
  border-radius: 16rpx;
  box-shadow: 0 6rpx 20rpx rgba(59,130,246,0.3);
}
.btn-shift:active { transform: scale(0.97); }

.team-section { }
.team-section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16rpx; }
.team-link { display: flex; align-items: center; gap: 4rpx; }
.team-link-text { font-size: 24rpx; color: #f59e0b; }
.team-info-row { display: flex; justify-content: space-between; align-items: center; padding: 8rpx 0; }
.team-info-label { font-size: 24rpx; color: #9ca3af; }
.team-info-val { font-size: 26rpx; color: #1f2937; font-weight: 600; }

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
