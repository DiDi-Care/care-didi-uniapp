<template>
  <view class="container" v-if="order">
    <!-- 状态区 — 无表情符号，参考护工端 -->
    <view class="status-banner" :style="bannerStyle">
      <text class="status-text">{{ getStatusText(order.status) }}</text>
    </view>

    <!-- 订单信息 — 参考护工端订单详情 -->
    <view class="card">
      <text class="card-title">订单信息</text>
      <view class="info-item">
        <text class="info-label">订单编号</text>
        <text class="info-value">{{ order.orderNo || order.id }}</text>
      </view>
      <view class="info-item">
        <text class="info-label">服务项目</text>
        <text class="info-value">{{ order.serviceName || '-' }}</text>
      </view>
      <view class="info-item">
        <text class="info-label">所在医院</text>
        <text class="info-value">{{ order.hospitalName || '-' }}</text>
      </view>
      <view class="info-item" v-if="order.departmentName || order.department || order.bedNumber">
        <text class="info-label">科室床号</text>
        <text class="info-value">{{ formatDeptBed(order) }}</text>
      </view>
      <view class="info-item patient-edit-trigger" @click="goPatientDetail">
        <text class="info-label">被照护人</text>
        <view class="patient-edit-trigger-right">
          <text class="info-value patient-summary">{{ formatPatientInfo(order) }}</text>
          <view class="patient-action-chip">
            <image class="patient-action-icon" src="/static/manager/order-patient.png" mode="aspectFit" />
            <text class="patient-action-text">查看详情</text>
            <image
              class="patient-edit-arrow"
              src="/static/manager/icon-arrow-right.png"
              mode="aspectFit"
            />
          </view>
        </view>
      </view>
      <view class="info-item">
        <text class="info-label">开始时间</text>
        <text class="info-value">{{ formatDate(order.startDate) }}</text>
      </view>
      <view class="info-item" v-if="order.endDate">
        <text class="info-label">结束时间</text>
        <text class="info-value">{{ formatDate(order.endDate) }}</text>
      </view>
      <view class="info-item" v-if="order.days">
        <text class="info-label">服务天数</text>
        <text class="info-value">{{ order.days }} 天</text>
      </view>
      <view class="info-item" v-if="order.notes">
        <text class="info-label">用户备注</text>
        <text class="info-value condition">{{ order.notes }}</text>
      </view>

      <!-- 班组信息（免陪照护） -->
      <view v-if="order.careMode === 'TEAM'" class="team-info-section">
        <view class="info-item">
          <text class="info-label">服务模式</text>
          <text class="info-value team-tag">免陪照护·班组服务</text>
        </view>
        <view class="info-item" v-if="order.teamId">
          <text class="info-label">服务班组</text>
          <text class="info-value">{{ order.teamName || order.teamId }}</text>
        </view>
        <view class="info-item" v-if="order.nurseName">
          <text class="info-label">当前护工</text>
          <text class="info-value">{{ order.nurseName }}</text>
        </view>
        <view class="info-item" v-if="order.shiftCount">
          <text class="info-label">换班次数</text>
          <text class="info-value">{{ order.shiftCount }} 次</text>
        </view>
      </view>

      <!-- 护工信息（普通模式） -->
      <view v-else-if="order.nurseName" class="nurse-section" @click="goNurseDetail">
        <view class="nurse-row">
          <view class="nurse-avatar">
            <text class="nurse-avatar-text">{{ order.nurseName[0] }}</text>
          </view>
          <view class="nurse-info">
            <text class="nurse-name">{{ order.nurseName }}</text>
            <text class="nurse-phone">{{ order.nursePhone || '' }}</text>
          </view>
          <view class="nurse-action">
            <text class="nurse-action-text">查看详情</text>
            <image class="nurse-arrow" src="/static/manager/icon-arrow-right.png" mode="aspectFit" />
          </view>
        </view>
      </view>
    </view>

    <!-- 费用信息 -->
    <view class="card">
      <text class="card-title">费用明细</text>
      <view class="info-item">
        <text class="info-label">服务费用</text>
        <text class="info-value price">¥{{ order.totalPrice }}</text>
      </view>
    </view>

    <!-- 经手记录（免陪照护） -->
    <view class="card" v-if="order.careMode === 'TEAM' && nursePeriods.length > 0">
      <text class="card-title">服务记录</text>
      <view class="period-timeline">
        <view v-for="(p, idx) in nursePeriods" :key="p.id || idx" class="pt-item">
          <view class="pt-dot" :class="{ 'pt-dot-active': !p.periodEnd }"></view>
          <view v-if="idx < nursePeriods.length - 1" class="pt-line"></view>
          <view class="pt-content">
            <view class="pt-header">
              <text class="pt-nurse">{{ p.nurseName }}</text>
              <text v-if="!p.periodEnd" class="pt-badge pt-active">服务中</text>
              <text v-else class="pt-badge pt-done">已结束</text>
            </view>
            <text class="pt-time">{{ formatShortDt(p.periodStart) }} ~ {{ p.periodEnd ? formatShortDt(p.periodEnd) : '至今' }}</text>
            <text v-if="p.patientConditionAtEnd" class="pt-condition">离手状态：{{ conditionText(p.patientConditionAtEnd) }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 服务日志 — 可收缩 -->
    <view class="card" v-if="showServiceLog">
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
          <view v-for="log in logs" :key="log.id" class="log-item" @click="goLogDetail(log)">
            <view class="log-item-head">
              <text class="log-date">{{ formatDate(log.date || log.createdAt) }}</text>
              <text class="log-type-tag">{{ getLogTag(log) }}</text>
            </view>
            <view class="log-body">
              <text class="log-content">{{ log.content }}</text>
              <image class="log-arrow" src="/static/manager/icon-arrow-right.png" mode="aspectFit" />
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 评价信息 — 已完成订单且有评价时展示 -->
    <view class="card" v-if="order.status === 'COMPLETED' && reviews.length > 0">
      <text class="card-title">服务评价</text>
      <view v-for="(rv, idx) in reviews" :key="rv.id" class="review-block" :class="{ 'review-block-border': idx > 0 }">
        <view class="review-head">
          <view class="review-type-row">
            <text class="review-type-tag" v-if="rv.type === 'APPEND'">追评</text>
            <view class="review-stars">
              <view v-for="s in 5" :key="s" class="review-star-wrap">
                <view class="review-star-half review-star-half-l"><text class="review-star-c" :class="{ active: (rv.rating || 5) >= s - 0.5 }">★</text></view>
                <view class="review-star-half review-star-half-r"><text class="review-star-c" :class="{ active: (rv.rating || 5) >= s }">★</text></view>
              </view>
            </view>
            <text class="review-rating-label">{{ getReviewRatingLabel(rv.rating || 5) }}</text>
          </view>
          <text class="review-time">{{ formatDate(rv.createdAt) }}</text>
        </view>
        <text class="review-comment" v-if="rv.comment">{{ rv.comment }}</text>
        <view class="review-tags" v-if="rv.tags && rv.tags.length">
          <text v-for="tag in rv.tags" :key="tag" class="review-tag">{{ tag }}</text>
        </view>
      </view>
    </view>

    <!-- 底部操作 -->
    <view class="bottom-bar">
      <view class="btn-home" @click="goHome">返回首页</view>
      <view v-if="order.status === 'PENDING_PAY'" class="btn-primary" @click="payOrder">去支付</view>
      <view v-if="order.status === 'COMPLETED' && !order.hasReview" class="btn-primary" @click="reviewOrder">评价服务</view>
      <view v-if="order.status === 'COMPLETED' && order.hasReview && !order.hasAppendReview" class="btn-append" @click="appendReview">追加评价</view>
      <view v-if="order.status === 'COMPLETED' && order.hasReview && order.hasAppendReview" class="btn-reviewed">已评价</view>
      <view v-if="canCancel" class="btn-cancel" @click="cancelOrder">取消订单</view>
    </view>
  </view>

  <view v-else class="loading-page">
    <text class="loading-text">{{ loadError || '加载中...' }}</text>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { get, patch } from '../../utils/request.js'
import { getStatusLabel, getStatusBorderColor } from '../../utils/order-status.js'

const order = ref(null)
const logs = ref([])
const reviews = ref([])
const nursePeriods = ref([])
const loadError = ref('')
const logExpanded = ref(false)
let orderId = null

const ratingLabels = ['非常差', '较差', '一般', '满意', '非常满意']
const getReviewRatingLabel = (r) => {
  if (r <= 1) return '非常差'
  if (r <= 1.5) return '差'
  if (r <= 2) return '较差'
  if (r <= 2.5) return '不太满意'
  if (r <= 3) return '一般'
  if (r <= 3.5) return '还行'
  if (r <= 4) return '满意'
  if (r <= 4.5) return '很满意'
  return '非常满意'
}

onLoad((options) => {
  orderId = options.id
  if (orderId) {
    loadOrder()
    loadLogs()
    loadReviews()
  } else {
    loadError.value = '参数错误'
  }
})

onShow(() => {
  if (orderId) {
    loadOrder()
    loadLogs()
    loadReviews()
  }
})

const showServiceLog = computed(() => {
  if (!order.value) return false
  const s = order.value.status
  return s === 'IN_SERVICE' || s === 'COMPLETED'
})

const canCancel = computed(() => {
  if (!order.value) return false
  const s = order.value.status
  return s === 'PENDING_PAY' || s === 'PENDING_ASSIGN' || s === 'WAITING_NURSE_ACCEPT' || s === 'PENDING_SERVICE'
})

const loadOrder = async () => {
  try {
    const res = await get(`/api/care/orders/${orderId}`, {}, { showLoading: true })
    order.value = res?.id ? res : (res?.data || null)
    if (!order.value) loadError.value = '订单数据异常'
    if (order.value?.careMode === 'TEAM') {
      loadNursePeriods()
    }
  } catch (e) {
    loadError.value = '加载失败，请返回重试'
  }
}

const loadNursePeriods = async () => {
  try {
    const res = await get('/api/care/nurse/order-periods', { orderId }, { showLoading: false })
    nursePeriods.value = Array.isArray(res) ? res : []
  } catch (e) { /* ignore */ }
}

const formatShortDt = (v) => {
  if (!v) return '-'
  const d = new Date(v)
  if (isNaN(d.getTime())) return String(v)
  return `${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`
}

const conditionText = (v) => {
  const m = { STABLE: '稳定', IMPROVING: '好转', WORSENING: '加重', CRITICAL: '危重' }
  return m[v] || v || '-'
}

const loadLogs = async () => {
  try {
    const res = await get('/api/care/logs', { orderId }, { showLoading: false })
    const data = res?.records || (Array.isArray(res) ? res : (res?.data || []))
    logs.value = Array.isArray(data) ? data : []
  } catch (e) {
    logs.value = []
  }
}

const loadReviews = async () => {
  try {
    const res = await get(`/api/care/reviews/order/${orderId}`, {}, { showLoading: false, showError: false })
    reviews.value = Array.isArray(res) ? res : []
  } catch (e) {
    reviews.value = []
  }
}

const payOrder = () => {
  uni.navigateTo({ url: `/pages/patient/payment?orderId=${orderId}` })
}

const reviewOrder = () => {
  uni.navigateTo({ url: `/pages/patient/review?orderId=${orderId}` })
}

const appendReview = () => {
  uni.navigateTo({ url: `/pages/patient/review?orderId=${orderId}&type=APPEND` })
}

const cancelOrder = () => {
  uni.showModal({
    title: '提示',
    content: '确定要取消该订单吗？',
    success: async (res) => {
      if (res.confirm) {
        try {
          await patch(`/api/care/orders/${orderId}/status`, {
            status: 'CANCELLED_USER_UNREFUNDED',
            reason: '用户主动取消',
            cancelledByRole: 'USER'
          })
          uni.showToast({ title: '订单已取消', icon: 'success' })
          setTimeout(() => loadOrder(), 1500)
        } catch (e) {
          uni.showToast({ title: '取消失败', icon: 'none' })
        }
      }
    }
  })
}

const goHome = () => {
  uni.switchTab({ url: '/pages/patient/index' })
}

const goNurseDetail = () => {
  if (!order.value?.nurseId) {
    uni.showToast({ title: '护工信息不完整', icon: 'none' })
    return
  }
  uni.navigateTo({ url: `/pages/patient/nurse-detail?id=${order.value.nurseId}` })
}

const goLogDetail = (log) => {
  if (!log?.id) return
  uni.navigateTo({ url: `/pages/patient/service-log-detail?id=${log.id}` })
}

const goPatientDetail = () => {
  uni.navigateTo({ url: `/pages/patient/order-patient-edit?orderId=${orderId}` })
}

const getStatusText = (status) => getStatusLabel(status)
const bannerStyle = computed(() => {
  const c = getStatusBorderColor(order.value?.status)
  return { background: `linear-gradient(135deg, ${c}, ${c}dd)` }
})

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

const formatPatientInfo = (item) => {
  const name = item?.patientName || item?.userName || '—'
  const gender = item?.patientGender
  const age = item?.patientAge
  let info = name
  if (gender) info += ` · ${gender}`
  if (age) info += ` · ${age}岁`
  return info
}

const getLogTag = (log) => {
  if (log?.careItems) {
    const items = String(log.careItems).split(/[、,，]/).map(i => i.trim()).filter(Boolean)
    if (items.length > 0) return items[0]
  }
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
  background: linear-gradient(135deg, #FF6B35, #e85d2a);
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
  color: #333;
  margin-bottom: 20rpx;
  padding-bottom: 16rpx;
  border-bottom: 2rpx solid #f3f4f6;
}

.card-title.no-border {
  border-bottom: none;
  margin-bottom: 0;
  padding-bottom: 0;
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

.info-value.price {
  font-size: 36rpx;
  font-weight: bold;
  color: #f5222d;
}

.patient-edit-trigger {
  align-items: center;
}

.patient-edit-trigger-right {
  flex: 1;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 12rpx;
}

.patient-summary {
  max-width: 300rpx;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.patient-action-chip {
  display: inline-flex;
  align-items: center;
  gap: 6rpx;
  height: 46rpx;
  padding: 0 14rpx 0 10rpx;
  border-radius: 999rpx;
  background: #fff4ef;
  border: 2rpx solid #ffd8c9;
  transition: all 0.2s ease;
}

.patient-action-icon {
  width: 24rpx;
  height: 24rpx;
}

.patient-action-text {
  font-size: 22rpx;
  color: #e85d2a;
  font-weight: 600;
}

.patient-edit-arrow {
  width: 18rpx;
  height: 18rpx;
  opacity: 0.55;
  transform: rotate(90deg);
  transition: opacity 0.2s ease;
}

.patient-edit-trigger:active .patient-action-chip {
  transform: scale(0.97);
}

/* 班组信息 */
.team-info-section { margin-top: 20rpx; padding-top: 20rpx; border-top: 2rpx solid #f3f4f6; }
.team-tag { color: #7c3aed !important; font-weight: 600; }

/* 经手记录时间轴 */
.period-timeline { padding-left: 30rpx; position: relative; }
.pt-item { position: relative; margin-bottom: 4rpx; }
.pt-dot { position: absolute; left: -30rpx; top: 8rpx; width: 16rpx; height: 16rpx; border-radius: 50%; background: #d1d5db; z-index: 2; }
.pt-dot-active { background: #22c55e; box-shadow: 0 0 0 4rpx rgba(34,197,94,0.2); }
.pt-line { position: absolute; left: -23rpx; top: 28rpx; bottom: -8rpx; width: 3rpx; background: #e5e7eb; z-index: 1; }
.pt-content { padding: 4rpx 0 16rpx 8rpx; }
.pt-header { display: flex; align-items: center; gap: 8rpx; }
.pt-nurse { font-size: 26rpx; font-weight: 600; color: #1f2937; }
.pt-badge { font-size: 18rpx; padding: 2rpx 10rpx; border-radius: 16rpx; }
.pt-active { background: #dcfce7; color: #16a34a; }
.pt-done { background: #f3f4f6; color: #9ca3af; }
.pt-time { display: block; font-size: 22rpx; color: #6b7280; margin-top: 4rpx; }
.pt-condition { display: block; font-size: 22rpx; color: #9ca3af; margin-top: 2rpx; }

/* 护工信息 — 嵌入订单信息卡片底部 */
.nurse-section {
  margin-top: 20rpx;
  padding-top: 20rpx;
  border-top: 2rpx solid #f3f4f6;
}

.nurse-row {
  display: flex;
  align-items: center;
  gap: 20rpx;
}

.nurse-avatar {
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #FF6B35, #e85d2a);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.nurse-avatar-text {
  font-size: 36rpx;
  color: #fff;
  font-weight: bold;
}

.nurse-info {
  flex: 1;
}

.nurse-name {
  display: block;
  font-size: 30rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 6rpx;
}

.nurse-phone {
  font-size: 26rpx;
  color: #999;
}

.nurse-action {
  display: flex;
  align-items: center;
  gap: 8rpx;
  flex-shrink: 0;
}

.nurse-action-text {
  font-size: 24rpx;
  color: #FF6B35;
}

.nurse-arrow {
  width: 24rpx;
  height: 24rpx;
  opacity: 0.5;
}

.nurse-section:active {
  background: #fafafa;
  border-radius: 12rpx;
}

/* 服务日志 */
.log-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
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
  margin-top: 16rpx;
}

.log-item {
  padding: 16rpx;
  background: #f9fafb;
  border-radius: 12rpx;
}

.log-item:active { background: #f3f4f6; }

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

.log-body {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.log-content {
  font-size: 24rpx;
  color: #6b7280;
  line-height: 1.6;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.log-arrow {
  width: 28rpx;
  height: 28rpx;
  flex-shrink: 0;
  opacity: 0.35;
  margin-left: 12rpx;
}

/* 评价信息 */
.review-block {
  padding-bottom: 20rpx;
}

.review-block-border {
  margin-top: 20rpx;
  padding-top: 20rpx;
  border-top: 2rpx solid #f3f4f6;
}

.review-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12rpx;
}

.review-type-row {
  display: flex;
  align-items: center;
  gap: 8rpx;
}

.review-type-tag {
  font-size: 20rpx;
  padding: 2rpx 12rpx;
  border-radius: 6rpx;
  background: #fff7ed;
  color: #ea580c;
  font-weight: 600;
}

.review-stars {
  display: flex;
  gap: 2rpx;
}

.review-star-wrap {
  position: relative;
  width: 28rpx;
  height: 28rpx;
}

.review-star-half {
  position: absolute;
  top: 0;
  height: 100%;
  overflow: hidden;
}

.review-star-half-l {
  left: 0;
  width: 50%;
}

.review-star-half-r {
  right: 0;
  width: 50%;
}

.review-star-half-r .review-star-c {
  margin-left: -100%;
}

.review-star-c {
  font-size: 28rpx;
  color: #e0e0e0;
  display: block;
  width: 28rpx;
  line-height: 1;
}

.review-star-c.active {
  color: #faad14;
}

.review-rating-label {
  font-size: 22rpx;
  color: #FF6B35;
  font-weight: 600;
  margin-left: 4rpx;
}

.review-time {
  font-size: 22rpx;
  color: #9ca3af;
}

.review-comment {
  display: block;
  font-size: 26rpx;
  color: #374151;
  line-height: 1.7;
  margin-bottom: 12rpx;
}

.review-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8rpx;
}

.review-tag {
  font-size: 22rpx;
  padding: 6rpx 16rpx;
  background: #f3f4f6;
  color: #6b7280;
  border-radius: 6rpx;
}

/* 底部操作栏 */
.bottom-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 20rpx 32rpx;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  background: #fff;
  box-shadow: 0 -2rpx 12rpx rgba(0, 0, 0, 0.08);
  display: flex;
  gap: 16rpx;
  align-items: center;
}

.btn-home {
  flex: 1;
  padding: 26rpx;
  background: #f5f5f5;
  color: #333;
  border-radius: 12rpx;
  font-size: 30rpx;
  font-weight: 500;
  text-align: center;
}

.btn-primary {
  flex: 1;
  background: linear-gradient(135deg, #FF6B35, #e85d2a);
  color: #fff;
  text-align: center;
  padding: 26rpx;
  border-radius: 12rpx;
  font-size: 30rpx;
  font-weight: bold;
}

.btn-append {
  flex: 1;
  background: #fff;
  border: 2rpx solid #FF6B35;
  color: #FF6B35;
  text-align: center;
  padding: 26rpx;
  border-radius: 12rpx;
  font-size: 30rpx;
  font-weight: 600;
}

.btn-reviewed {
  flex: 1;
  background: #f3f4f6;
  color: #9ca3af;
  text-align: center;
  padding: 26rpx;
  border-radius: 12rpx;
  font-size: 30rpx;
  font-weight: 500;
}

.btn-cancel {
  font-size: 24rpx;
  color: #bbb;
  white-space: nowrap;
  padding: 10rpx 0;
}

.loading-page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
}

.loading-text {
  font-size: 28rpx;
  color: #999;
}
</style>
