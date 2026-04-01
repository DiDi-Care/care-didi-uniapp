<template>
  <view class="page">
    <view v-if="loading" class="card empty"><text class="empty-tip">加载中...</text></view>
    <template v-else>
      <!-- 班组头部 -->
      <view class="card team-header">
        <view class="th-top">
          <text class="th-name">{{ team.teamName || '-' }}</text>
          <text class="th-badge">{{ team.shiftPattern === 'THREE_SHIFT' ? '三班制' : '两班制' }}</text>
        </view>
        <text class="th-sub">{{ team.hospitalName }} · {{ team.departmentName }}</text>
      </view>

      <!-- 统计卡片 -->
      <view class="stats-row">
        <view class="stat-card">
          <text class="stat-num">{{ members.length }}</text>
          <text class="stat-label">班组成员</text>
        </view>
        <view class="stat-card">
          <text class="stat-num">{{ onDutyCount }}</text>
          <text class="stat-label">今日在班</text>
        </view>
        <view class="stat-card">
          <text class="stat-num">{{ patients.length }}</text>
          <text class="stat-label">服务患者</text>
        </view>
        <view class="stat-card">
          <text class="stat-num">{{ todayShiftCount }}</text>
          <text class="stat-label">今日换班</text>
        </view>
      </view>

      <!-- 成员列表 -->
      <view class="card">
        <view class="card-header">
          <text class="card-title">班组成员</text>
        </view>
        <view v-for="m in members" :key="m.id" class="member-item">
          <view class="member-avatar" :class="m.teamRole === 'LEADER' ? 'avatar-leader' : ''">
            <text class="member-avatar-text">{{ (m.name || '?')[0] }}</text>
          </view>
          <view class="member-info">
            <view class="member-name-row">
              <text class="member-name">{{ m.name }}</text>
              <text v-if="m.teamRole === 'LEADER'" class="leader-tag">组长</text>
            </view>
            <text class="member-meta">
              {{ m.currentShift === 'DAY' ? '今日白班' : m.currentShift === 'NIGHT' ? '今日夜班' : '今日不当班' }} ·
              {{ m.status === 'BUSY' ? '服务中' : m.status === 'IDLE' ? '空闲' : m.status === 'LEAVE' ? '请假' : '休息中' }}
            </text>
          </view>
          <view class="member-status-dot" :class="m.status === 'BUSY' ? 'dot-busy' : m.status === 'IDLE' ? 'dot-idle' : 'dot-off'"></view>
        </view>
      </view>

      <!-- 在服务患者 -->
      <view class="card">
        <view class="card-header">
          <text class="card-title">在服务患者</text>
          <text class="card-count">{{ patients.length }}人</text>
        </view>
        <view v-if="patients.length === 0" class="empty-inline"><text class="empty-tip">暂无在服务患者</text></view>
        <view v-else v-for="p in patients" :key="p.id" class="patient-item">
          <view class="patient-main">
            <text class="patient-name">{{ p.name || '-' }}</text>
            <text class="patient-bed">{{ p.bedNumber ? p.bedNumber + '床' : '' }}</text>
          </view>
          <view class="patient-sub">
            <text class="patient-service">{{ p.serviceName || '' }}</text>
            <text v-if="p.nurseName" class="patient-nurse">护工：{{ p.nurseName }}</text>
          </view>
        </view>
      </view>

      <!-- 快捷入口 -->
      <view class="shortcut-row">
        <view class="shortcut-btn" @click="goSchedule">
          <text class="shortcut-text">排班管理</text>
        </view>
        <view class="shortcut-btn" @click="goHandovers">
          <text class="shortcut-text">交班记录</text>
        </view>
      </view>
    </template>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { get } from '../../utils/request'

const loading = ref(true)
const team = ref({})
const members = ref([])
const patients = ref([])
const todayShiftCount = ref(0)
const isLeader = ref(false)

let teamId = ''

const onDutyCount = computed(() => {
  return members.value.filter(m => m.status === 'BUSY' || m.currentShift === 'DAY' || m.currentShift === 'NIGHT').length
})

let nurseId = ''

onLoad((options) => {
  teamId = options?.teamId || ''
  isLeader.value = options?.isLeader === '1'
  const nurseInfo = (() => { try { return JSON.parse(uni.getStorageSync('nurseInfo') || uni.getStorageSync('userInfo') || '{}') } catch { return {} } })()
  nurseId = nurseInfo?.id || nurseInfo?.nurseId || ''
  if (!teamId && nurseInfo?.teamId) teamId = nurseInfo.teamId
})

onShow(() => {
  if (teamId) loadData()
})

