<template>
  <view class="container">
    <!-- 顶部搜索框 -->
    <view class="search-bar">
      <view class="search-wrap">
        <image class="search-icon-img" src="/static/images/icon-search.png" mode="aspectFit" />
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
    <view class="tab-filter-box">
      <view class="tab-bar">
        <view class="tab-item tab-item-pinned" :class="{ 'tab-item-active': currentTab === 'all' }" @click="currentTab = 'all'">全部</view>
        <scroll-view scroll-x class="tab-bar-scroll" @scroll="onTabScroll">
          <view class="tab-bar-scroll-inner">
            <view
              v-for="tab in tabs.slice(1)"
              :key="tab.key"
              class="tab-item"
              :class="{ 'tab-item-active': currentTab === tab.key }"
              @click="currentTab = tab.key"
            >{{ tab.label }}</view>
          </view>
        </scroll-view>
        <image
          class="tab-bar-arrow"
          :class="{ 'tab-bar-arrow-hide': tabScrolledEnd }"
          src="/static/manager/icon-arrow-right.png"
          mode="aspectFit"
        />
      </view>
    </view>

    <!-- 订单列表 -->
    <scroll-view scroll-y class="order-list" @scrolltolower="loadMore">
      <view class="order-list-inner">
      <view v-if="loading && orders.length === 0" class="empty-state">
        <text class="empty-text">加载中...</text>
      </view>
      <view v-else-if="orders.length === 0" class="empty-state">
        <text class="empty-icon">📋</text>
        <text class="empty-text">暂无订单</text>
        <text class="empty-sub">去首页预约护理服务吧</text>
        <view class="btn-go-home" @click="goHome">去预约</view>
      </view>
      <view v-else>
        <view
          v-for="order in orders"
          :key="order.id"
          class="order-card"
          :style="{ borderLeftColor: getStatusBorderColor(order.status) }"
          @click="viewDetail(order.id)"
        >
          <view class="card-body">
            <view class="card-content">
              <!-- 顶部：服务名 + 状态标签 -->
              <view class="order-card-top">
                <text class="order-card-title">{{ order.serviceName || order.packageName || '护理服务' }}</text>
                <text :class="['order-badge', getStatusClassName(order.status)]">{{ getStatusText(order.status) }}</text>
              </view>

              <!-- 详情行：患者 / 时间 / 医院 -->
              <view class="order-detail-rows">
                <view class="detail-row">
                  <image class="detail-icon-img" src="/static/manager/order-patient.png" mode="aspectFit" />
                  <text class="detail-text">{{ order.patientName || order.userName || '未知' }}{{ order.patientGender ? ' · ' + order.patientGender : '' }}{{ order.patientAge ? ' · ' + order.patientAge + '岁' : '' }}</text>
                </view>
                <view class="detail-row" v-if="order.startDate">
                  <image class="detail-icon-img" src="/static/manager/order-date.png" mode="aspectFit" />
                  <text class="detail-text-secondary">{{ formatDate(order.startDate) }}{{ order.endDate ? ' ~ ' + formatDate(order.endDate) : '' }}</text>
                </view>
                <view class="detail-row">
                  <image class="detail-icon-img" src="/static/manager/order-location.png" mode="aspectFit" />
                  <text class="detail-text-muted">{{ order.hospitalName || '' }}{{ order.dept || order.departmentName ? ' · ' + (order.dept || order.departmentName) : '' }}</text>
                </view>
              </view>

              <!-- 底部：金额 + 操作按钮 -->
              <view class="order-card-footer">
                <view>
                  <text class="footer-label">订单金额</text>
                  <text class="footer-price">¥{{ order.totalPrice || 0 }}</text>
                </view>
                <view class="footer-actions">
                  <view
                    v-if="order.status === 'PENDING_PAY'"
                    class="action-btn action-btn-primary"
                    @click.stop="payOrder(order.id)"
                  ><text class="action-btn-text action-btn-text-white">去支付</text></view>
                  <view
                    v-if="order.status === 'COMPLETED' && !order.hasReview"
                    class="action-btn action-btn-primary"
                    @click.stop="reviewOrder(order.id)"
                  ><text class="action-btn-text action-btn-text-white">去评价</text></view>
                  <view
                    v-if="order.status === 'COMPLETED' && order.hasReview && !order.hasAppendReview"
                    class="action-btn action-btn-append"
                    @click.stop="appendReview(order.id)"
                  ><text class="action-btn-text action-btn-text-orange">追评</text></view>
                  <view
                    v-if="order.status === 'COMPLETED' && order.hasReview && order.hasAppendReview"
                    class="action-btn action-btn-disabled"
                  ><text class="action-btn-text action-btn-text-muted">已评价</text></view>
                  <view
                    class="action-btn action-btn-outline"
                    @click.stop="viewDetail(order.id)"
                  ><text class="action-btn-text action-btn-text-gray">详情</text></view>
                </view>
              </view>
            </view>
            <view class="card-arrow-col">
              <image class="card-arrow" src="/static/manager/icon-arrow-right.png" mode="aspectFit" />
            </view>
          </view>
        </view>
        <!-- 底部加载状态 -->
        <view class="load-more-bar">
          <text v-if="loadingMore" class="load-more-text">加载中...</text>
          <text v-else-if="!hasMore" class="load-more-text">没有更多了</text>
        </view>
      </view>
      </view>
    </scroll-view>
  </view>
