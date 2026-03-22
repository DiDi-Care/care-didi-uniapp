<template>
  <view class="assigned-page">
    <!-- 筛选栏 -->
    <view class="filter-bar">
      <view class="status-tabs">
        <text :class="['tab', statusFilter === 'WAITING_NURSE_ACCEPT' && 'active']" @click="setFilter('WAITING_NURSE_ACCEPT')">待接单</text>
        <text :class="['tab', statusFilter === 'PENDING_SERVICE' && 'active']" @click="setFilter('PENDING_SERVICE')">待服务</text>
        <text :class="['tab', statusFilter === 'IN_SERVICE' && 'active']" @click="setFilter('IN_SERVICE')">服务中</text>
        <text :class="['tab', statusFilter === 'CANCELLED' && 'active']" @click="setFilter('CANCELLED')">已取消</text>
        <text :class="['tab', statusFilter === 'ALL' && 'active']" @click="setFilter('ALL')">全部</text>
      </view>
    </view>

    <!-- 订单列表 -->
    <scroll-view scroll-y class="order-scroll">
      <view v-if="loading" class="loading-state">
        <text class="loading-text">加载中...</text>
      </view>
      <view v-else-if="filteredOrders.length === 0" class="empty-state">
        <text class="empty-icon-text">✅</text>
        <text class="empty-text">暂无{{ statusFilter === 'ALL' ? '' : statusLabel }}订单</text>
      </view>
      <view v-else class="order-list">
        <view class="order-card" v-for="order in filteredOrders" :key="order.id">
          <view class="order-header">
            <text class="order-no">{{ order.orderNo || '---' }}</text>
            <text :class="['status-tag', getStatusTagClass(order.status)]">
              {{ getStatusText(order.status) }}
            </text>
          </view>

          <view class="order-body">
            <view class="info-row">
              <text class="info-label">患者</text>
              <text class="info-value">{{ order.patientName || '未知' }}</text>
            </view>
            <view class="info-row">
              <text class="info-label">医院</text>
              <text class="info-value">{{ order.hospitalName || '未知' }}</text>
            </view>
            <view class="info-row">
              <text class="info-label">科室</text>
              <text class="info-value">{{ order.departmentName || '' }} {{ order.bedNumber ? order.bedNumber + '床' : '' }}</text>
            </view>
            <view class="info-row nurse-row">
              <text class="info-label">护工</text>
              <view class="nurse-info">
                <text class="nurse-name">{{ order.nurseName || '未分配' }}</text>
                <text class="nurse-phone" v-if="order.nursePhone">{{ order.nursePhone }}</text>
              </view>
            </view>
            <view class="info-row">
              <text class="info-label">服务</text>
              <text class="info-value">{{ order.serviceName || '陪护服务' }}</text>
            </view>
            <view class="info-row">
              <text class="info-label">金额</text>
              <text class="info-value price">¥{{ order.totalPrice || 0 }}</text>
            </view>
          </view>

          <view class="order-footer">
            <text class="assign-time">派单于 {{ formatDateTime(order.assignedAt) }}</text>
            <view class="footer-actions">
              <text class="action-link" @click="callNurse(order)" v-if="order.nursePhone">联系护工</text>
            </view>
          </view>
        </view>
      </view>
      <view v-if="filteredOrders.length > 0" class="list-footer">
        <text class="footer-text">共 {{ filteredOrders.length }} 条记录</text>
      </view>
    </scroll-view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { get } from '../../utils/request.js'

const orders = ref([])
const statusFilter = ref('WAITING_NURSE_ACCEPT')
const loading = ref(true)

const statusLabel = computed(() => {
  return statusFilter.value === 'WAITING_NURSE_ACCEPT'
    ? '待接单'
    : statusFilter.value === 'PENDING_SERVICE'
      ? '待服务'
      : statusFilter.value === 'IN_SERVICE'
        ? '服务中'
        : '已取消'
})

const CANCELLED_STATUSES = ['CANCELLED_USER_UNREFUNDED', 'CANCELLED_USER_REFUNDED', 'CANCELLED_NURSE']

const filteredOrders = computed(() => {
  if (statusFilter.value === 'ALL') return orders.value
  if (statusFilter.value === 'CANCELLED') {
    return orders.value.filter(o => CANCELLED_STATUSES.includes(o.status))
  }
  return orders.value.filter(o => o.status === statusFilter.value)
})

onMounted(() => {
  loadOrders()
})