async function loadData() {
  loading.value = true
  try {
    const res = await get(`/api/care/teams/${teamId}`)
    team.value = res?.team || {}
    members.value = Array.isArray(res?.members) ? res.members : []
    patients.value = Array.isArray(res?.patients) ? res.patients : []

    if (nurseId && members.value.length > 0) {
      const me = members.value.find(m => String(m.id) === String(nurseId) || String(m.nurseId) === String(nurseId))
      if (me) isLeader.value = me.teamRole === 'LEADER'
    }

    const changes = teamId
      ? await get(`/api/care/nurse/shift-change/history?teamId=${encodeURIComponent(teamId)}`, {}, { showLoading: false, showError: false })
      : []
    const todayKey = (() => {
      const d = new Date()
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    })()
    todayShiftCount.value = Array.isArray(changes)
      ? changes.filter(c => {
          if (!c?.changeTime) return false
          const cd = new Date(c.changeTime)
          const k = `${cd.getFullYear()}-${String(cd.getMonth() + 1).padStart(2, '0')}-${String(cd.getDate()).padStart(2, '0')}`
          return k === todayKey
        }).length
      : 0
  } catch (e) {
    // ignore
  } finally {
    loading.value = false
  }
}

function goSchedule() {
  uni.navigateTo({ url: `/pages/nurse/team-schedule?teamId=${teamId}&isLeader=${isLeader.value ? 1 : 0}` })
}
function goHandovers() {
  uni.navigateTo({ url: `/pages/nurse/shift-change-history?teamId=${encodeURIComponent(teamId)}` })
}
</script>

<style scoped>
.page { min-height: 100vh; background: #f4f6fb; padding: 24rpx; padding-bottom: 40rpx; }
.card { background: #fff; border-radius: 24rpx; padding: 24rpx; margin-bottom: 18rpx; box-shadow: 0 8rpx 24rpx rgba(31,41,55,0.06); }
.empty { text-align: center; padding: 60rpx 0; }
.empty-tip { font-size: 26rpx; color: #9ca3af; }
.empty-inline { padding: 20rpx 0; text-align: center; }

.team-header { }
.th-top { display: flex; align-items: center; gap: 12rpx; margin-bottom: 8rpx; }
.th-name { font-size: 34rpx; font-weight: 700; color: #1f2937; }
.th-badge { font-size: 20rpx; padding: 4rpx 16rpx; border-radius: 20rpx; background: #ede9fe; color: #7c3aed; }
.th-sub { font-size: 24rpx; color: #6b7280; }

.stats-row { display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 12rpx; margin-bottom: 18rpx; }
.stat-card { background: #fff; border-radius: 16rpx; padding: 20rpx 0; text-align: center; box-shadow: 0 4rpx 12rpx rgba(0,0,0,0.04); }
.stat-num { display: block; font-size: 36rpx; font-weight: 700; color: #1f2937; }
.stat-label { display: block; font-size: 20rpx; color: #9ca3af; margin-top: 4rpx; }

.card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16rpx; }
.card-title { font-size: 28rpx; font-weight: 700; color: #1f2937; }
.card-count { font-size: 22rpx; color: #9ca3af; }

.member-item { display: flex; align-items: center; gap: 16rpx; padding: 14rpx 0; border-bottom: 1rpx solid #f9fafb; }
.member-item:last-child { border-bottom: none; }
.member-avatar { width: 64rpx; height: 64rpx; border-radius: 50%; background: linear-gradient(135deg, #3b82f6, #1d4ed8); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.avatar-leader { background: linear-gradient(135deg, #f59e0b, #ea580c) !important; }
.member-avatar-text { font-size: 26rpx; color: #fff; font-weight: 700; }
.member-info { flex: 1; }
.member-name-row { display: flex; align-items: center; gap: 8rpx; }
.member-name { font-size: 28rpx; font-weight: 600; color: #1f2937; }
.leader-tag { font-size: 18rpx; padding: 2rpx 10rpx; border-radius: 8rpx; background: #fef3c7; color: #d97706; }
.member-meta { font-size: 22rpx; color: #6b7280; margin-top: 4rpx; display: block; }
.member-status-dot { width: 16rpx; height: 16rpx; border-radius: 50%; flex-shrink: 0; }
.dot-busy { background: #22c55e; }
.dot-idle { background: #3b82f6; }
.dot-off { background: #d1d5db; }

.patient-item { display: flex; flex-direction: column; gap: 6rpx; padding: 14rpx 0; border-bottom: 1rpx solid #f3f4f6; }
.patient-item:last-child { border-bottom: none; }
.patient-main { display: flex; align-items: center; gap: 12rpx; }
.patient-name { font-size: 26rpx; color: #1f2937; font-weight: 600; }
.patient-bed { font-size: 22rpx; color: #6b7280; background: #f3f4f6; padding: 2rpx 12rpx; border-radius: 8rpx; }
.patient-sub { display: flex; gap: 16rpx; }
.patient-service { font-size: 22rpx; color: #9ca3af; }
.patient-nurse { font-size: 22rpx; color: #7c3aed; }

.shortcut-row { display: flex; gap: 16rpx; }
.shortcut-btn { flex: 1; background: #fff; border-radius: 16rpx; padding: 28rpx 0; text-align: center; box-shadow: 0 4rpx 12rpx rgba(0,0,0,0.04); }
.shortcut-btn:active { transform: scale(0.97); background: #fafafa; }
.shortcut-text { font-size: 28rpx; font-weight: 600; color: #1f2937; }
</style>
