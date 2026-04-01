<template>
  <view class="page">
    <view class="filter-box">
      <view class="filter-bar">
        <view class="filter-tab filter-tab-pinned" :class="{ 'filter-tab-active': status === 'ALL' }" @click="status = 'ALL'">全部</view>
        <scroll-view scroll-x class="filter-bar-scroll" @scroll="onFilterTabScroll">
          <view class="filter-bar-scroll-inner">
            <view v-for="f in filters.slice(1)" :key="f.value" class="filter-tab" :class="{ 'filter-tab-active': status === f.value }" @click="status = f.value">{{ f.label }}</view>
          </view>
        </scroll-view>
        <image class="filter-bar-arrow" :class="{ 'filter-bar-arrow-hide': filterTabScrolledEnd }" src="/static/manager/icon-arrow-right.png" mode="aspectFit" />
      </view>
    </view>

    <template v-if="loading && orders.length === 0">
      <view class="card skeleton" v-for="i in 3" :key="`s-${i}`">
        <view class="sk-line w60"></view>
        <view class="sk-line w90"></view>
        <view class="sk-line w40"></view>
      </view>
    </template>

    <view v-else-if="orders.length === 0" class="card empty">
      <text class="empty-tip">暂无订单</text>
      <text class="empty-sub">去抢单大厅看看新任务</text>
    </view>

    <template v-else>
      <view
        v-for="item in orders"
        :key="item.id"
        class="order-card"
        :style="{ borderLeftColor: getStatusBorderColor(item.status) }"
        @click="goDetail(item)"
      >
        <view class="card-body">
          <view class="card-content">
            <view class="order-card-top">
              <text class="order-card-title">{{ item.serviceName || '护理服务' }}</text>
              <text v-if="item.isTeamOrder" class="order-badge team-badge">免陪照护</text>
              <text :class="['order-badge', getStatusClassName(item.status)]">{{ getTagText(item.status) }}</text>
            </view>
            <view v-if="item.isTeamOrder" class="team-info-bar">
              <text class="team-name-text">{{ item.teamName || '班组' }}</text>
              <text class="team-sep">·</text>
              <text v-if="item.isMyDuty" class="team-my-duty">我负责</text>
              <text v-else class="team-nurse-text">负责：{{ item.nurseName || '-' }}</text>
              <text v-if="item.shiftStatus === 'SHIFT_HANDOVER_PENDING'" class="team-shift-tag">换班中</text>
              <text v-if="item.shiftCount > 0" class="team-shift-count">已换班{{ item.shiftCount }}次</text>
            </view>
            <view class="order-detail-rows">
              <view class="detail-row">
                <image class="detail-icon-img" src="/static/manager/order-patient.png" mode="aspectFit" />
                <text class="detail-text">{{ item.patientName || '未知' }}{{ item.patientGender ? ' · ' + item.patientGender : '' }}{{ item.patientAge ? ' · ' + item.patientAge + '岁' : '' }}</text>
              </view>
              <view class="detail-row" v-if="item.startDate">
                <image class="detail-icon-img" src="/static/manager/order-date.png" mode="aspectFit" />
                <text class="detail-text-secondary">{{ formatDate(item.startDate) }} ~ {{ formatDate(item.endDate) }}</text>
              </view>
              <view class="detail-row">
                <image class="detail-icon-img" src="/static/manager/order-location.png" mode="aspectFit" />
                <text class="detail-text-muted">{{ formatLocation(item) }}</text>
                <text class="detail-commission">{{ formatCommission(item) }}</text>
              </view>
            </view>
            <view class="order-card-footer">
              <view class="footer-actions footer-actions-full">
                <view
                  v-if="item.status === 'WAITING_NURSE_ACCEPT'"
                  class="action-btn action-btn-primary"
                  @click.stop="goDetail(item)"
                ><text class="action-btn-text action-btn-text-white">{{ item.shiftStatus === 'SHIFT_HANDOVER_PENDING' ? '接受换班' : '接受订单' }}</text></view>
                <view
                  v-if="item.status === 'PENDING_SERVICE'"
                  class="action-btn action-btn-primary"
                  @click.stop="handleStartService(item)"
                ><text class="action-btn-text action-btn-text-white">开始服务</text></view>
                <view
                  v-if="item.status === 'IN_SERVICE' && item.hasAnyLog"
                  class="action-btn"
                  :class="!item.hasApprovedLog || item.hasPendingTasks ? 'action-btn-status-disabled' : 'action-btn-success'"
                  @click.stop="handleCompleteService(item)"
                ><text class="action-btn-text" :class="!item.hasApprovedLog || item.hasPendingTasks ? 'action-btn-text-muted' : 'action-btn-text-green'">{{ getCompleteLabel(item) }}</text></view>
                <view
                  v-if="item.status === 'IN_SERVICE' && item.isTeamOrder && item.isMyDuty"
                  class="action-btn action-btn-shift"
                  @click.stop="goShiftChange(item)"
                ><text class="action-btn-text action-btn-text-white">换班</text></view>
                <view
                  v-if="item.status === 'IN_SERVICE'"
                  class="action-btn action-btn-primary"
                  @click.stop="goWriteLog(item)"
                ><text class="action-btn-text action-btn-text-white">添加护理日志</text></view>
                <view
                  class="action-btn action-btn-outline"
                  @click.stop="goDetail(item)"
                ><text class="action-btn-text action-btn-text-gray">详情</text></view>
              </view>
            </view>
          </view>
          <view class="card-arrow-col">
            <image class="card-arrow" src="/static/manager/icon-arrow-right.png" mode="aspectFit" />
          </view>
        </view>
      </view>

      <view class="load-more-bar">
        <text v-if="loadingMore" class="load-more-text">加载中...</text>
        <text v-else-if="!hasMore" class="load-more-text">没有更多了</text>
      </view>
    </template>
  </view>
  <NurseTabbar active="orders" />
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import { onReachBottom } from '@dcloudio/uni-app'
import { get, post } from '../../utils/request'
import { getStatusLabel, getStatusBadgeStyle, getStatusClass, getStatusBorderColor } from '../../utils/order-status.js'
import NurseTabbar from './components/NurseTabbar.vue'

