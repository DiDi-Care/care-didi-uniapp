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
            <view v-if="logBadgeCount > 0" class="badge">{{ logBadgeCount > 99 ? '99+' : logBadgeCount }}</view>
          </view>
          <text class="quick-text">护理日志</text>
        </view>
        <view class="quick-item" @click="go('/pages/nurse/schedule')">
          <view class="quick-icon-wrap icon-schedule-bg">
            <image class="quick-icon" src="/static/nurse/icon-schedule.svg" mode="aspectFit" />
          </view>
          <text class="quick-text">我的排班</text>
        </view>
        <view class="quick-item" @click="goTeamDashboard">
          <view class="quick-icon-wrap icon-training-bg">
            <image class="quick-icon" src="/static/nurse/icon-training.svg" mode="aspectFit" />
          </view>
          <text class="quick-text">班组管理</text>
        </view>
        <view class="quick-item" @click="go('/pages/nurse/report')">
          <view class="quick-icon-wrap icon-alert-bg">
            <image class="quick-icon" src="/static/nurse/icon-alert.svg" mode="aspectFit" />
          </view>
          <text class="quick-text">异常上报</text>
        </view>
      </view>

      <view class="section-head">
        <text class="section-title">待接单</text>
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
      <view v-else v-for="item in waitingAcceptOrders" :key="`wait-${item.id}`" class="order-card card card-press waiting-card" @click="go(`/pages/nurse/order-detail?id=${item.id}&from=home`)">
        <view v-if="item.careMode === 'TEAM' || item.status === 'WAITING_TEAM_ACCEPT'" class="home-team-bar">
          <text class="home-team-badge">免陪照护</text>
          <text class="home-team-name">{{ item.teamName || '班组' }}</text>
        </view>
        <view class="order-row">
          <view>
            <text class="order-name">{{ item.serviceName || '护理服务' }}</text>
            <text class="order-sub">{{ formatPatientMeta(item) }}</text>
            <text class="order-location">{{ formatLocation(item) }}</text>
          </view>
          <view class="order-row-right">
            <text class="status-tag" :style="getStatusBadgeStyle(item.status)">{{ getStatusLabel(item.status) }}</text>
            <image class="arrow-icon" src="/static/manager/icon-arrow-right.png" mode="aspectFit" />
          </view>
        </view>
        <view class="order-footer">
          <view class="order-time-wrap">
            <text class="order-date">开始时间：{{ formatDateTime(item.startDate || item.serviceStartedAt || item.createdAt) }}</text>
            <text class="order-date">结束时间：{{ formatDateTime(item.endDate) }}</text>
          </view>
          <text class="order-amount">{{ formatAmount(item) }}</text>
        </view>
        <view v-if="item.status === 'WAITING_NURSE_ACCEPT'" class="action-row">
          <view class="reject-btn" :class="{ disabled: handlingOrderId === item.id }" @click="handleReject(item)">
            <text class="reject-btn-text">拒绝</text>
          </view>
          <view class="accept-btn" :class="{ disabled: handlingOrderId === item.id }" @click="handleAccept(item)">
            <text class="accept-btn-text">接受</text>
          </view>
        </view>
        <view v-else-if="item.status === 'WAITING_TEAM_ACCEPT' && isTeamLeader" class="action-row">
          <view class="reject-btn" :class="{ disabled: handlingOrderId === item.id }" @click.stop="handleTeamReject(item)">
            <text class="reject-btn-text">拒绝</text>
          </view>
          <view class="accept-btn" :class="{ disabled: handlingOrderId === item.id }" @click.stop="handleTeamAccept(item)">
            <text class="accept-btn-text">确认接单</text>
          </view>
        </view>
        <view v-else-if="item.status === 'WAITING_TEAM_ACCEPT'" class="action-row">
          <text class="team-wait-hint">等待组长确认接单</text>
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
      <view v-else-if="!loading" v-for="item in activeOrders" :key="item.id" class="order-card card card-press" @click="go(`/pages/nurse/order-detail?id=${item.id}&from=home`)">
        <!-- 班组信息栏 -->
        <view v-if="item.isTeamOrder || item.careMode === 'TEAM'" class="home-team-bar">
          <text class="home-team-badge">免陪照护</text>
          <text class="home-team-name">{{ item.teamName || '班组' }}</text>
          <text class="home-team-sep">·</text>
          <text v-if="item.isMyDuty" class="home-team-my">我负责</text>
          <template v-else>
            <text class="home-team-who">负责：{{ item.nurseName || '-' }}</text>
            <text v-if="item.nursePhone" class="home-team-phone" @click.stop="callPhone(item.nursePhone)">{{ item.nursePhone }}</text>
          </template>
          <text v-if="item.shiftCount > 0" class="home-team-shift-count">换班{{ item.shiftCount }}次</text>
        </view>
        <view class="order-row">
          <view>
            <text class="order-name">{{ item.serviceName || '护理服务' }}</text>
            <text class="order-sub">{{ formatPatientMeta(item) }}</text>
            <text class="order-location">{{ formatLocation(item) }}</text>
          </view>
          <view class="order-row-right">
            <text class="status-tag" :style="getStatusBadgeStyle(item.status)">
              {{ getStatusLabel(item.status) }}
            </text>
            <image class="arrow-icon" src="/static/manager/icon-arrow-right.png" mode="aspectFit" />
          </view>
        </view>
        <view class="order-footer">
          <view class="order-time-wrap">
            <text class="order-date">开始时间：{{ formatDateTime(item.startDate || item.serviceStartedAt || item.createdAt) }}</text>
            <text class="order-date">结束时间：{{ formatDateTime(item.endDate) }}</text>
          </view>
          <text class="order-amount">{{ formatAmount(item) }}</text>
        </view>
        <view class="service-action-row" @click.stop>
          <view
            v-if="item.status === 'PENDING_SERVICE' && (item.careMode !== 'TEAM' || item.isMyDuty)"
            class="start-service-btn"
            :class="{ disabled: handlingOrderId === item.id }"
            @click.stop="handleStartService(item)"
          >
            <text class="start-service-btn-text">开始服务</text>
          </view>
          <template v-else-if="item.status === 'IN_SERVICE'">
            <view class="service-double-row">
              <view
                v-if="(item.careMode !== 'TEAM' || isTeamLeader) && item.hasAnyLog"
                class="finish-service-btn"
                :class="{ disabled: !item.hasApprovedLog || item.hasPendingTasks || handlingOrderId === item.id }"
                @click.stop="handleCompleteService(item)"
              >
                <text class="finish-service-btn-text">{{ getCompleteLabel(item) }}</text>
              </view>
              <view
                v-if="(item.isTeamOrder || item.careMode === 'TEAM') && item.isMyDuty"
                class="shift-change-btn"
                @click.stop="go(`/pages/nurse/shift-change?orderId=${item.id}`)"
              >
                <text class="shift-change-btn-text">换班</text>
              </view>
              <view
                v-if="item.careMode !== 'TEAM' || item.isMyDuty"
                class="write-log-btn"
                @click.stop="go(`/pages/nurse/service-log-add?orderId=${item.id}&patientName=${encodeURIComponent(item.patientName || '')}`)"
              >
                <text class="write-log-btn-text">添加护理日志</text>
              </view>
            </view>
          </template>
        </view>
      </view>
    </view>

  </view>

  <!-- 班组选择弹窗 -->
  <view v-if="showTeamPicker" class="tp-mask" @click="showTeamPicker = false">
    <view class="tp-sheet" @click.stop>
      <view class="tp-header">
        <text class="tp-title">选择班组</text>
        <text class="tp-close" @click="showTeamPicker = false">✕</text>
      </view>
      <view v-if="teamListLoading" class="tp-loading"><text class="tp-loading-text">加载中...</text></view>
      <view v-else-if="myTeamList.length === 0" class="tp-empty"><text class="tp-loading-text">暂无班组</text></view>
      <view v-else>
        <view v-for="t in myTeamList" :key="t.id" class="tp-item" @click="onSelectTeam(t)">
          <view class="tp-item-left">
            <view class="tp-avatar" :class="t.isLeader ? 'tp-avatar-leader' : ''">
              <text class="tp-avatar-text">{{ (t.teamName || '?')[0] }}</text>
            </view>
            <view class="tp-info">
              <view class="tp-name-row">
                <text class="tp-name">{{ t.teamName }}</text>
                <text v-if="t.isLeader" class="tp-leader-tag">组长</text>
              </view>
              <text class="tp-meta">{{ t.hospitalName || '' }}{{ t.departmentName ? ' · ' + t.departmentName : '' }}</text>
            </view>
          </view>
          <text class="tp-arrow">›</text>
        </view>
      </view>
    </view>
  </view>

  <NurseTabbar active="home" />
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { get, post, patch } from '../../utils/request'
import { getStatusLabel, getStatusBadgeStyle } from '../../utils/order-status.js'
import NurseTabbar from './components/NurseTabbar.vue'

