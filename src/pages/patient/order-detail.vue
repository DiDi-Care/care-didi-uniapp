<template>
  <view class="container" v-if="order">
    <!-- 状态区 -->
    <view class="status-banner" :class="order.status">
      <text class="status-icon">{{ getStatusIcon(order.status) }}</text>
      <text class="status-text">{{ getStatusText(order.status) }}</text>
    </view>

    <!-- 订单信息 -->
    <view class="card">
      <text class="card-title">订单信息</text>
      <view class="info-item">
        <text class="info-label">订单编号</text>
        <text class="info-value">{{ order.orderNo }}</text>
      </view>
      <view class="info-item">
        <text class="info-label">医院</text>
        <text class="info-value">{{ order.hospitalName }}</text>
      </view>
      <view class="info-item">
        <text class="info-label">服务套餐</text>
        <text class="info-value">{{ order.serviceName }}</text>
      </view>
      <view class="info-item">
        <text class="info-label">开始时间</text>
        <text class="info-value">{{ formatDate(order.startDate) }}</text>
      </view>
      <view class="info-item" v-if="order.endDate">
        <text class="info-label">结束时间</text>
        <text class="info-value">{{ formatDate(order.endDate) }}</text>
      </view>
    </view>

    <!-- 护工信息 -->
    <view class="card" v-if="order.nurseName">
      <text class="card-title">护工信息</text>
      <view class="nurse-row">
        <view class="nurse-avatar">
          <text class="nurse-avatar-text">{{ order.nurseName[0] }}</text>
        </view>
        <view class="nurse-info">
          <text class="nurse-name">{{ order.nurseName }}</text>
          <text class="nurse-phone">{{ order.nursePhone || '联系护工' }}</text>
        </view>
        <view class="btn-contact" @click="showComingSoon('联系护工')">联系</view>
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

    <!-- 底部操作 -->
    <view class="bottom-bar">
      <view class="btn-home" @click="goHome">返回首页</view>
      <view v-if="order.status === 'PENDING_PAY'" class="btn-primary" @click="payOrder">去支付</view>
      <view v-if="order.status === 'COMPLETED'" class="btn-primary" @click="reviewOrder">评价服务</view>
      <view v-if="order.status === 'PENDING_PAY' || order.status === 'PENDING_ASSIGN' || order.status === 'WAITING_NURSE_ACCEPT' || order.status === 'PENDING_SERVICE'" class="btn-cancel" @click="cancelOrder">取消订单</view>
    </view>
  </view>

  <view v-else class="loading-page">
    <text class="loading-text">{{ loadError || '加载中...' }}</text>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { get, patch } from '../../utils/request.js'

const order = ref(null)
const loadError = ref('')
let orderId = null

onLoad((options) => {
  orderId = options.id
  if (orderId) loadOrder()
  else loadError.value = '参数错误'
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

const payOrder = () => {
  uni.navigateTo({ url: `/pages/patient/payment?orderId=${orderId}` })
}

const reviewOrder = () => {
  uni.navigateTo({ url: `/pages/patient/review?orderId=${orderId}` })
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

const showComingSoon = (label) => {
  uni.showToast({ title: `${label} 功能开发中`, icon: 'none' })
}

const getStatusText = (status) => {
  const map = {
    PENDING_PAY: '待支付',
    PENDING_ASSIGN: '待派单',
    WAITING_NURSE_ACCEPT: '护工待接单',
    PENDING_SERVICE: '待服务',
    IN_SERVICE: '服务中',
    COMPLETED: '已完成',
    CANCELLED_USER_UNREFUNDED: '用户取消(待退款)',
    CANCELLED_USER_REFUNDED: '用户取消(已退款)',
    CANCELLED_NURSE: '护工取消'
  }
  return map[status] || status
}

const formatDate = (dateStr) => {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return dateStr
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const getStatusIcon = (status) => {
  const map = {
    PENDING_PAY: '💳',
    PENDING_ASSIGN: '⏳',
    WAITING_NURSE_ACCEPT: '🧑‍⚕️',
    PENDING_SERVICE: '🕒',
    IN_SERVICE: '🏥',
    COMPLETED: '🎉',
    CANCELLED_USER_UNREFUNDED: '❌',
    CANCELLED_USER_REFUNDED: '💸',
    CANCELLED_NURSE: '↩️'
  }
  return map[status] || '📋'
}
</script>

<style scoped>
.container {
  min-height: 100vh;
  background: #f5f7fa;
  padding-bottom: 160rpx;
}

.status-banner {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 48rpx 32rpx;
  background: linear-gradient(135deg, #FF6B35, #e85d2a);
}

.status-banner.COMPLETED { background: linear-gradient(135deg, #52c41a, #389e0d); }
.status-banner.CANCELLED { background: linear-gradient(135deg, #999, #666); }
.status-banner.IN_SERVICE { background: linear-gradient(135deg, #1890ff, #096dd9); }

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
  border-radius: 16rpx;
  padding: 28rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.05);
}

.card-title {
  display: block;
  font-size: 30rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 20rpx;
  padding-bottom: 16rpx;
  border-bottom: 2rpx solid #f5f5f5;
}

.info-item {
  display: flex;
  padding: 14rpx 0;
  border-bottom: 2rpx solid #f5f5f5;
}

.info-item:last-child { border-bottom: none; }

.info-label {
  font-size: 28rpx;
  color: #999;
  width: 160rpx;
  flex-shrink: 0;
}

.info-value {
  font-size: 28rpx;
  color: #333;
  flex: 1;
}

.info-value.price {
  font-size: 36rpx;
  font-weight: bold;
  color: #f5222d;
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

.btn-contact {
  padding: 14rpx 28rpx;
  background: #f0f2ff;
  color: #FF6B35;
  border-radius: 8rpx;
  font-size: 26rpx;
}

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
