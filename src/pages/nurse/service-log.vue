<template>
  <view class="page">
    <!-- 筛选栏 -->
    <view class="filter-bar">
      <view
        :class="['filter-btn', logFilter === 'ALL' ? 'filter-active' : '']"
        @click="logFilter = 'ALL'"
      >
        <text class="filter-btn-text">全部记录</text>
      </view>
      <view
        :class="['filter-btn', logFilter === 'ABNORMAL' ? 'filter-active-red' : '']"
        @click="logFilter = 'ABNORMAL'"
      >
        <text class="filter-btn-text">异常记录</text>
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
      <text class="empty-tip">{{ logFilter === 'ABNORMAL' ? '暂无异常记录' : '暂无护理日志' }}</text>
      <text class="empty-sub">完成服务后可在此查看护理记录</text>
    </view>

    <!-- 日志列表 -->
    <view v-else class="log-list">
      <view
        v-for="item in filteredLogs"
        :key="item.id"
        class="card log-card card-press"
        :class="{ 'abnormal-card': item.status === 'ABNORMAL' }"
      >
        <!-- 异常标识条 -->
        <view v-if="item.status === 'ABNORMAL'" class="abnormal-bar"></view>
        <view class="log-top">
          <view class="log-top-left">
            <text class="log-service">{{ item.serviceName || item.order?.serviceName || '护理服务' }}</text>
            <text class="log-type-tag">{{ item.careItems || item.logType || '日常护理' }}</text>
          </view>
          <text class="log-date">{{ formatDate(item.createdAt) }}</text>
        </view>
        <text class="log-patient">{{ formatPatientMeta(item) }}</text>
        <text class="log-location">{{ formatLocation(item) }}</text>
        <text class="log-content">{{ item.content || '-' }}</text>
        <view v-if="item.status === 'ABNORMAL'" class="abnormal-tip">
          <image class="abnormal-icon" src="/static/nurse/icon-warning.png" mode="aspectFit" />
          <text class="abnormal-text">异常情况已记录</text>
        </view>
        <view class="log-bottom">
          <text class="log-status" :class="getAuditClass(item.status)">{{ getAuditText(item.status) }}</text>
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
import { ref, computed } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { get } from '../../utils/request'
import NurseTabbar from './components/NurseTabbar.vue'

const logs = ref([])
const loading = ref(true)
const logFilter = ref('ALL')
let orderIdFromQuery = ''

const filteredLogs = computed(() => {
  if (logFilter.value === 'ALL') return logs.value
  return logs.value.filter(l => l.status === 'ABNORMAL')
})

onLoad((options) => {
  orderIdFromQuery = options?.orderId || ''
})

onShow(() => {
  loadLogs()
})

async function loadLogs() {
  loading.value = true
  const params = {}
  if (orderIdFromQuery) params.orderId = orderIdFromQuery
  const res = await get('/api/care/nurse/logs', params, { showLoading: false })
  logs.value = Array.isArray(res) ? res : []
  loading.value = false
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
  const map = {
    PENDING_AUDIT: '待审核',
    APPROVED: '已通过',
    REJECTED: '已驳回',
    ABNORMAL: '异常'
  }
  return map[status] || '待审核'
}

function getAuditClass(status) {
  if (status === 'APPROVED') return 'audit-approved'
  if (status === 'REJECTED') return 'audit-rejected'
  if (status === 'ABNORMAL') return 'audit-abnormal'
  return 'audit-pending'
}
</script>

<style scoped>
.page { min-height: 100vh; background: #f4f6fb; padding: 24rpx; padding-bottom: 180rpx; }

.filter-bar {
  display: flex;
  gap: 16rpx;
  margin-bottom: 20rpx;
}
.filter-btn {
  flex: 1;
  height: 72rpx;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
  box-shadow: 0 4rpx 12rpx rgba(31, 41, 55, 0.05);
  transition: all 0.2s ease;
}
.filter-btn-text { font-size: 26rpx; font-weight: 600; color: #6b7280; }
.filter-active { background: linear-gradient(135deg, #f59e0b, #ea580c); }
.filter-active .filter-btn-text { color: #fff; }
.filter-active-red { background: #ef4444; }
.filter-active-red .filter-btn-text { color: #fff; }

.card { background: #fff; border-radius: 24rpx; padding: 24rpx; margin-bottom: 18rpx; box-shadow: 0 8rpx 24rpx rgba(31, 41, 55, 0.06); }

.log-list { display: flex; flex-direction: column; }

.log-card { position: relative; overflow: hidden; }
.abnormal-card { border-left: 6rpx solid #ef4444; }
.abnormal-bar { display: none; }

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
.log-content {
  display: block;
  font-size: 24rpx;
  color: #4b5563;
  line-height: 1.7;
  margin-top: 10rpx;
  margin-bottom: 12rpx;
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
.log-hospital { font-size: 22rpx; color: #9ca3af; }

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