const nurseName = ref('李阿姨')
const nurseRating = ref(4.9)
const isTeamLeader = ref(false)
const nurseTeamId = ref('')
const serviceHours = ref(0)
const todayIncome = ref('0.00')
const monthIncome = ref('0.00')
const orders = ref([])
const loading = ref(true)
const handlingOrderId = ref('')
const logBadgeCount = ref(0)
const showTeamPicker = ref(false)
const myTeamList = ref([])
const teamListLoading = ref(false)

const waitingAcceptOrders = computed(() => orders.value.filter(i => ['WAITING_TEAM_ACCEPT', 'WAITING_NURSE_ACCEPT'].includes(i.status)))
const activeOrders = computed(() => orders.value.filter(i => ['PENDING_SERVICE', 'IN_SERVICE'].includes(i.status)))
const displayNurseName = computed(() => {
  const name = String(nurseName.value || '').trim()
  return name || '李阿姨'
})

onMounted(() => {
  const raw = uni.getStorageSync('userInfo')
  if (raw) {
    try {
      const u = JSON.parse(raw)
      nurseName.value = u.nurseName || u.name || '李阿姨'
      nurseRating.value = Number(u.nurseRating || 4.9)
      isTeamLeader.value = u.teamRole === 'LEADER'
      nurseTeamId.value = u.teamId || ''
    } catch (e) {}
  }
})