</template>

<script setup>
import { ref, watch } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { get } from '../../utils/request.js'
import { getStatusLabel, getStatusBadgeStyle, getStatusClass, getStatusBorderColor } from '../../utils/order-status.js'

const PAGE_SIZE = 15

const currentTab = ref('all')
const searchKeyword = ref('')
const orders = ref([])
const loading = ref(false)
const loadingMore = ref(false)
const pageNum = ref(1)
const total = ref(0)
const hasMore = ref(true)

let searchTimer = null
const tabScrolledEnd = ref(false)
let maxKnownTabScroll = 0

const onTabScroll = (e) => {
  const scrollLeft = e.detail.scrollLeft || 0
  if (scrollLeft > maxKnownTabScroll) maxKnownTabScroll = scrollLeft
  tabScrolledEnd.value = maxKnownTabScroll > 0 && (maxKnownTabScroll - scrollLeft < 10)
}

const tabs = [
  { key: 'all', label: '全部' },
  { key: 'PENDING_PAY', label: '待支付' },
  { key: 'PENDING_ASSIGN', label: '待派单' },
  { key: 'PENDING_SERVICE', label: '待服务' },
  { key: 'IN_SERVICE', label: '服务中' },
  { key: 'COMPLETED', label: '已完成/评价' }
]

const getPatientId = () => {
  try {
    const info = JSON.parse(uni.getStorageSync('userInfo') || '{}')
    return info.id || info.patientId || ''
  } catch { return '' }
}

const buildParams = (page) => {
  const params = { page, pageSize: PAGE_SIZE }
  const pid = getPatientId()
  if (pid) params.patientId = pid
  if (currentTab.value !== 'all') params.status = currentTab.value
  const kw = searchKeyword.value.trim()
  if (kw) params.q = kw
  return params
}

const loadOrders = async (append = false) => {
  if (!append) {
    loading.value = true
    pageNum.value = 1
    hasMore.value = true
  } else {
    loadingMore.value = true
  }
  try {
    const params = buildParams(pageNum.value)
    const res = await get('/api/care/orders', params, { showLoading: false })
    if (res && res.records) {
      const list = res.records || []
      orders.value = append ? [...orders.value, ...list] : list
      total.value = res.total || 0
      hasMore.value = orders.value.length < total.value
    } else {
      const list = Array.isArray(res) ? res : (res?.data || [])
      orders.value = append ? [...orders.value, ...list] : list
      hasMore.value = false
    }
  } catch {
    if (!append) orders.value = []
    hasMore.value = false
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

const loadMore = () => {
  if (loadingMore.value || !hasMore.value) return
  pageNum.value++
  loadOrders(true)
}

watch(currentTab, () => { loadOrders() })

watch(searchKeyword, () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => { loadOrders() }, 350)
})

onShow(() => {
  const initTab = uni.getStorageSync('ordersInitTab')
  if (initTab) {
    currentTab.value = initTab
    uni.removeStorageSync('ordersInitTab')
  }
  loadOrders()
})

const getStatusText = (status) => getStatusLabel(status)
const getStatusStyle = (status) => getStatusBadgeStyle(status)
const getStatusClassName = (status) => getStatusClass(status)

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

const reviewOrder = (id) => {
  uni.navigateTo({ url: `/pages/patient/review?orderId=${id}` })
}

const appendReview = (id) => {
  uni.navigateTo({ url: `/pages/patient/review?orderId=${id}&type=APPEND` })
}

const goHome = () => {
  uni.switchTab({ url: '/pages/patient/index' })
}
</script>

<style scoped>
.container {
  min-height: 100vh;
  background-color: #f4f6fb;
  display: flex;
  flex-direction: column;
}

/* 搜索框 */
.search-bar {
  background: #ffffff;
  padding: 20rpx 28rpx;
}

.search-wrap {
  display: flex;
  align-items: center;
  background: #f5f5f5;
  border-radius: 12rpx;
  padding: 0 24rpx;
  height: 72rpx;
}

