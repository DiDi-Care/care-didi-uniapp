<template>
  <view class="pending-page">
    <!-- 搜索栏 -->
    <view class="search-bar">
      <view class="search-input-wrap">
        <image class="search-icon-img" src="/static/images/icon-search.png" mode="aspectFit" />
        <input
          class="search-input"
          v-model="searchKey"
          placeholder="搜索患者姓名/订单号"
          @confirm="doSearch"
        />
      </view>
    </view>

    <!-- 订单列表 -->
    <scroll-view scroll-y class="order-scroll" @scrolltolower="loadMore">
      <view v-if="loading && orders.length === 0" class="loading-state">
        <text class="loading-text">加载中...</text>
      </view>
      <view v-else-if="orders.length === 0" class="empty-state">
        <text class="empty-icon-text">📭</text>
        <text class="empty-text">暂无待派订单</text>
        <text class="empty-sub">所有订单已派单完成</text>
      </view>
      <view v-else class="order-list">
        <view class="order-card" v-for="order in orders" :key="order.id">
          <view class="order-header">
            <text class="order-no">{{ order.orderNo || '---' }}</text>
            <view class="order-tags">
              <text class="tag urgent" v-if="order.urgencyLevel === 'urgent'">紧急</text>
              <text class="tag status-pending">待派单</text>
            </view>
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
              <text class="info-value">{{ order.departmentName || '未知' }} {{ order.bedNumber ? order.bedNumber + '床' : '' }}</text>
            </view>
            <view class="info-row">
              <text class="info-label">服务</text>
              <text class="info-value">{{ order.serviceName || '陪护服务' }}</text>
            </view>
            <view class="info-row" v-if="order.startDate || order.endDate">
              <text class="info-label">时间</text>
              <text class="info-value">{{ formatDate(order.startDate) }} ~ {{ formatDate(order.endDate) }}</text>
            </view>
            <view class="info-row">
              <text class="info-label">金额</text>
              <text class="info-value price">¥{{ order.totalPrice || 0 }}</text>
            </view>
          </view>

          <view class="order-footer">
            <text class="create-time">{{ formatDateTime(order.createdAt) }}</text>
            <view class="action-btn" @click="goDispatch(order)">
              <text class="action-text">派单</text>
            </view>
          </view>
        </view>
      </view>
      <view v-if="orders.length > 0" class="list-footer">
        <text class="footer-text">共 {{ orders.length }} 条待派订单</text>
      </view>
    </scroll-view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { get } from '../../utils/request.js'

const orders = ref([])
const searchKey = ref('')
const loading = ref(true)

onMounted(() => {
  loadOrders()
})

// 支持从 dispatch 页面返回后刷新
uni.$on('dispatch-success', () => {
  loadOrders()
})

const loadOrders = async () => {
  loading.value = true
  try {
    const params = searchKey.value ? { q: searchKey.value } : null
    const res = await get('/api/care/dispatch/pending-orders', params, { showLoading: false, showError: false })
    if (Array.isArray(res)) {
      orders.value = res
    }
  } catch (e) {
    console.error('加载待派订单失败:', e)
  } finally {
    loading.value = false
  }
}

const doSearch = () => {
  loadOrders()
}

const loadMore = () => {
  // 后端暂不支持分页
}

const goDispatch = (order) => {
  uni.navigateTo({ url: `/pages/manager/dispatch?orderId=${order.id}` })
}

const formatDate = (dateStr) => {
  if (!dateStr) return '--'
  const d = new Date(dateStr)
  return `${d.getMonth() + 1}/${d.getDate()}`
}

const formatDateTime = (dateStr) => {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
</script>

<style scoped>
.pending-page {
  min-height: 100vh;
  background: #f5f7fa;
}

/* Search */
.search-bar {
  padding: 20rpx 30rpx;
  background: #fff;
  border-bottom: 2rpx solid #f0f0f0;
}
.search-input-wrap {
  display: flex; align-items: center; gap: 12rpx;
  background: #f5f7fa; border-radius: 40rpx;
  padding: 16rpx 24rpx;
}
.search-icon-img { width: 32rpx; height: 32rpx; flex-shrink: 0; opacity: 0.45; }
.search-input { flex: 1; font-size: 28rpx; }

/* Scroll */
.order-scroll { height: calc(100vh - 120rpx); }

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
.order-tags { display: flex; gap: 12rpx; }
.tag {
  font-size: 20rpx; padding: 4rpx 14rpx;
  border-radius: 20rpx;
}
.tag.urgent { background: #fff1f0; color: #ff4d4f; }
.tag.status-pending { background: #fff7e6; color: #fa8c16; }

/* Body */
.order-body { margin-bottom: 20rpx; }
.info-row {
  display: flex; align-items: center; margin-bottom: 12rpx;
}
.info-label {
  font-size: 24rpx; color: #999; width: 80rpx; flex-shrink: 0;
}
.info-value { font-size: 26rpx; color: #333; flex: 1; }
.info-value.price { color: #11998e; font-weight: bold; font-size: 28rpx; }

/* Footer */
.order-footer {
  display: flex; justify-content: space-between; align-items: center;
  padding-top: 16rpx; border-top: 2rpx solid #f5f5f5;
}
.create-time { font-size: 22rpx; color: #bbb; }
.action-btn {
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
  padding: 12rpx 40rpx; border-radius: 30rpx;
}
.action-text { font-size: 26rpx; color: #fff; font-weight: 500; }

/* States */
.loading-state, .empty-state {
  text-align: center; padding: 120rpx 40rpx;
}
.loading-text { font-size: 28rpx; color: #999; }
.empty-icon-text { font-size: 80rpx; display: block; margin-bottom: 20rpx; }
.empty-text { font-size: 30rpx; color: #666; display: block; margin-bottom: 8rpx; }
.empty-sub { font-size: 24rpx; color: #bbb; }

/* List Footer */
.list-footer {
  text-align: center; padding: 30rpx;
}
.footer-text { font-size: 24rpx; color: #ccc; }
</style>
