<template>
  <view class="page">
    <!-- 顶部搜索栏 -->
    <view class="search-bar">
      <view class="search-wrap">
        <text class="search-icon-text">🔍</text>
        <input
          v-model="searchKeyword"
          class="search-input"
          placeholder="搜索服务 / 医院 / 患者"
          placeholder-class="search-placeholder"
        />
      </view>
    </view>

    <!-- Tab 栏 -->
    <view class="tabs">
      <view
        v-for="tab in tabs"
        :key="tab.key"
        class="tab"
        :class="{ active: currentTab === tab.key }"
        @click="currentTab = tab.key"
      >
        {{ tab.label }}
      </view>
    </view>

    <!-- 订单列表 -->
    <scroll-view scroll-y class="order-list">
      <view v-if="loading" class="loading-state">
        <text class="loading-text">加载中...</text>
      </view>
      <view v-else-if="filteredOrders.length === 0" class="empty-state">
        <text class="empty-icon">📋</text>
        <text class="empty-text">暂无订单</text>
        <text class="empty-sub">去首页预约护理服务吧</text>
        <view class="btn-go-home" @click="goHome">去预约</view>
      </view>
      <view v-else>
        <view
          v-for="order in filteredOrders"
          :key="order.id"
          class="order-card"
        >
          <!-- 卡片头部：套餐名 + 状态 + 日期 -->
          <view class="card-header">
            <view class="header-left">
              <text class="package-name">{{ order.serviceName || order.packageName }}</text>
              <view class="status-badge" :class="order.status" v-if="order.status === 'PENDING_PAY'">待支付</view>
              <view class="status-badge in-service" v-else-if="order.status === 'IN_SERVICE'">服务中</view>
              <view class="status-badge completed" v-else-if="order.status === 'COMPLETED'">已完成</view>
              <view class="status-badge cancelled" v-else-if="order.status === 'CANCELLED'">已取消</view>
            </view>
            <text class="order-date">{{ formatDate(order.startDate || order.createdAt) }}</text>
          </view>

          <!-- 卡片内容 -->
          <view class="card-body">
            <view class="info-row">
              <text class="info-label">被照护人：</text>
              <text class="info-value right">{{ order.patientName || order.userName || '—' }}</text>
            </view>
            <view class="info-row">
              <text class="info-label">地点：</text>
              <text class="info-value right">{{ order.hospitalName }}{{ order.dept ? ' ' + order.dept : '' }}</text>
            </view>
            <view class="info-row">
              <text class="info-label">总价：</text>
              <text class="info-price">¥{{ order.totalPrice }}</text>
            </view>
          </view>

          <!-- 卡片底部操作 -->
          <view class="card-footer">
            <text class="more-btn">···</text>
            <view class="footer-actions">
              <view v-if="order.status === 'PENDING_PAY'" class="btn-pay" @click="payOrder(order.id)">去支付</view>
              <view class="btn-detail" @click="viewDetail(order.id)">详情</view>
              <view v-if="order.status === 'IN_SERVICE'" class="btn-log" @click="viewServiceLog(order.id)">查看服务日志</view>
            </view>
          </view>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { get } from '../../utils/request.js'

const currentTab = ref('all')
const searchKeyword = ref('')
const orders = ref([])
const loading = ref(false)

const tabs = [
  { key: 'all', label: '全部' },
  { key: 'PENDING', label: '待支付/确认' },
  { key: 'IN_SERVICE', label: '进行中' },
  { key: 'COMPLETED', label: '已完成' }
]

onShow(() => {
  loadOrders()
})

const loadOrders = async () => {
  loading.value = true
  try {
    const res = await get('/api/care/orders/my', {}, { showLoading: false })
    orders.value = Array.isArray(res) ? res : (res?.data || [])
  } catch (e) {
    orders.value = []
  } finally {
    loading.value = false
  }
}

const filteredOrders = computed(() => {
  let result = orders.value

  if (currentTab.value === 'PENDING') {
    result = result.filter(o => o.status === 'PENDING_PAY' || o.status === 'PENDING_ASSIGN')
  } else if (currentTab.value !== 'all') {
    result = result.filter(o => o.status === currentTab.value)
  }

  if (searchKeyword.value) {
    const kw = searchKeyword.value.toLowerCase()
    result = result.filter(o =>
      (o.serviceName || '').toLowerCase().includes(kw) ||
      (o.hospitalName || '').toLowerCase().includes(kw) ||
      (o.patientName || '').toLowerCase().includes(kw)
    )
  }

  return result
})

const formatDate = (dateStr) => {
  if (!dateStr) return ''
  return dateStr.slice(0, 10)
}