const orders = ref([])
const status = ref('ALL')
const loading = ref(true)
const loadingMore = ref(false)
const filterTabScrolledEnd = ref(false)
let maxFilterTabScroll = 0
const onFilterTabScroll = (e) => {
  const scrollLeft = e.detail.scrollLeft || 0
  if (scrollLeft > maxFilterTabScroll) maxFilterTabScroll = scrollLeft
  filterTabScrolledEnd.value = maxFilterTabScroll > 0 && (maxFilterTabScroll - scrollLeft < 10)
}
const page = ref(1)
const pageSize = 15
const hasMore = ref(true)

const filters = [
  { value: 'ALL', label: '全部' },
  { value: 'WAITING_NURSE_ACCEPT', label: '待接单' },
  { value: 'PENDING_SERVICE', label: '待服务' },
  { value: 'IN_SERVICE', label: '服务中' },
  { value: 'COMPLETED', label: '已完成' }
]

onMounted(() => {
  try {
    const pages = getCurrentPages()
    const current = pages[pages.length - 1]
    const qStatus = current?.options?.status
    if (qStatus && filters.some(f => f.value === qStatus)) {
      status.value = qStatus
    }
  } catch (e) {}
  load(true)
})

watch(status, () => {
  load(true)
})

onReachBottom(() => {
  load(false)
})

function mapStatusForApi() {
  if (status.value === 'ALL') return 'WAITING_TEAM_ACCEPT,WAITING_NURSE_ACCEPT,PENDING_SERVICE,IN_SERVICE,COMPLETED'
  return status.value
}

