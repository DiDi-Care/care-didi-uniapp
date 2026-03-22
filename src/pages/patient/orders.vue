<template>
  <view class="container">
    <!-- 顶部搜索框 -->
    <view class="search-bar">
      <view class="search-wrap">
        <text class="search-icon">🔍</text>
        <input
          v-model="searchKeyword"
          class="search-input"
          placeholder="搜索服务 / 医院 / 科室 / 被照护人"
          placeholder-class="search-placeholder"
        />
        <text v-if="searchKeyword" class="search-clear" @click="searchKeyword = ''">✕</text>
      </view>
    </view>

    <!-- Tab 状态选择 -->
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
      <view v-if="loading" class="empty-state">
        <text class="empty-text">加载中...</text>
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
          <!-- 第一行：服务名 + 状态标签（紧贴右边） -->
          <view class="card-top">
            <view class="card-top-left">
              <text class="service-name">{{ order.serviceName || order.packageName || '—' }}</text>
              <view class="order-status" :class="order.status">{{ getStatusText(order.status) }}</view>
            </view>
          </view>

          <!-- 中部信息 -->
          <view class="order-info">
            <text class="hospital">{{ order.hospitalName }}{{ order.dept ? ' · ' + order.dept : '' }}</text>
            <view class="info-row-inline">
              <text class="label">被照护人：</text>
              <text class="value">{{ order.patientName || order.userName || '—' }}</text>
            </view>
            <text class="time">{{ formatDate(order.startDate || order.createdAt) }}</text>
          </view>

          <!-- 底部：价格 + 操作按钮 -->
          <view class="order-footer">
            <text class="price">¥{{ order.totalPrice }}</text>
            <view class="footer-actions">
              <button
                v-if="order.status === 'PENDING_PAY'"
                class="btn-pay"
                @click.stop="payOrder(order.id)"
              >去支付</button>
              <button
                v-if="order.status === 'IN_SERVICE'"
                class="btn-log"
                @click.stop="viewServiceLog(order.id)"
              >服务日志</button>
              <button class="btn-detail" @click.stop="viewDetail(order.id)">详情</button>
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
  { key: 'PENDING', label: '待支付/待服务' },
  { key: 'IN_SERVICE', label: '服务中' },
  { key: 'COMPLETED', label: '已完成' }
]

onShow(() => {
  // 读取跳转时指定的 tab
  const initTab = uni.getStorageSync('ordersInitTab')
  if (initTab) {
    currentTab.value = initTab
    uni.removeStorageSync('ordersInitTab')
  }
  loadOrders()
})

const loadOrders = async () => {
  loading.value = true
  try {
    const userInfo = (() => {
      try { return JSON.parse(uni.getStorageSync('userInfo') || '{}') } catch { return {} }
    })()
    const patientId = userInfo.id || userInfo.patientId || ''
    const params = patientId ? { patientId } : {}
    const res = await get('/api/care/orders', params, { showLoading: false })
    const list = Array.isArray(res) ? res : (res?.data || [])
    // 按创建时间降序排列
    orders.value = list.sort((a, b) => {
      const ta = new Date(a.createdAt || 0).getTime()
      const tb = new Date(b.createdAt || 0).getTime()
      return tb - ta
    })
  } catch (e) {
    orders.value = []
  } finally {
    loading.value = false
  }
}

const filteredOrders = computed(() => {
  let result = orders.value

  if (currentTab.value === 'PENDING') {
    // 待支付/待服务
    result = result.filter(o =>
      o.status === 'PENDING_PAY' ||
      o.status === 'PENDING_ASSIGN' ||
      o.status === 'WAITING_NURSE_ACCEPT' ||
      o.status === 'PENDING_SERVICE'
    )
  } else if (currentTab.value !== 'all') {
    result = result.filter(o => o.status === currentTab.value)
  }

  const kw = searchKeyword.value.trim().toLowerCase()
  if (kw) {
    result = result.filter(o =>
      (o.serviceName || '').toLowerCase().includes(kw) ||
      (o.packageName || '').toLowerCase().includes(kw) ||
      (o.hospitalName || '').toLowerCase().includes(kw) ||
      (o.dept || '').toLowerCase().includes(kw) ||
      (o.patientName || '').toLowerCase().includes(kw) ||
      (o.userName || '').toLowerCase().includes(kw)
    )
  }

  return result
})