const viewDetail = (id) => {
  uni.navigateTo({ url: `/pages/patient/order-detail?id=${id}` })
}

const payOrder = (id) => {
  uni.navigateTo({ url: `/pages/patient/payment?orderId=${id}` })
}

const viewServiceLog = (id) => {
  uni.showToast({ title: '服务日志功能开发中', icon: 'none' })
}

const goHome = () => {
  uni.switchTab({ url: '/pages/patient/index' })
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: #f7f7f7;
  display: flex;
  flex-direction: column;
}

/* 搜索栏 */
.search-bar {
  background: #fff;
  padding: 20rpx 24rpx;
}

.search-wrap {
  display: flex;
  align-items: center;
  background: #f5f5f5;
  border-radius: 40rpx;
  padding: 0 24rpx;
  height: 72rpx;
}

.search-icon-text {
  font-size: 28rpx;
  margin-right: 12rpx;
  color: #999;
}

.search-input {
  flex: 1;
  font-size: 28rpx;
  color: #333;
  background: transparent;
}

.search-placeholder {
  color: #bbb;
  font-size: 28rpx;
}

/* Tab 栏 */
.tabs {
  display: flex;
  background: #fff;
  border-bottom: 2rpx solid #f0f0f0;
}

.tab {
  flex: 1;
  text-align: center;
  padding: 24rpx 0;
  font-size: 26rpx;
  color: #666;
  position: relative;
}

.tab.active {
  color: #FF6B35;
  font-weight: bold;
}

.tab.active::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 48rpx;
  height: 4rpx;
  background: #FF6B35;
  border-radius: 2rpx;
}

/* 订单列表 */
.order-list {
  flex: 1;
  padding: 16rpx 24rpx;
}

.loading-state {
  padding: 120rpx 0;
  text-align: center;
}

.loading-text {
  font-size: 28rpx;
  color: #bbb;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 120rpx 40rpx;
}

.empty-icon {
  font-size: 100rpx;
  margin-bottom: 24rpx;
}

.empty-text {
  font-size: 32rpx;
  color: #333;
  font-weight: bold;
  margin-bottom: 12rpx;
}

.empty-sub {
  font-size: 26rpx;
  color: #999;
  margin-bottom: 40rpx;
}

.btn-go-home {
  padding: 20rpx 60rpx;
  background: #FF6B35;
  color: #fff;
  border-radius: 50rpx;
  font-size: 28rpx;
}

/* 订单卡片 */
.order-card {
  background: #fff;
  border-radius: 16rpx;
  margin-bottom: 20rpx;
  overflow: hidden;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.05);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 28rpx 28rpx 16rpx;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.package-name {
  font-size: 32rpx;
  font-weight: bold;
  color: #222;
}

.status-badge {
  padding: 4rpx 14rpx;
  border-radius: 6rpx;
  font-size: 22rpx;
}

.status-badge.PENDING_PAY {
  background: #fff0eb;
  color: #FF6B35;
  border: 2rpx solid #FF6B35;
}

.status-badge.in-service {
  background: #e8f8f0;
  color: #2ecc71;
  border: 2rpx solid #2ecc71;
}

.status-badge.completed {
  background: #f5f5f5;
  color: #999;
}

.status-badge.cancelled {
  background: #f5f5f5;
  color: #bbb;
}

.order-date {
  font-size: 26rpx;
  color: #999;
}

.card-body {
  padding: 0 28rpx 20rpx;
  border-bottom: 2rpx solid #f9f9f9;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10rpx 0;
}

.info-label {
  font-size: 28rpx;
  color: #666;
}

.info-value {
  font-size: 28rpx;
  color: #333;
}

.info-value.right {
  text-align: right;
  flex: 1;
}

.info-price {
  font-size: 32rpx;
  font-weight: bold;
  color: #222;
}

/* 卡片底部操作 */
.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20rpx 28rpx;
}

.more-btn {
  font-size: 32rpx;
  color: #ccc;
  letter-spacing: 2rpx;
}

.footer-actions {
  display: flex;
  gap: 16rpx;
  align-items: center;
}

.btn-pay {
  padding: 14rpx 36rpx;
  background: #FF6B35;
  color: #fff;
  border-radius: 50rpx;
  font-size: 26rpx;
  font-weight: bold;
}

.btn-detail {
  padding: 14rpx 36rpx;
  background: #fff;
  color: #333;
  border-radius: 50rpx;
  font-size: 26rpx;
  border: 2rpx solid #e0e0e0;
}

.btn-log {
  padding: 14rpx 36rpx;
  background: #FF6B35;
  color: #fff;
  border-radius: 50rpx;
  font-size: 26rpx;
  font-weight: bold;
}
</style>