async function load(reset = false) {
  if (reset) {
    loading.value = true
    page.value = 1
    hasMore.value = true
  } else {
    if (loadingMore.value || loading.value || !hasMore.value) return
    loadingMore.value = true
  }

  try {
    const res = await get('/api/care/nurse/orders', {
      statuses: mapStatusForApi(),
      page: page.value,
      pageSize
    }, { showLoading: false })

    const records = Array.isArray(res?.records) ? res.records : []
    if (reset) {
      orders.value = records
    } else {
      orders.value = orders.value.concat(records)
    }

    const totalPages = Number(res?.totalPages || 1)
    hasMore.value = page.value < totalPages
    page.value += 1
  } catch (e) {
    if (reset) orders.value = []
    hasMore.value = false
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

function formatDateTime(v) {
  if (!v) return '-'
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return String(v)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${y}-${m}-${day} ${hh}:${mm}`
}


function getTagText(s) {
  if (s === 'ACTIVE') return getStatusLabel('IN_SERVICE')
  return getStatusLabel(s)
}
function getTagStyle(s) {
  if (s === 'ACTIVE') return getStatusBadgeStyle('IN_SERVICE')
  return getStatusBadgeStyle(s)
}
function getStatusClassName(s) {
  if (s === 'ACTIVE') return getStatusClass('IN_SERVICE')
  return getStatusClass(s)
}
function formatDate(v) {
  if (!v) return '-'
  return String(v).slice(0, 10)
}
function goWriteLog(item) {
  if (!item?.id) return
  const name = encodeURIComponent(item.patientName || '')
  uni.navigateTo({ url: `/pages/nurse/service-log-add?orderId=${item.id}&patientName=${name}` })
}

function getCompleteLabel(item) {
  if (item.hasPendingTasks) return '有待整改'
  if (!item.hasApprovedLog) return '待审核'
  return '完成服务'
}

async function handleStartService(item) {
  if (!item?.id) return
  try {
    await post('/api/care/nurse/orders/start-service', { orderId: item.id })
    uni.showToast({ title: '已开始服务', icon: 'success' })
    load(true)
  } catch (e) {
    uni.showToast({ title: e?.message || '操作失败', icon: 'none' })
  }
}

async function handleCompleteService(item) {
  if (!item?.id) return
  if (!item.hasApprovedLog) {
    uni.showToast({ title: '护理日志待审核中，请等待质检员审核', icon: 'none' })
    return
  }
  if (item.hasPendingTasks) {
    uni.showToast({ title: '存在未完成的质检整改任务，请先处理', icon: 'none' })
    return
  }
  uni.showModal({
    title: '确认完成服务',
    content: '确认该订单服务已全部完成？',
    success: async (res) => {
      if (!res.confirm) return
      try {
        await post('/api/care/nurse/orders/complete', { orderId: item.id })
        uni.showToast({ title: '服务已完成', icon: 'success' })
        load(true)
      } catch (e) {
        uni.showToast({ title: e?.message || '操作失败', icon: 'none' })
      }
    }
  })
}

function formatLocation(item) {
  const hospital = item?.hospitalName || '未知医院'
  const dept = item?.departmentName || item?.department || '未知科室'
  const bed = item?.bedNumber || '-'
  return `${hospital} · ${dept} · ${bed}床`
}

function formatCommission(item) {
  const raw = item?.dispatchCommission ?? item?.commission
  const num = Number(raw)
  if (Number.isFinite(num)) return `¥${num.toFixed(2)}`

  const total = Number(item?.totalPrice ?? item?.actualPayment ?? 0)
  if (Number.isFinite(total) && total > 0) {
    return `¥${(total * 0.2).toFixed(2)}`
  }
  return '¥0.00'
}

function goShiftChange(item) {
  if (!item?.id) return
  uni.navigateTo({ url: `/pages/nurse/shift-change?orderId=${item.id}` })
}

function goDetail(item) {
  if (!item?.id) return
  uni.navigateTo({ url: `/pages/nurse/order-detail?id=${item.id}&from=orders&status=${status.value}` })
}
</script>

<style scoped>
.page { min-height: 100vh; background: #f4f6fb; padding: 24rpx; padding-bottom: 150rpx; }
.card { background: #fff; border-radius: 24rpx; padding: 24rpx; margin-bottom: 18rpx; box-shadow: 0 8rpx 24rpx rgba(31, 41, 55, 0.06); }

/* Tab 栏 */
.filter-box { margin-bottom: 18rpx; }
.filter-bar { display: flex; align-items: center; background: #fff; border-radius: 20rpx; padding: 8rpx; box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06); }
.filter-tab-pinned { flex-shrink: 0; margin-right: 4rpx; }
.filter-bar-scroll { flex: 1; width: 0; white-space: nowrap; scrollbar-width: none; }
.filter-bar-scroll :deep(::-webkit-scrollbar) { display: none; }
.filter-bar-scroll-inner { display: inline-flex; }
.filter-bar-scroll-inner > .filter-tab { min-width: 160rpx; padding: 12rpx 24rpx; }
.filter-tab { text-align: center; padding: 12rpx 16rpx; font-size: 22rpx; font-weight: 500; color: #6b7280; border-radius: 12rpx; white-space: nowrap; box-sizing: border-box; transition: all 0.2s; }
.filter-tab:active { opacity: 0.7; }
.filter-tab-active { color: #fff; background: #f59e0b; box-shadow: 0 2rpx 8rpx rgba(245, 158, 11, 0.3); font-weight: 600; }
.filter-bar-arrow { width: 24rpx; height: 24rpx; flex-shrink: 0; opacity: 0.3; margin-left: 4rpx; transition: opacity 0.3s ease, transform 0.3s ease; }
.filter-bar-arrow-hide { opacity: 0; transform: translateX(8rpx); pointer-events: none; }

/* 订单卡片 */
.order-card {
  background: #fff;
  border-radius: 20rpx;
  padding: 28rpx 24rpx;
  border-left: 6rpx solid #e5e7eb;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
  margin-bottom: 20rpx;
}
.order-card:active { background: #fafafa; }
.card-body { display: flex; align-items: stretch; }
.card-content { flex: 1; min-width: 0; }
.card-arrow-col { display: flex; align-items: center; padding-left: 8rpx; flex-shrink: 0; }
.card-arrow { width: 24rpx; height: 24rpx; opacity: 0.25; }
.order-card-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16rpx; }
.order-card-title { font-size: 30rpx; font-weight: 600; color: #1f2937; flex: 1; margin-right: 16rpx; }
.order-badge { font-size: 20rpx; padding: 4rpx 16rpx; border-radius: 20rpx; flex-shrink: 0; }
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
.order-detail-rows { display: flex; flex-direction: column; gap: 14rpx; }
.detail-row { display: flex; align-items: center; gap: 12rpx; }
.detail-icon-img { width: 30rpx; height: 30rpx; flex-shrink: 0; }
.detail-text { font-size: 26rpx; color: #374151; flex: 1; }
.detail-text-secondary { font-size: 24rpx; color: #6b7280; flex: 1; }
.detail-text-muted { font-size: 22rpx; color: #9ca3af; flex: 1; }
.detail-commission { font-size: 28rpx; font-weight: bold; color: #ea580c; flex-shrink: 0; margin-left: 12rpx; }
.order-card-footer {
  padding-top: 20rpx;
  margin-top: 16rpx;
  border-top: 2rpx solid #f3f4f6;
}
.footer-actions { display: flex; gap: 12rpx; align-items: center; justify-content: flex-end; }
.footer-actions-full { width: 100%; }
.action-btn { padding: 12rpx 28rpx; border-radius: 12rpx; text-align: center; flex-shrink: 0; }
.action-btn-primary { background: linear-gradient(135deg, #f59e0b, #ea580c); box-shadow: 0 4rpx 12rpx rgba(245, 158, 11, 0.25); }
.action-btn-outline { background: #fff; border: 2rpx solid #e5e7eb; }
.action-btn-text { font-size: 24rpx; font-weight: 600; }
.action-btn-text-white { color: #fff; }
.action-btn-text-gray { color: #6b7280; }
.action-btn-success { background: #dcfce7; border: 2rpx solid #86efac; }
.action-btn-text-green { color: #166534; }
.action-btn-status-disabled { background: #f3f4f6; border: 2rpx solid #e5e7eb; opacity: 0.7; }
.action-btn-text-muted { color: #9ca3af; }
.action-btn-shift { background: linear-gradient(135deg, #3b82f6, #1d4ed8); box-shadow: 0 4rpx 12rpx rgba(59,130,246,0.25); }
.team-badge { background: #ede9fe; color: #7c3aed; }
.team-info-bar { display: flex; align-items: center; gap: 8rpx; margin-bottom: 10rpx; flex-wrap: wrap; }
.team-name-text { font-size: 22rpx; color: #7c3aed; font-weight: 600; }
.team-sep { font-size: 22rpx; color: #d1d5db; }
.team-nurse-text { font-size: 22rpx; color: #6b7280; }
.team-shift-tag { font-size: 18rpx; padding: 2rpx 10rpx; border-radius: 8rpx; background: #fef3c7; color: #d97706; font-weight: 600; }
.team-shift-count { font-size: 18rpx; color: #9ca3af; }
.team-my-duty { font-size: 20rpx; padding: 2rpx 10rpx; border-radius: 8rpx; background: #dcfce7; color: #16a34a; font-weight: 600; }

/* 加载更多 */
.load-more-bar { padding: 24rpx 0 40rpx; text-align: center; }
.load-more-text { font-size: 24rpx; color: #9ca3af; }

/* 骨架屏 / 空状态 */
.skeleton { animation: pulse 1.3s ease-in-out infinite; }
.sk-line { height: 20rpx; border-radius: 999rpx; background: linear-gradient(90deg, #f3f4f6, #e5e7eb, #f3f4f6); margin-bottom: 14rpx; }
.sk-line:last-child { margin-bottom: 0; }
.w60 { width: 60%; }
.w90 { width: 90%; }
.w40 { width: 40%; }
.empty { text-align: center; color: #9ca3af; font-size: 24rpx; padding: 32rpx 0; }
.empty-tip { display: block; color: #6b7280; font-size: 26rpx; font-weight: 600; }
.empty-sub { display: block; margin-top: 10rpx; font-size: 22rpx; color: #9ca3af; }
@keyframes pulse {
  0% { opacity: 0.8; }
  50% { opacity: 0.45; }
  100% { opacity: 0.8; }
}
</style>
