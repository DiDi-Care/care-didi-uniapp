<template>
  <view class="nurse-page">
    <view class="content-area">
      <view class="hero-card">
        <view class="hero-deco"></view>
        <view class="hero-main">
          <view class="hero-top">
            <view>
              <text class="hero-name">{{ displayNurseName }}，下午好！</text>
              <view class="rating-chip">
                <text class="rating-star">★</text>
                <text class="rating-text">{{ nurseRating.toFixed(1) }} 分</text>
              </view>
            </view>
            <view class="todo-box">
              <text class="todo-label">今日待办</text>
              <text class="todo-value">{{ Math.max(1, activeOrders.length) }}<text class="todo-unit">项</text></text>
            </view>
          </view>
          <view class="hero-stats">
            <view class="hero-stat-item">
              <text class="hero-stat-label">服务时长</text>
              <text class="hero-stat-value">{{ serviceHours }}h</text>
            </view>
            <view class="hero-stat-item">
              <text class="hero-stat-label">今日收益</text>
              <text class="hero-stat-value">¥{{ todayIncome }}</text>
            </view>
            <view class="hero-stat-item no-border">
              <text class="hero-stat-label">本月累计</text>
              <text class="hero-stat-value">¥{{ monthIncome }}</text>
            </view>
          </view>
        </view>
      </view>

      <view class="quick-grid card">
        <view class="quick-item" @click="go('/pages/nurse/service-log')">
          <view class="quick-icon-wrap icon-log-bg">
            <image class="quick-icon" src="/static/nurse/icon-log.svg" mode="aspectFit" />
          </view>
          <text class="quick-text">护理日志</text>
        </view>
        <view class="quick-item" @click="go('/pages/nurse/schedule')">
          <view class="quick-icon-wrap icon-schedule-bg">
            <image class="quick-icon" src="/static/nurse/icon-schedule.svg" mode="aspectFit" />
          </view>
          <text class="quick-text">我的排班</text>
        </view>
        <view class="quick-item" @click="go('/pages/nurse/training')">
          <view class="quick-icon-wrap icon-training-bg">
            <image class="quick-icon" src="/static/nurse/icon-training.svg" mode="aspectFit" />
          </view>
          <text class="quick-text">训练学习</text>
        </view>
        <view class="quick-item" @click="go('/pages/nurse/report')">
          <view class="quick-icon-wrap icon-alert-bg">
            <image class="quick-icon" src="/static/nurse/icon-alert.svg" mode="aspectFit" />
          </view>
          <text class="quick-text">异常上报</text>
        </view>
      </view>

      <view class="section-head">
        <text class="section-title">待服务</text>
      </view>

      <template v-if="loading">
        <view class="card skeleton" v-for="i in 2" :key="`home-sk-wait-${i}`">
          <view class="sk-line w58"></view>
          <view class="sk-line w90"></view>
          <view class="sk-line w35"></view>
        </view>
      </template>
      <view v-else-if="waitingAcceptOrders.length === 0" class="empty card">
        <text class="empty-tip">暂无待接单服务</text>
      </view>
      <view v-else v-for="item in waitingAcceptOrders" :key="`wait-${item.id}`" class="order-card card card-press waiting-card">
        <view class="order-row">
          <view>
            <text class="order-name">{{ item.serviceName || '护理服务' }}</text>
            <text class="order-sub">{{ item.patientName || '未知患者' }}</text>
            <text class="order-location">{{ formatLocation(item) }}</text>
          </view>
          <text class="status-tag waiting">待接单</text>
        </view>
        <view class="order-footer">
          <text class="order-date">服务时间：{{ formatServiceRange(item) }}</text>
        </view>
        <view class="action-row">
          <view class="reject-btn" :class="{ disabled: handlingOrderId === item.id }" @click="handleReject(item)">
            <text class="reject-btn-text">拒绝</text>
          </view>
          <view class="accept-btn" :class="{ disabled: handlingOrderId === item.id }" @click="handleAccept(item)">
            <text class="accept-btn-text">接受</text>
          </view>
        </view>
      </view>

      <view class="section-head">
        <text class="section-title">进行中的服务</text>
        <text class="section-more" @click="go('/pages/nurse/orders?status=ACTIVE')">查看全部</text>
      </view>

      <view v-if="!loading && activeOrders.length === 0" class="empty card">
        <text class="empty-tip">暂无进行中服务</text>
        <text class="empty-sub">去抢单大厅接一单吧</text>
      </view>
      <view v-else-if="!loading" v-for="item in activeOrders" :key="item.id" class="order-card card card-press">
        <view class="order-row">
          <view>
            <text class="order-name">{{ item.serviceName || '护理服务' }}</text>
            <text class="order-sub">{{ item.patientName || '未知患者' }}</text>
            <text class="order-location">{{ formatLocation(item) }}</text>
          </view>
          <text :class="['status-tag', item.status === 'IN_SERVICE' ? 'status-tag-in-service' : 'status-tag-pending-service']">
            {{ item.status === 'PENDING_SERVICE' ? '待服务' : '服务中' }}
          </text>
        </view>
        <view class="order-footer">
          <text class="order-date">服务时间：{{ formatServiceRange(item) }}</text>
        </view>
        <view class="service-action-row">
          <view
            v-if="item.status === 'PENDING_SERVICE'"
            class="start-service-btn"
            :class="{ disabled: handlingOrderId === item.id }"
            @click="handleStartService(item)"
          >
            <text class="start-service-btn-text">开始服务</text>
          </view>
          <view
            v-else
            class="write-log-btn"
            @click="go(`/pages/nurse/service-log?orderId=${item.id}&patientName=${encodeURIComponent(item.patientName || '')}`)"
          >
            <text class="write-log-btn-text">写日志</text>
          </view>
        </view>
      </view>
    </view>

  </view>
  <NurseTabbar active="home" />
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { get, post, patch } from '../../utils/request'
import NurseTabbar from './components/NurseTabbar.vue'

