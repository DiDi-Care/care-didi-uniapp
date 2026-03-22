<template>
  <view class="page">
    <view class="filter card">
      <view v-for="f in filters" :key="f.value" class="filter-item" :class="{ active: status === f.value }" @click="status = f.value">
        {{ f.label }}
      </view>
    </view>

    <view v-if="loading" class="card skeleton" v-for="i in 3" :key="`s-${i}`">
      <view class="sk-line w60"></view>
      <view class="sk-line w90"></view>
      <view class="sk-line w40"></view>
    </view>

    <view v-else-if="orders.length === 0" class="card empty">
      <text class="empty-tip">暂无订单</text>
      <text class="empty-sub">去抢单大厅看看新任务</text>
    </view>

    <view v-else v-for="item in orders" :key="item.id" class="card order card-press" @click="goDetail(item)">
      <view class="row">
        <view class="row-left">
          <text class="name">{{ item.serviceName || '护理服务' }}</text>
        </view>
        <view class="row-right">
          <text class="tag" :class="getTagClass(item.status)">{{ getTagText(item.status) }}</text>
          <image class="arrow-icon" src="/static/manager/icon-arrow-right.png" mode="aspectFit" />
        </view>
      </view>
      <text class="sub">{{ formatPatientMeta(item) }}</text>
      <text class="order-location">{{ formatLocation(item) }}</text>
      <view class="bottom-row">
        <view class="time-wrap">
          <text class="date">开始时间：{{ formatDateTime(item.startDate || item.serviceStartedAt || item.createdAt) }}</text>
          <text class="date">结束时间：{{ formatDateTime(item.endDate) }}</text>
        </view>
        <text class="commission">{{ formatCommission(item) }}</text>
      </view>
    </view>
  </view>
  <NurseTabbar active="orders" />
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import { onReachBottom } from '@dcloudio/uni-app'
import { get } from '../../utils/request'
import NurseTabbar from './components/NurseTabbar.vue'

const orders = ref([])
const status = ref('ALL')
const loading = ref(true)
const loadingMore = ref(false)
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
  if (status.value === 'ALL') return 'WAITING_NURSE_ACCEPT,PENDING_SERVICE,IN_SERVICE,COMPLETED'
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
  if (s === 'WAITING_NURSE_ACCEPT') return '待接单'
  if (s === 'PENDING_SERVICE') return '待服务'
  if (s === 'IN_SERVICE' || s === 'ACTIVE') return '服务中'
  if (s === 'COMPLETED') return '已完成'
  return s || '-'
}

function getTagClass(s) {
  if (s === 'WAITING_NURSE_ACCEPT') return 'tag-waiting'
  if (s === 'PENDING_SERVICE') return 'tag-pending-service'
  if (s === 'IN_SERVICE' || s === 'ACTIVE') return 'tag-in-service'
  if (s === 'COMPLETED') return 'tag-done'
  return 'tag-default'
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

function goDetail(item) {
  if (!item?.id) return
  uni.navigateTo({ url: `/pages/nurse/order-detail?id=${item.id}&from=orders&status=${status.value}` })
}
</script>

<style scoped>
.page { min-height: 100vh; background: #f4f6fb; padding: 24rpx; padding-bottom: 150rpx; }
.card { background: #fff; border-radius: 24rpx; padding: 24rpx; margin-bottom: 18rpx; box-shadow: 0 8rpx 24rpx rgba(31, 41, 55, 0.06); }
.filter { display: flex; padding: 8rpx; }
.filter-item { flex: 1; text-align: center; padding: 12rpx 0; border-radius: 14rpx; color: #6b7280; font-size: 24rpx; }
.filter-item.active { background: #f59e0b; color: #fff; font-weight: 700; }
.row { display: flex; align-items: center; justify-content: space-between; }
.row-left { display: flex; align-items: center; gap: 12rpx; min-width: 0; }
.name { font-size: 30rpx; font-weight: 700; color: #111827; }
.tag { padding: 6rpx 12rpx; border-radius: 14rpx; font-size: 20rpx; flex-shrink: 0; }
.arrow-icon { width: 28rpx; height: 28rpx; flex-shrink: 0; opacity: 0.45; }
.tag-default { background: #f3f4f6; color: #6b7280; }
.tag-waiting { background: #e0ecff; color: #1d4ed8; }
.tag-pending-service { background: #e0ecff; color: #1d4ed8; }
.tag-in-service { background: rgb(254, 243, 202); color: #b45309; }
.tag-done { background: #dcfce7; color: #166534; }
.sub { display: block; margin-top: 10rpx; color: #4b5563; font-size: 23rpx; }
.order-location { display: block; margin-top: 8rpx; font-size: 22rpx; color: #6b7280; }
.bottom-row { margin-top: 12rpx; display: flex; align-items: flex-start; justify-content: space-between; gap: 12rpx; }
.time-wrap { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6rpx; }
.date { display: block; color: #9ca3af; font-size: 22rpx; line-height: 1.4; }
.commission { color: #ea580c; font-size: 24rpx; font-weight: 700; flex-shrink: 0; margin-top: 2rpx; }
.card-press { transition: transform 0.16s ease, box-shadow 0.16s ease; }
.card-press:active { transform: scale(0.985); box-shadow: 0 4rpx 14rpx rgba(31, 41, 55, 0.08); }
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