.search-icon-img {
  width: 32rpx;
  height: 32rpx;
  flex-shrink: 0;
  opacity: 0.45;
  margin-right: 12rpx;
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

/* Tab 栏 — 与项目经理端派单一致 */
.tab-filter-box {
  padding: 20rpx 28rpx;
}

.tab-bar {
  display: flex;
  align-items: center;
  background: #fff;
  border-radius: 20rpx;
  padding: 8rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
}

.tab-item-pinned {
  flex-shrink: 0;
  margin-right: 4rpx;
}

.tab-bar-scroll {
  flex: 1;
  width: 0;
  white-space: nowrap;
  scrollbar-width: none;
}

.tab-bar-scroll :deep(::-webkit-scrollbar) {
  display: none;
}

.tab-bar-scroll-inner {
  display: inline-flex;
}

.tab-bar-scroll-inner > .tab-item {
  min-width: 160rpx;
  padding: 12rpx 24rpx;
}

.tab-item {
  text-align: center;
  padding: 12rpx 16rpx;
  font-size: 22rpx;
  font-weight: 500;
  color: #6b7280;
  border-radius: 12rpx;
  white-space: nowrap;
  box-sizing: border-box;
  transition: all 0.2s;
}

.tab-item:active {
  opacity: 0.7;
}

.tab-item-active {
  color: #fff;
  background: #FF6B35;
  box-shadow: 0 2rpx 8rpx rgba(255, 107, 53, 0.3);
  font-weight: 600;
}

.tab-bar-arrow {
  width: 24rpx;
  height: 24rpx;
  flex-shrink: 0;
  opacity: 0.3;
  margin-left: 4rpx;
  transition: opacity 0.3s ease, transform 0.3s ease;
}

.tab-bar-arrow-hide {
  opacity: 0;
  transform: translateX(8rpx);
  pointer-events: none;
}

/* 订单列表 */
.order-list {
  flex: 1;
}

.order-list-inner {
  padding: 16rpx 28rpx 24rpx;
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

/* 订单卡片 — 参考项目经理派单页 */
.order-card {
  background: #fff;
  border-radius: 20rpx;
  padding: 28rpx 24rpx;
  border-left: 6rpx solid #e5e7eb;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
  margin-bottom: 20rpx;
}

.order-card:active {
  background: #fafafa;
}

.card-body {
  display: flex;
  align-items: stretch;
}

.card-content {
  flex: 1;
  min-width: 0;
}

.card-arrow-col {
  display: flex;
  align-items: center;
  padding-left: 8rpx;
  flex-shrink: 0;
}

.card-arrow {
  width: 24rpx;
  height: 24rpx;
  opacity: 0.25;
}

.order-card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16rpx;
}

.order-card-title {
  font-size: 30rpx;
  font-weight: 600;
  color: #1f2937;
  flex: 1;
  margin-right: 16rpx;
}

.order-badge {
  font-size: 20rpx;
  padding: 4rpx 16rpx;
  border-radius: 20rpx;
  flex-shrink: 0;
}

.order-badge.status-yellow { background: #fef3c7; color: #d97706; }
.order-badge.status-amber { background: #fff7ed; color: #c2410c; }
.order-badge.status-orange { background: #ffedd5; color: #ea580c; }
.order-badge.status-blue { background: #dbeafe; color: #2563eb; }
.order-badge.status-indigo { background: #eef2ff; color: #4338ca; }
.order-badge.status-sky { background: #e0f2fe; color: #0369a1; }
.order-badge.status-green { background: #dcfce7; color: #16a34a; }
.order-badge.status-teal { background: #ccfbf1; color: #0d9488; }
.order-badge.status-red { background: #fee2e2; color: #dc2626; }
.order-badge.status-rose { background: #ffe4e6; color: #be123c; }
.order-badge.status-purple { background: #f3e8ff; color: #7e22ce; }
.order-badge.status-brown { background: #fef9c3; color: #854d0e; }
.order-badge.status-gray { background: #f3f4f6; color: #6b7280; }

.order-detail-rows {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
}

.detail-row {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.detail-icon-img {
  width: 30rpx;
  height: 30rpx;
  flex-shrink: 0;
}

.detail-text {
  font-size: 26rpx;
  color: #374151;
  flex: 1;
}

.detail-text-secondary {
  font-size: 24rpx;
  color: #6b7280;
  flex: 1;
}

.detail-text-muted {
  font-size: 22rpx;
  color: #9ca3af;
  flex: 1;
}

.order-card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 20rpx;
  margin-top: 16rpx;
  border-top: 2rpx solid #f3f4f6;
}

.footer-label {
  font-size: 22rpx;
  color: #9ca3af;
  display: block;
  margin-bottom: 4rpx;
}

.footer-price {
  font-size: 34rpx;
  font-weight: bold;
  color: #f97316;
}

.footer-actions {
  display: flex;
  gap: 12rpx;
  align-items: center;
}

.action-btn {
  padding: 12rpx 28rpx;
  border-radius: 12rpx;
}

.action-btn-primary {
  background: linear-gradient(135deg, #FF6B35, #e85d2a);
  box-shadow: 0 4rpx 12rpx rgba(255, 107, 53, 0.25);
}

.action-btn-outline {
  background: #fff;
  border: 2rpx solid #e5e7eb;
}

.action-btn-text {
  font-size: 24rpx;
  font-weight: 600;
}

.action-btn-text-white {
  color: #fff;
}

.action-btn-text-gray {
  color: #6b7280;
}

.action-btn-append {
  background: #fff;
  border: 2rpx solid #FF6B35;
}

.action-btn-text-orange {
  color: #FF6B35;
}

.action-btn-disabled {
  background: #f3f4f6;
}

.action-btn-text-muted {
  color: #9ca3af;
}

/* 加载更多 */
.load-more-bar {
  padding: 24rpx 0 40rpx;
  text-align: center;
}

.load-more-text {
  font-size: 24rpx;
  color: #9ca3af;
}
</style>
