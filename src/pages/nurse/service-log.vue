<template>
  <view class="page">
    <!-- 状态 Tab 筛选栏 -->
    <view class="filter-box">
      <view class="filter-tabs">
        <view
          v-for="tab in filterTabs"
          :key="tab.key"
          class="filter-tab"
          :class="{ 'filter-tab-active': logFilter === tab.key }"
          @click="onTabClick(tab.key)"
        >
          <text class="filter-tab-text">{{ tab.label }}</text>
          <view v-if="tab.count > 0" class="filter-tab-badge">{{ tab.count > 99 ? '99+' : tab.count }}</view>
        </view>
      </view>
    </view>

    <!-- 加载骨架 -->
    <template v-if="loading">
      <view class="card skeleton" v-for="i in 3" :key="`sk-${i}`">
        <view class="sk-line w55"></view>
        <view class="sk-line w92"></view>
        <view class="sk-line w35"></view>
      </view>
    </template>

    <!-- 空状态 -->
    <view v-else-if="filteredLogs.length === 0" class="empty-wrap">
      <text class="empty-icon">📋</text>
      <text class="empty-tip">{{ emptyTip }}</text>
      <text class="empty-sub">完成服务后可在此查看护理记录</text>
    </view>

    <!-- 日志列表 -->
    <view v-else class="log-list">
      <view
        v-for="item in filteredLogs"
        :key="item.id"
        class="card log-card card-press"
        :class="{
          'abnormal-card': item.isAbnormal,
          'rejected-card': item.status === 'REJECTED'
        }"
        @click="goDetail(item)"
      >
        <view v-if="getTaskCount(item) > 0" class="log-card-badge">
          <text class="log-card-badge-text">{{ getTaskCount(item) > 99 ? '99+' : getTaskCount(item) }}</text>
        </view>
        <view class="log-top">
          <view class="log-top-left">
            <text class="log-service">{{ item.serviceName || item.order?.serviceName || '护理服务' }}</text>
            <text class="log-type-tag">{{ item.careItems || item.logType || '日常护理' }}</text>
          </view>
          <text class="log-date">{{ formatDate(item.createdAt) }}</text>
        </view>
        <text class="log-patient">{{ formatPatientMeta(item) }}</text>
        <text class="log-location">{{ formatLocation(item) }}</text>
        <text class="log-content-line">{{ item.content || '-' }}</text>
        <view v-if="item.isAbnormal" class="abnormal-tip">
          <image class="abnormal-icon" src="/static/nurse/icon-warning.png" mode="aspectFit" />
          <text class="abnormal-text">异常情况已记录</text>
        </view>
        <view class="log-bottom">
          <text class="log-status" :class="getAuditClass(item.status)">{{ getAuditText(item.status) }}</text>
          <text class="go-detail">查看详情 ›</text>
        </view>
      </view>
    </view>

    <!-- 悬浮添加按钮 -->
    <view class="fab" @click="goAdd">
      <image class="fab-icon" src="/static/nurse/icon-add.png" mode="aspectFit" />
    </view>
  </view>
  <NurseTabbar active="home" />
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { get } from '../../utils/request'
import NurseTabbar from './components/NurseTabbar.vue'

const logs = ref([])
const logStats = ref({ rejectedCount: 0, approvedCount: 0, pendingTasksByLogId: {} })
const loading = ref(true)
const logFilter = ref('ALL')
const readCounts = ref({ REJECTED: 0, APPROVED: 0 })
let orderIdFromQuery = ''

function loadReadCounts() {
  try {
    const raw = uni.getStorageSync('nurse_log_read_counts')
    if (raw) readCounts.value = JSON.parse(raw)
  } catch (e) {}
}

function saveReadCounts() {
  uni.setStorageSync('nurse_log_read_counts', JSON.stringify(readCounts.value))
}

function getUnreadCount(key) {
  const total = key === 'REJECTED' ? logStats.value.rejectedCount : logStats.value.approvedCount
  const read = readCounts.value[key] || 0
  return Math.max(0, total - read)
}

function onTabClick(key) {
  logFilter.value = key
  if (key === 'REJECTED' || key === 'APPROVED') {
    const total = key === 'REJECTED' ? logStats.value.rejectedCount : logStats.value.approvedCount
    readCounts.value[key] = total
    saveReadCounts()
  }
}