const getStatusText = (status) => {
  const map = {
    PENDING_PAY: '待支付',
    PENDING_ASSIGN: '待分配',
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
.container {
  min-height: 100vh;
  background-color: #f5f5f5;
  display: flex;
  flex-direction: column;
}

/* 搜索框 */
.search-bar {
  background: #ffffff;
  padding: 20rpx 24rpx;
}

.search-wrap {
  display: flex;
  align-items: center;
  background: #f5f5f5;
  border-radius: 12rpx;
  padding: 0 24rpx;
  height: 72rpx;
}

.search-icon {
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

.search-clear {
  font-size: 28rpx;
  color: #999;
  padding-left: 12rpx;
}

/* Tab 栏 — 连体分段控件 */
.tabs {
  display: flex;
  background-color: #ffffff;
  padding: 16rpx 24rpx;
  border-bottom: 2rpx solid #f0f0f0;
}

.tab {
  flex: 1;
  text-align: center;
  padding: 14rpx 0;
  font-size: 24rpx;
  color: #333333;
  background: #f5f5f5;
  border-top: 2rpx solid #e0e0e0;
  border-bottom: 2rpx solid #e0e0e0;
  border-right: 2rpx solid #e0e0e0;
  border-left: none;
}

.tab:first-child {
  border-left: 2rpx solid #e0e0e0;
  border-radius: 8rpx 0 0 8rpx;
}

.tab:last-child {
  border-radius: 0 8rpx 8rpx 0;
}

.tab.active {
  color: #ffffff;
  background: #FF6B35;
  border-color: #FF6B35;
  font-weight: bold;
}

/* 订单列表 */
.order-list {
  flex: 1;
  padding: 16rpx 24rpx;
}

/* 空状态 */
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
  border-radius: 12rpx;
  font-size: 28rpx;
}

/* 订单卡片 */
.order-card {
  background-color: #ffffff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 16rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.05);
}

/* 第一行：服务名 + 状态 */
.card-top {
  margin-bottom: 16rpx;
}

.card-top-left {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12rpx;
}

.service-name {
  font-size: 30rpx;
  font-weight: bold;
  color: #222222;
}

/* 状态标签 — 各状态不同颜色 */
.order-status {
  padding: 4rpx 14rpx;
  border-radius: 6rpx;
  font-size: 22rpx;
  white-space: nowrap;
  flex-shrink: 0;
}

.order-status.PENDING_PAY {
  background-color: #fff0eb;
  color: #FF6B35;
  border: 2rpx solid #FF6B35;
}

.order-status.PENDING_ASSIGN {
  background-color: #fffbe6;
  color: #faad14;
  border: 2rpx solid #faad14;
}

.order-status.WAITING_NURSE_ACCEPT {
  background-color: #e6f7ff;
  color: #1890ff;
  border: 2rpx solid #1890ff;
}

.order-status.PENDING_SERVICE {
  background-color: #f0f5ff;
  color: #2f54eb;
  border: 2rpx solid #2f54eb;
}

.order-status.IN_SERVICE {
  background-color: #e8f8f0;
  color: #52c41a;
  border: 2rpx solid #52c41a;
}

.order-status.COMPLETED {
  background-color: #f5f5f5;
  color: #888888;
  border: 2rpx solid #d9d9d9;
}

.order-status.CANCELLED_USER_UNREFUNDED {
  background-color: #fff1f0;
  color: #ff4d4f;
  border: 2rpx solid #ff4d4f;
}

.order-status.CANCELLED_USER_REFUNDED {
  background-color: #f9f0ff;
  color: #722ed1;
  border: 2rpx solid #722ed1;
}

.order-status.CANCELLED_NURSE {
  background-color: #fff2e8;
  color: #fa541c;
  border: 2rpx solid #fa541c;
}

/* 卡片中部 */
.order-info {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
  margin-bottom: 20rpx;
  padding-bottom: 20rpx;
  border-bottom: 2rpx solid #f5f5f5;
}

.hospital {
  font-size: 28rpx;
  color: #555555;
}

.info-row-inline {
  display: flex;
  align-items: center;
}

.label {
  font-size: 26rpx;
  color: #999999;
}

.value {
  font-size: 26rpx;
  color: #555555;
}

.time {
  font-size: 24rpx;
  color: #999999;
}

/* 卡片底部 */
.order-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.price {
  font-size: 36rpx;
  font-weight: bold;
  color: #FF6B35;
}

.footer-actions {
  display: flex;
  gap: 16rpx;
  align-items: center;
}

.btn-pay {
  padding: 12rpx 32rpx;
  background-color: #FF6B35;
  color: #ffffff;
  border: none;
  border-radius: 8rpx;
  font-size: 26rpx;
  font-weight: bold;
  line-height: 1.5;
}

.btn-log {
  padding: 12rpx 32rpx;
  background-color: #ffffff;
  color: #52c41a;
  border: 2rpx solid #52c41a;
  border-radius: 8rpx;
  font-size: 26rpx;
  line-height: 1.5;
}

.btn-detail {
  padding: 12rpx 32rpx;
  background-color: #ffffff;
  color: #666666;
  border: 2rpx solid #e0e0e0;
  border-radius: 8rpx;
  font-size: 26rpx;
  line-height: 1.5;
}
</style>