const loadOrders = async () => {
  loading.value = true
  try {
    // 获取派单后相关状态 + 取消状态，避免状态扩展后页面不显示
    const [waitingRes, pendingServiceRes, inServiceRes, cancelledUnrefundedRes, cancelledRefundedRes, cancelledNurseRes] = await Promise.all([
      get('/api/care/orders', { status: 'WAITING_NURSE_ACCEPT' }, { showLoading: false, showError: false }).catch(() => []),
      get('/api/care/orders', { status: 'PENDING_SERVICE' }, { showLoading: false, showError: false }).catch(() => []),
      get('/api/care/orders', { status: 'IN_SERVICE' }, { showLoading: false, showError: false }).catch(() => []),
      get('/api/care/orders', { status: 'CANCELLED_USER_UNREFUNDED' }, { showLoading: false, showError: false }).catch(() => []),
      get('/api/care/orders', { status: 'CANCELLED_USER_REFUNDED' }, { showLoading: false, showError: false }).catch(() => []),
      get('/api/care/orders', { status: 'CANCELLED_NURSE' }, { showLoading: false, showError: false }).catch(() => [])
    ])
    const all = []
    if (Array.isArray(waitingRes)) all.push(...waitingRes)
    if (Array.isArray(pendingServiceRes)) all.push(...pendingServiceRes)
    if (Array.isArray(inServiceRes)) all.push(...inServiceRes)
    if (Array.isArray(cancelledUnrefundedRes)) all.push(...cancelledUnrefundedRes)
    if (Array.isArray(cancelledRefundedRes)) all.push(...cancelledRefundedRes)
    if (Array.isArray(cancelledNurseRes)) all.push(...cancelledNurseRes)

    // 去重并按时间倒序
    const dedup = Object.values(all.reduce((acc, item) => {
      if (item && item.id) acc[item.id] = item
      return acc
    }, {}))

    dedup.sort((a, b) => new Date(b.assignedAt || b.createdAt || 0) - new Date(a.assignedAt || a.createdAt || 0))
    orders.value = dedup
  } catch (e) {
    console.error('加载订单失败:', e)
  } finally {
    loading.value = false
  }
}

const setFilter = (status) => {
  statusFilter.value = status
}

const getStatusText = (status) => {
  const map = {
    WAITING_NURSE_ACCEPT: '待接单',
    PENDING_SERVICE: '待服务',
    IN_SERVICE: '服务中',
    CANCELLED_USER_UNREFUNDED: '用户取消(待退款)',
    CANCELLED_USER_REFUNDED: '用户取消(已退款)',
    CANCELLED_NURSE: '护工取消'
  }
  return map[status] || status || '未知状态'
}

const getStatusTagClass = (status) => {
  if (status === 'WAITING_NURSE_ACCEPT') return 'assigned'
  if (status === 'PENDING_SERVICE') return 'pending-service'
  if (status === 'IN_SERVICE') return 'in-service'
  if (status === 'CANCELLED_USER_UNREFUNDED' || status === 'CANCELLED_NURSE') return 'cancelled'
  if (status === 'CANCELLED_USER_REFUNDED') return 'cancelled-refunded'
  return 'in-service'
}

const callNurse = (order) => {
  uni.makePhoneCall({
    phoneNumber: order.nursePhone,
    fail: () => {
      uni.showToast({ title: order.nursePhone, icon: 'none' })
    }
  })
}

const formatDateTime = (dateStr) => {
  if (!dateStr) return '--'
  const d = new Date(dateStr)
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
</script>

<style scoped>
.assigned-page {
  min-height: 100vh;
  background: #f5f7fa;
}

/* Filter */
.filter-bar {
  padding: 20rpx 30rpx;
  background: #fff;
  border-bottom: 2rpx solid #f0f0f0;
}
.status-tabs { display: flex; flex-wrap: wrap; gap: 12rpx; }
.tab {
  font-size: 24rpx; padding: 10rpx 24rpx;
  border-radius: 30rpx; background: #f5f7fa;
  color: #666;
}
.tab.active {
  background: #11998e; color: #fff;
}

/* Scroll */
.order-scroll { height: calc(100vh - 100rpx); }

/* Order List */
.order-list { padding: 20rpx 30rpx; display: flex; flex-direction: column; gap: 20rpx; }
.order-card {
  background: #fff; border-radius: 16rpx; padding: 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.04);
}

/* Header */
.order-header {
  display: flex; justify-content: space-between; align-items: center;
  margin-bottom: 20rpx; padding-bottom: 16rpx;
  border-bottom: 2rpx solid #f5f5f5;
}
.order-no { font-size: 28rpx; color: #333; font-weight: 600; }
.status-tag {
  font-size: 22rpx; padding: 4rpx 16rpx;
  border-radius: 20rpx;
}
.status-tag.assigned { background: #e6f7ff; color: #1890ff; }
.status-tag.pending-service { background: #f0f5ff; color: #2f54eb; }
.status-tag.in-service { background: #f6ffed; color: #52c41a; }
.status-tag.cancelled { background: #fff1f0; color: #ff4d4f; }
.status-tag.cancelled-refunded { background: #f9f0ff; color: #722ed1; }

/* Body */
.order-body { margin-bottom: 16rpx; }
.info-row { display: flex; margin-bottom: 12rpx; }
.info-label { font-size: 24rpx; color: #999; width: 80rpx; flex-shrink: 0; }
.info-value { font-size: 26rpx; color: #333; flex: 1; }
.info-value.price { color: #11998e; font-weight: bold; }
.nurse-row { align-items: center; }
.nurse-info { display: flex; align-items: center; gap: 16rpx; flex: 1; }
.nurse-name { font-size: 26rpx; color: #333; font-weight: 500; }
.nurse-phone { font-size: 22rpx; color: #1890ff; }

/* Footer */
.order-footer {
  display: flex; justify-content: space-between; align-items: center;
  padding-top: 16rpx; border-top: 2rpx solid #f5f5f5;
}
.assign-time { font-size: 22rpx; color: #bbb; }
.action-link { font-size: 24rpx; color: #11998e; }

/* States */
.loading-state, .empty-state { text-align: center; padding: 120rpx 40rpx; }
.loading-text { font-size: 28rpx; color: #999; }
.empty-icon-text { font-size: 80rpx; display: block; margin-bottom: 20rpx; }
.empty-text { font-size: 28rpx; color: #999; }
.list-footer { text-align: center; padding: 30rpx; }
.footer-text { font-size: 24rpx; color: #ccc; }
</style>