const filterTabs = computed(() => [
  { key: 'ALL', label: '全部', count: 0 },
  { key: 'REJECTED', label: '已驳回', count: getUnreadCount('REJECTED') },
  { key: 'APPROVED', label: '已通过', count: getUnreadCount('APPROVED') },
])

const filteredLogs = computed(() => {
  if (logFilter.value === 'ALL') return logs.value
  return logs.value.filter(l => l.status === logFilter.value)
})

const emptyTip = computed(() => {
  const m = { REJECTED: '暂无驳回记录', APPROVED: '暂无已通过记录' }
  return m[logFilter.value] || '暂无护理日志'
})

onLoad((options) => {
  orderIdFromQuery = options?.orderId || ''
  loadReadCounts()
})

onShow(() => {
  loadLogs()
})

async function loadLogs() {
  loading.value = true
  const params = {}
  if (orderIdFromQuery) params.orderId = orderIdFromQuery
  const [logRes, statsRes] = await Promise.all([
    get('/api/care/nurse/logs', params, { showLoading: false }),
    get('/api/care/nurse/log-stats', {}, { showLoading: false, showError: false }).catch(() => ({}))
  ])
  logs.value = Array.isArray(logRes) ? logRes : []
  logStats.value = {
    rejectedCount: statsRes?.rejectedCount || 0,
    approvedCount: statsRes?.approvedCount || 0,
    pendingTasksByLogId: statsRes?.pendingTasksByLogId || {}
  }
  loading.value = false
}

function getTaskCount(item) {
  return logStats.value.pendingTasksByLogId[item.id] || 0
}

function goDetail(item) {
  uni.navigateTo({ url: `/pages/nurse/service-log-detail?id=${item.id}` })
}

function goAdd() {
  let url = '/pages/nurse/service-log-add'
  if (orderIdFromQuery) {
    url += `?orderId=${orderIdFromQuery}`
  }
  uni.navigateTo({ url })
}

function formatDate(v) {
  if (!v) return '-'
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return String(v)
  const M = String(d.getMonth() + 1).padStart(2, '0')
  const D = String(d.getDate()).padStart(2, '0')
  const h = String(d.getHours()).padStart(2, '0')
  const m = String(d.getMinutes()).padStart(2, '0')
  return `${M}-${D} ${h}:${m}`
}

function formatPatientMeta(item) {
  const name = item?.patientName || item?.order?.patientName || '未知患者'
  const gender = item?.patientGender || item?.order?.patientGender || '-'
  const age = item?.patientAge || item?.order?.patientAge
  return `${name} · ${gender} · ${age ? `${age}岁` : '-'}`
}

function formatLocation(item) {
  const hospital = item?.hospitalName || item?.order?.hospitalName || '未知医院'
  const dept = item?.departmentName || item?.order?.departmentName || item?.order?.department || '未知科室'
  const bed = item?.bedNumber || item?.order?.bedNumber || '-'
  return `${hospital} · ${dept} · ${bed}床`
}

function getAuditText(status) {
  const map = { PENDING_AUDIT: '待审核', APPROVED: '已通过', REJECTED: '已驳回' }
  return map[status] || '待审核'
}

function getAuditClass(status) {
  if (status === 'APPROVED') return 'audit-approved'
  if (status === 'REJECTED') return 'audit-rejected'
  return 'audit-pending'
}
</script>