onShow(async () => {
  loading.value = true
  await loadOrders()
  await Promise.all([loadNurseStats(), loadLogBadge()])
  loading.value = false
})

async function loadOrders() {
  const res = await get('/api/care/nurse/orders', {
    statuses: 'WAITING_TEAM_ACCEPT,WAITING_NURSE_ACCEPT,PENDING_SERVICE,IN_SERVICE'
  }, { showLoading: false })
  orders.value = Array.isArray(res) ? res : []
}

async function loadNurseStats() {
  const res = await get('/api/care/nurse/stats', {}, { showLoading: false })
  const stats = res && typeof res === 'object' ? res : {}
  serviceHours.value = Number(stats.serviceHours || 0)
  todayIncome.value = Number(stats.todayIncome || 0).toFixed(2)
  monthIncome.value = Number(stats.monthIncome || 0).toFixed(2)
  if (stats.rating != null) nurseRating.value = Number(stats.rating)
}

async function loadLogBadge() {
  try {
    const res = await get('/api/care/nurse/log-stats', {}, { showLoading: false, showError: false })
    const rejectedTotal = Number(res?.rejectedCount || 0)
    const approvedTotal = Number(res?.approvedCount || 0)
    const pendingTasks = Number(res?.pendingTasksTotal || 0)
    const rc = res?.readCounts || {}
    const unreadRejected = Math.max(0, rejectedTotal - Number(rc.REJECTED || 0))
    const unreadApproved = Math.max(0, approvedTotal - Number(rc.APPROVED || 0))
    logBadgeCount.value = unreadRejected + unreadApproved + pendingTasks
  } catch (e) {
    logBadgeCount.value = 0
  }
}

async function handleAccept(item) {
  if (!item?.id || handlingOrderId.value) return
  handlingOrderId.value = item.id
  try {
    await post('/api/care/nurse/orders/accept', { orderId: item.id }, { showLoading: true })
    uni.showToast({ title: '已接单', icon: 'success' })
    await loadOrders()
    await loadNurseStats()
  } catch (e) {
  } finally {
    handlingOrderId.value = ''
  }
}