const nurseName = ref('李阿姨')
const nurseRating = ref(4.9)
const serviceHours = ref(128)
const todayIncome = ref('320.00')
const monthIncome = ref('8500.00')
const orders = ref([])
const loading = ref(true)
const handlingOrderId = ref('')

const waitingAcceptOrders = computed(() => orders.value.filter(i => i.status === 'WAITING_NURSE_ACCEPT'))
const activeOrders = computed(() => orders.value.filter(i => ['PENDING_SERVICE', 'IN_SERVICE'].includes(i.status)))
const displayNurseName = computed(() => {
  const name = String(nurseName.value || '').trim()
  return name || '李阿姨'
})

onMounted(async () => {
  loading.value = true
  const raw = uni.getStorageSync('userInfo')
  if (raw) {
    try {
      const u = JSON.parse(raw)
      nurseName.value = u.nurseName || u.name || '李阿姨'
      nurseRating.value = Number(u.nurseRating || 4.9)
    } catch (e) {}
  }
  await loadOrders()
  loading.value = false
})

async function loadOrders() {
  const res = await get('/api/care/nurse/orders', {}, { showLoading: false })
  orders.value = Array.isArray(res) ? res : []
}

async function handleAccept(item) {
  if (!item?.id || handlingOrderId.value) return
  handlingOrderId.value = item.id
  try {
    await post('/api/care/nurse/orders/accept', { orderId: item.id }, { showLoading: true })
    uni.showToast({ title: '已接单', icon: 'success' })
    await loadOrders()
  } catch (e) {
  } finally {
    handlingOrderId.value = ''
  }
}

async function handleReject(item) {
  if (!item?.id || handlingOrderId.value) return
  handlingOrderId.value = item.id
  try {
    await patch(`/api/care/orders/${item.id}/status`, { status: 'PENDING_ASSIGN', reason: '护工拒绝接单' }, { showLoading: true })
    uni.showToast({ title: '已拒绝', icon: 'none' })
    await loadOrders()
  } catch (e) {
  } finally {
    handlingOrderId.value = ''
  }
}