<style scoped>
.page { min-height: 100vh; background: #f4f6fb; padding: 24rpx; padding-bottom: 180rpx; }

/* Filter Tabs */
.filter-box { margin-bottom: 20rpx; }
.filter-tabs {
  display: flex;
  background: #fff;
  border-radius: 20rpx;
  padding: 8rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
}
.filter-tab {
  flex: 1;
  position: relative;
  text-align: center;
  padding: 14rpx 8rpx;
  border-radius: 12rpx;
  transition: all 0.2s;
}
.filter-tab:active { opacity: 0.7; }
.filter-tab-text { font-size: 24rpx; font-weight: 500; color: #6b7280; }
.filter-tab-active { background: linear-gradient(135deg, #f59e0b, #ea580c); box-shadow: 0 2rpx 8rpx rgba(234, 88, 12, 0.3); }
.filter-tab-active .filter-tab-text { color: #fff; font-weight: 600; }
.filter-tab-badge {
  position: absolute;
  top: 2rpx;
  right: 4rpx;
  min-width: 28rpx;
  height: 28rpx;
  line-height: 28rpx;
  padding: 0 6rpx;
  border-radius: 28rpx;
  background: #ef4444;
  color: #fff;
  font-size: 18rpx;
  font-weight: 700;
  text-align: center;
}
.filter-tab-active .filter-tab-badge { background: #fff; color: #ea580c; }

.card { background: #fff; border-radius: 24rpx; padding: 24rpx; margin-bottom: 18rpx; box-shadow: 0 8rpx 24rpx rgba(31, 41, 55, 0.06); }

.log-list { display: flex; flex-direction: column; }

.log-card { position: relative; overflow: visible; }
.abnormal-card { border-left: 6rpx solid #ef4444; }
.rejected-card { border-left: 6rpx solid #f59e0b; }
.log-card-badge {
  position: absolute;
  top: -12rpx;
  right: -8rpx;
  min-width: 36rpx;
  height: 36rpx;
  line-height: 36rpx;
  padding: 0 10rpx;
  border-radius: 36rpx;
  background: #ef4444;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4rpx 12rpx rgba(239, 68, 68, 0.4);
  z-index: 10;
}
.log-card-badge-text { color: #fff; font-size: 20rpx; font-weight: 700; }

.log-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12rpx; }
.log-top-left { display: flex; align-items: center; gap: 12rpx; flex: 1; }
.log-service { font-size: 28rpx; font-weight: 700; color: #111827; }
.log-type-tag {
  font-size: 20rpx;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
  background: #f3f4f6;
  color: #6b7280;
  max-width: 240rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.log-date { font-size: 22rpx; color: #9ca3af; white-space: nowrap; margin-left: 12rpx; }
.log-patient { display: block; margin-top: 8rpx; font-size: 24rpx; font-weight: 600; color: #374151; line-height: 1.5; }
.log-location { display: block; margin-top: 6rpx; font-size: 22rpx; color: #6b7280; line-height: 1.5; }
.log-content-line {
  display: block;
  font-size: 24rpx;
  color: #4b5563;
  line-height: 1.7;
  margin-top: 10rpx;
  margin-bottom: 12rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.abnormal-tip {
  display: flex;
  align-items: center;
  gap: 8rpx;
  margin-bottom: 10rpx;
}
.abnormal-icon { width: 24rpx; height: 24rpx; }
.abnormal-text { font-size: 22rpx; color: #ef4444; }

.log-bottom { display: flex; justify-content: space-between; align-items: center; padding-top: 12rpx; border-top: 1rpx solid #f3f4f6; }
.log-status { font-size: 22rpx; padding: 4rpx 14rpx; border-radius: 8rpx; }
.audit-pending { background: #fef3c7; color: #b45309; }
.audit-approved { background: #dcfce7; color: #166534; }
.audit-rejected { background: #fef2f2; color: #dc2626; }
.audit-abnormal { background: #fef2f2; color: #dc2626; }
.go-detail { font-size: 22rpx; color: #f59e0b; font-weight: 600; }

.fab {
  position: fixed;
  right: 40rpx;
  bottom: 200rpx;
  width: 100rpx;
  height: 100rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #f59e0b, #ea580c);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 10rpx 30rpx rgba(234, 88, 12, 0.35);
  transition: transform 0.16s ease;
  z-index: 100;
}
.fab:active { transform: scale(0.92); }
.fab-icon { width: 44rpx; height: 44rpx; }

.card-press { transition: transform 0.16s ease, box-shadow 0.16s ease; }
.card-press:active { transform: scale(0.985); box-shadow: 0 4rpx 14rpx rgba(31, 41, 55, 0.08); }

.empty-wrap { text-align: center; padding: 80rpx 0; }
.empty-icon { display: block; font-size: 80rpx; margin-bottom: 20rpx; }
.empty-tip { display: block; color: #6b7280; font-size: 28rpx; font-weight: 600; }
.empty-sub { display: block; margin-top: 10rpx; font-size: 24rpx; color: #9ca3af; }

.skeleton { animation: pulse 1.3s ease-in-out infinite; }
.sk-line { height: 20rpx; border-radius: 999rpx; background: linear-gradient(90deg, #f3f4f6, #e5e7eb, #f3f4f6); margin-bottom: 14rpx; }
.sk-line:last-child { margin-bottom: 0; }
.w55 { width: 55%; }
.w92 { width: 92%; }
.w35 { width: 35%; }
@keyframes pulse {
  0% { opacity: 0.8; }
  50% { opacity: 0.45; }
  100% { opacity: 0.8; }
}
</style>