async function handleReject(item) {
  if (!item?.id || handlingOrderId.value) return

  const confirmRes = await new Promise(resolve => {
    uni.showModal({
      title: '确认拒绝',
      content: '确认要拒绝该服务单吗？',
      confirmText: '确认拒绝',
      cancelText: '取消',
      success: resolve,
      fail: () => resolve({ confirm: false })
    })
  })
  if (!confirmRes?.confirm) return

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

async function handleTeamAccept(item) {
  if (!item?.id || handlingOrderId.value) return
  const userInfo = JSON.parse(uni.getStorageSync('userInfo') || '{}')
  handlingOrderId.value = item.id
  try {
    await post('/api/care/dispatch/team-accept', {
      orderId: item.id,
      acceptedBy: userInfo.nurseId || userInfo.id || '',
      acceptedByName: userInfo.name || userInfo.nurseName || ''
    }, { showLoading: true })
    uni.showToast({ title: '已接单，已自动分配当班护工', icon: 'success' })
    await loadOrders()
  } catch (e) {
    uni.showToast({ title: e?.message || '接单失败', icon: 'none' })
  } finally {
    handlingOrderId.value = ''
  }
}

async function handleTeamReject(item) {
  if (!item?.id || handlingOrderId.value) return
  const confirmRes = await new Promise(resolve => {
    uni.showModal({
      title: '拒绝接单',
      content: '确认要拒绝该班组订单吗？拒绝后将退回给项目经理重新派单。',
      confirmText: '确认拒绝',
      cancelText: '取消',
      success: resolve,
      fail: () => resolve({ confirm: false })
    })
  })
  if (!confirmRes?.confirm) return
  const userInfo = JSON.parse(uni.getStorageSync('userInfo') || '{}')
  handlingOrderId.value = item.id
  try {
    await post('/api/care/dispatch/team-reject', {
      orderId: item.id,
      rejectedBy: userInfo.nurseId || userInfo.id || '',
      rejectedByName: userInfo.name || userInfo.nurseName || '',
      reason: '班组长拒绝接单'
    }, { showLoading: true })
    uni.showToast({ title: '已拒绝', icon: 'none' })
    await loadOrders()
  } catch (e) {
    uni.showToast({ title: e?.message || '操作失败', icon: 'none' })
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

function getCompleteLabel(item) {
  if (item.hasPendingTasks) return '有待整改任务'
  if (!item.hasApprovedLog) return '待审核'
  return '完成服务'
}

async function handleCompleteService(item) {
  if (!item?.id || handlingOrderId.value) return
  if (!item.hasApprovedLog) {
    uni.showToast({ title: '护理日志待审核中，请等待质检员审核', icon: 'none' })
    return
  }
  if (item.hasPendingTasks) {
    uni.showToast({ title: '存在未完成的质检整改任务，请先处理', icon: 'none' })
    return
  }

  const confirmRes = await new Promise(resolve => {
    uni.showModal({
      title: '确认完成',
      content: '确认该服务已完成吗？完成后订单将变为已完成状态。',
      confirmText: '确认完成',
      cancelText: '取消',
      success: resolve,
      fail: () => resolve({ confirm: false })
    })
  })
  if (!confirmRes?.confirm) return

  handlingOrderId.value = item.id
  try {
    await patch(`/api/care/orders/${item.id}/status`, { status: 'COMPLETED' }, { showLoading: true })
    uni.showToast({ title: '已完成服务', icon: 'success' })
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

async function goTeamDashboard() {
  showTeamPicker.value = true
  teamListLoading.value = true
  try {
    const res = await get('/api/care/nurse/my-teams', {}, { showLoading: false, showError: false })
    const list = Array.isArray(res) ? res : []
    if (list.length === 0 && nurseTeamId.value) {
      list.push({ id: nurseTeamId.value, teamName: '我的班组', isLeader: isTeamLeader.value })
    }
    myTeamList.value = list
    if (list.length === 1) {
      showTeamPicker.value = false
      go(`/pages/nurse/team-dashboard?teamId=${list[0].id}&isLeader=${list[0].isLeader ? 1 : 0}`)
    }
  } catch (e) {
    if (nurseTeamId.value) {
      myTeamList.value = [{ id: nurseTeamId.value, teamName: '我的班组', isLeader: isTeamLeader.value }]
    } else {
      uni.showToast({ title: '您暂未加入班组', icon: 'none' })
      showTeamPicker.value = false
    }
  } finally {
    teamListLoading.value = false
  }
}

function onSelectTeam(t) {
  showTeamPicker.value = false
  go(`/pages/nurse/team-dashboard?teamId=${t.id}&isLeader=${t.isLeader ? 1 : 0}`)
}

function callPhone(phone) {
  if (!phone) return
  uni.makePhoneCall({ phoneNumber: phone })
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

function formatAmount(item) {
  const raw = item?.dispatchCommission ?? item?.commission ?? item?.actualPayment ?? item?.totalPrice
  const num = Number(raw)
  if (!Number.isFinite(num)) return '¥0.00'
  return `¥${num.toFixed(2)}`
}

function formatPatientMeta(item) {
  const name = item?.patientName || '未知患者'
  const gender = item?.patientGender || '-'
  const agePart = item?.patientAge ? `${item.patientAge}岁` : '-'
  return `${name} · ${gender} · ${agePart}`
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

/* 首页班组信息栏 */
.home-team-bar { display: flex; align-items: center; gap: 8rpx; flex-wrap: wrap; margin-bottom: 12rpx; padding-bottom: 12rpx; border-bottom: 1rpx solid #f3f4f6; }
.home-team-badge { font-size: 18rpx; padding: 2rpx 10rpx; border-radius: 8rpx; background: #ede9fe; color: #7c3aed; font-weight: 600; }
.home-team-name { font-size: 22rpx; color: #7c3aed; font-weight: 600; }
.home-team-sep { font-size: 22rpx; color: #d1d5db; }
.home-team-my { font-size: 20rpx; padding: 2rpx 10rpx; border-radius: 8rpx; background: #dcfce7; color: #16a34a; font-weight: 600; }
.home-team-who { font-size: 22rpx; color: #6b7280; }
.home-team-phone { font-size: 22rpx; color: #3b82f6; text-decoration: underline; margin-left: 4rpx; }
.home-team-shift-count { font-size: 18rpx; color: #9ca3af; margin-left: auto; }
.shift-change-btn { flex: 1; background: linear-gradient(135deg, #3b82f6, #1d4ed8); border-radius: 14rpx; height: 74rpx; display: flex; align-items: center; justify-content: center; }
.shift-change-btn:active { transform: scale(0.97); }
.shift-change-btn-text { font-size: 28rpx; font-weight: 600; color: #fff; }
.quick-item { display: flex; flex-direction: column; align-items: center; padding: 10rpx 6rpx; border-radius: 16rpx; transition: transform 0.16s ease, background-color 0.16s ease; }
.quick-item:active { transform: scale(0.96); background: #f9fafb; }
.quick-icon-wrap {
  position: relative;
  width: 80rpx;
  height: 80rpx;
  border-radius: 24rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.badge {
  position: absolute;
  top: -10rpx;
  right: -14rpx;
  min-width: 32rpx;
  height: 32rpx;
  line-height: 32rpx;
  padding: 0 8rpx;
  border-radius: 32rpx;
  background: #ef4444;
  color: #fff;
  font-size: 20rpx;
  font-weight: 700;
  text-align: center;
  box-shadow: 0 4rpx 12rpx rgba(239, 68, 68, 0.4);
  z-index: 10;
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
.order-row-right { display: flex; align-items: center; gap: 10rpx; flex-shrink: 0; }
.arrow-icon { width: 28rpx; height: 28rpx; opacity: 0.5; }
.order-name { font-size: 30rpx; font-weight: 700; color: #111827; }
.status-tag { font-size: 20rpx; padding: 6rpx 14rpx; border-radius: 16rpx; }
.order-sub { display: block; margin-top: 8rpx; font-size: 24rpx; color: #4b5563; }
.order-location { display: block; margin-top: 8rpx; font-size: 22rpx; color: #6b7280; }
.order-footer { margin-top: 14rpx; padding-top: 14rpx; border-top: 1rpx solid #f3f4f6; display: flex; justify-content: space-between; align-items: flex-start; gap: 12rpx; }
.order-time-wrap { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6rpx; }
.order-date { display: block; font-size: 22rpx; color: #9ca3af; line-height: 1.4; }
.order-amount { font-size: 24rpx; color: #ea580c; font-weight: 700; flex-shrink: 0; margin-top: 2rpx; }
.log-link { font-size: 22rpx; color: #f59e0b; font-weight: 600; }
.action-row { margin-top: 16rpx; display: flex; gap: 16rpx; }
.reject-btn, .accept-btn { flex: 1; height: 74rpx; border-radius: 16rpx; display: flex; align-items: center; justify-content: center; }
.reject-btn { background: #fff1f2; border: 1rpx solid #fecdd3; }
.accept-btn {
  background: linear-gradient(135deg, #f59e0b, #ea580c);
  box-shadow: 0 10rpx 30rpx rgba(234, 88, 12, 0.3);
}
.reject-btn-text { color: #e11d48; font-size: 24rpx; font-weight: 600; }
.accept-btn-text { color: #fff; font-size: 28rpx; font-weight: 700; }
.reject-btn.disabled, .accept-btn.disabled { opacity: 0.55; pointer-events: none; }
.team-wait-hint { flex: 1; text-align: center; font-size: 24rpx; color: #d97706; padding: 16rpx 0; background: #fef3c7; border-radius: 12rpx; }
.service-action-row { margin-top: 16rpx; }
.service-double-row { width: 100%; display: flex; gap: 16rpx; }
.start-service-btn,
.write-log-btn,
.finish-service-btn { width: 100%; height: 74rpx; border-radius: 16rpx; display: flex; align-items: center; justify-content: center; }
.start-service-btn {
  background: linear-gradient(135deg, #f59e0b, #ea580c);
  box-shadow: 0 10rpx 30rpx rgba(234, 88, 12, 0.3);
}
.start-service-btn-text { color: #fff; font-size: 28rpx; font-weight: 700; }
.start-service-btn.disabled { opacity: 0.55; pointer-events: none; }
.finish-service-btn {
  flex: 1;
  background: #dcfce7;
  border: 1rpx solid #86efac;
}
.finish-service-btn-text { color: #166534; font-size: 28rpx; font-weight: 700; }
.finish-service-btn.disabled { opacity: 0.55; }
.write-log-btn {
  flex: 1;
  background: linear-gradient(135deg, #f59e0b, #ea580c);
  box-shadow: 0 10rpx 30rpx rgba(234, 88, 12, 0.3);
}
.write-log-btn-text { color: #fff; font-size: 28rpx; font-weight: 700; }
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

/* 班组选择弹窗 */
.tp-mask { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.45); z-index: 3000; display: flex; align-items: flex-end; }
.tp-sheet { width: 100%; background: #fff; border-radius: 28rpx 28rpx 0 0; padding: 0 0 calc(24rpx + env(safe-area-inset-bottom)); max-height: 70vh; overflow-y: auto; }
.tp-header { display: flex; justify-content: space-between; align-items: center; padding: 28rpx 32rpx 16rpx; border-bottom: 1rpx solid #f3f4f6; position: sticky; top: 0; background: #fff; z-index: 1; }
.tp-title { font-size: 32rpx; font-weight: 700; color: #1f2937; }
.tp-close { font-size: 36rpx; color: #9ca3af; padding: 8rpx; }
.tp-loading, .tp-empty { text-align: center; padding: 60rpx 0; }
.tp-loading-text { font-size: 26rpx; color: #9ca3af; }
.tp-item { display: flex; align-items: center; justify-content: space-between; padding: 24rpx 32rpx; border-bottom: 1rpx solid #f9fafb; }
.tp-item:active { background: #f9fafb; }
.tp-item-left { display: flex; align-items: center; gap: 20rpx; flex: 1; }
.tp-avatar { width: 72rpx; height: 72rpx; border-radius: 20rpx; background: linear-gradient(135deg, #3b82f6, #1d4ed8); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.tp-avatar-leader { background: linear-gradient(135deg, #f59e0b, #ea580c) !important; }
.tp-avatar-text { font-size: 30rpx; color: #fff; font-weight: 700; }
.tp-info { display: flex; flex-direction: column; gap: 4rpx; }
.tp-name-row { display: flex; align-items: center; gap: 8rpx; }
.tp-name { font-size: 28rpx; font-weight: 600; color: #1f2937; }
.tp-leader-tag { font-size: 18rpx; padding: 2rpx 10rpx; border-radius: 8rpx; background: #fef3c7; color: #d97706; }
.tp-meta { font-size: 22rpx; color: #6b7280; }
.tp-arrow { font-size: 36rpx; color: #d1d5db; }
</style>