async function handleStartService(item) {
  if (!item?.id || handlingOrderId.value) return
  handlingOrderId.value = item.id
  try {
    await patch(`/api/care/orders/${item.id}/status`, { status: 'IN_SERVICE' }, { showLoading: true })
    uni.showToast({ title: '已开始服务', icon: 'success' })
    await loadOrders()
  } catch (e) {
  } finally {
    handlingOrderId.value = ''
  }
}

function go(url) {
  if (url === '/pages/nurse/index') return
  uni.navigateTo({ url })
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

function formatServiceRange(item) {
  const start = item?.startDate || item?.serviceStartedAt || item?.createdAt
  const end = item?.endDate
  if (start && end) {
    return `${formatDateTime(start)} - ${formatDateTime(end)}`
  }
  if (start) {
    return `${formatDateTime(start)} - 待定`
  }
  return '-'
}

function formatLocation(item) {
  const hospital = item?.hospitalName || '未知医院'
  const dept = item?.departmentName || item?.department || '未知科室'
  const bed = item?.bedNumber || '-'
  return `${hospital} · ${dept} · ${bed}床`
}
</script>

<style scoped>
.nurse-page { min-height: 100vh; background: #f4f6fb; }
.content-area { padding: 24rpx; padding-bottom: 160rpx; }
.card { background: #fff; border-radius: 24rpx; padding: 24rpx; box-shadow: 0 8rpx 24rpx rgba(31, 41, 55, 0.06); margin-bottom: 20rpx; }
.hero-card {
  position: relative;
  overflow: hidden;
  background: linear-gradient(135deg, #f59e0b 0%, #ea580c 100%);
  border-radius: 28rpx;
  padding: 28rpx;
  color: #fff;
  margin-bottom: 20rpx;
  box-shadow: 0 14rpx 36rpx rgba(234, 88, 12, 0.28);
}
.hero-deco {
  position: absolute;
  top: -40rpx;
  right: -40rpx;
  width: 180rpx;
  height: 180rpx;
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.12);
}
.hero-main { position: relative; z-index: 1; }
.hero-top { display: flex; justify-content: space-between; align-items: flex-start; }
.hero-name { display: block; font-size: 40rpx; font-weight: 700; }
.rating-chip { margin-top: 12rpx; display: inline-flex; align-items: center; background: rgba(0, 0, 0, 0.12); border-radius: 14rpx; padding: 6rpx 14rpx; }
.rating-star { margin-right: 8rpx; font-size: 22rpx; color: #fff7d6; }
.rating-text { font-size: 22rpx; font-weight: 700; }
.todo-box { text-align: right; }
.todo-label { display: block; font-size: 20rpx; opacity: 0.85; }
.todo-value { font-size: 42rpx; font-weight: 700; line-height: 1.05; }
.todo-unit { margin-left: 6rpx; font-size: 22rpx; font-weight: 500; opacity: 0.9; }
.hero-stats { margin-top: 24rpx; padding-top: 20rpx; border-top: 1rpx solid rgba(255, 255, 255, 0.22); display: flex; }
.hero-stat-item { flex: 1; border-right: 1rpx solid rgba(255, 255, 255, 0.2); text-align: center; }
.hero-stat-item.no-border { border-right: none; }
.hero-stat-label { display: block; font-size: 20rpx; opacity: 0.85; }
.hero-stat-value { display: block; margin-top: 8rpx; font-size: 30rpx; font-weight: 700; }
.quick-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16rpx; }
.quick-item { display: flex; flex-direction: column; align-items: center; padding: 10rpx 6rpx; border-radius: 16rpx; transition: transform 0.16s ease, background-color 0.16s ease; }
.quick-item:active { transform: scale(0.96); background: #f9fafb; }
.quick-icon-wrap {
  width: 80rpx;
  height: 80rpx;
  border-radius: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.icon-log-bg { background: #eff6ff; }
.icon-schedule-bg { background: #ecfdf5; }
.icon-training-bg { background: #f5f3ff; }
.icon-alert-bg { background: #fef2f2; }
.quick-icon { width: 44rpx; height: 44rpx; transition: transform 0.16s ease; }
.quick-item:active .quick-icon { transform: translateY(-2rpx); }
.quick-text { margin-top: 10rpx; font-size: 22rpx; color: #4b5563; }
.section-head { display: flex; justify-content: space-between; align-items: center; padding: 8rpx 4rpx 16rpx; }
.section-title { font-size: 30rpx; font-weight: 700; color: #111827; }
.section-more { font-size: 22rpx; color: #9ca3af; }
.order-card { border-left: 8rpx solid #f59e0b; }
.waiting-card { border-left-color: #3b82f6; }
.card-press { transition: transform 0.16s ease, box-shadow 0.16s ease; }
.card-press:active { transform: scale(0.985); box-shadow: 0 4rpx 14rpx rgba(31, 41, 55, 0.08); }
.order-row { display: flex; align-items: center; justify-content: space-between; }
.order-name { font-size: 30rpx; font-weight: 700; color: #111827; }
.status-tag { font-size: 20rpx; padding: 6rpx 14rpx; border-radius: 16rpx; }
.status-tag.waiting { background: #e0ecff; color: #1d4ed8; }
.status-tag-pending-service { background: #fef3c7; color: #b45309; }
.status-tag-in-service { background: #dcfce7; color: #166534; }
.order-sub { display: block; margin-top: 8rpx; font-size: 24rpx; color: #4b5563; }
.order-location { display: block; margin-top: 8rpx; font-size: 22rpx; color: #6b7280; }
.order-footer { margin-top: 14rpx; padding-top: 14rpx; border-top: 1rpx solid #f3f4f6; display: flex; justify-content: flex-start; align-items: center; }
.order-date { font-size: 22rpx; color: #9ca3af; }
.log-link { font-size: 22rpx; color: #f59e0b; font-weight: 600; }
.action-row { margin-top: 16rpx; display: flex; gap: 16rpx; }
.reject-btn, .accept-btn { flex: 1; height: 72rpx; border-radius: 14rpx; display: flex; align-items: center; justify-content: center; }
.reject-btn { background: #fff1f2; border: 1rpx solid #fecdd3; }
.accept-btn { background: #22c55e; }
.reject-btn-text { color: #e11d48; font-size: 24rpx; font-weight: 600; }
.accept-btn-text { color: #fff; font-size: 24rpx; font-weight: 600; }
.reject-btn.disabled, .accept-btn.disabled { opacity: 0.55; pointer-events: none; }
.service-action-row { margin-top: 16rpx; }
.start-service-btn,
.write-log-btn { width: 100%; height: 76rpx; border-radius: 16rpx; display: flex; align-items: center; justify-content: center; }
.start-service-btn { background: #f59e0b; }
.start-service-btn-text { color: #fff; font-size: 26rpx; font-weight: 700; }
.start-service-btn.disabled { opacity: 0.55; pointer-events: none; }
.write-log-btn { background: #eef2ff; border: 1rpx solid #c7d2fe; }
.write-log-btn-text { color: #4f46e5; font-size: 26rpx; font-weight: 700; }
.skeleton { animation: pulse 1.3s ease-in-out infinite; }
.sk-line { height: 20rpx; border-radius: 999rpx; background: linear-gradient(90deg, #f3f4f6, #e5e7eb, #f3f4f6); margin-bottom: 14rpx; }
.sk-line:last-child { margin-bottom: 0; }
.w58 { width: 58%; }
.w90 { width: 90%; }
.w35 { width: 35%; }
.empty { text-align: center; color: #9ca3af; font-size: 24rpx; padding: 26rpx 0; }
.empty-tip { display: block; color: #6b7280; font-size: 26rpx; font-weight: 600; }
.empty-sub { display: block; margin-top: 10rpx; font-size: 22rpx; color: #9ca3af; }
@keyframes pulse {
  0% { opacity: 0.8; }
  50% { opacity: 0.45; }
  100% { opacity: 0.8; }
}
</style>
