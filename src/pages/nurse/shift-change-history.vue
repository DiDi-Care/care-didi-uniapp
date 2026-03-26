<template>
  <view class="page">
    <!-- 订单摘要 -->
    <view class="card summary-card" v-if="orderInfo">
      <text class="summary-title">{{ orderInfo.patientName || '患者' }}{{ orderInfo.bedNumber ? ' · ' + orderInfo.bedNumber + '床' : '' }}</text>
      <text class="summary-sub">{{ orderInfo.serviceName || '免陪照护' }} · 换班{{ periods.length > 0 ? periods.length - 1 : 0 }}次</text>
    </view>

    <!-- Tab -->
    <view class="tab-bar">
      <view :class="['tab-item', activeTab === 'periods' ? 'tab-active' : '']" @click="activeTab = 'periods'">
        <text class="tab-text">经手记录</text>
      </view>
      <view :class="['tab-item', activeTab === 'details' ? 'tab-active' : '']" @click="activeTab = 'details'">
        <text class="tab-text">交接详情</text>
      </view>
    </view>

    <!-- 经手记录时间轴 -->
    <view v-if="activeTab === 'periods'" class="timeline">
      <view v-if="loading" class="card empty"><text class="empty-tip">加载中...</text></view>
      <view v-else-if="periods.length === 0" class="card empty"><text class="empty-tip">暂无经手记录</text></view>
      <view v-else v-for="(p, idx) in periods" :key="p.id" class="timeline-item">
        <view class="timeline-dot" :class="{ 'dot-active': !p.periodEnd }"></view>
        <view v-if="idx < periods.length - 1" class="timeline-line"></view>
        <view class="timeline-content card">
          <view class="period-header">
            <text class="period-nurse">{{ p.nurseName }}</text>
            <text class="period-shift-badge" :class="p.shiftType === 'DAY' ? 'shift-day' : 'shift-night'">
              {{ p.shiftType === 'DAY' ? '白班' : p.shiftType === 'NIGHT' ? '晚班' : '-' }}
            </text>
            <text v-if="!p.periodEnd" class="period-status-active">服务中</text>
            <text v-else class="period-status-done">已结束</text>
          </view>
          <view class="period-time">
            <text class="period-time-text">{{ formatDt(p.periodStart) }} ~ {{ p.periodEnd ? formatDt(p.periodEnd) : '至今' }}</text>
          </view>
          <view class="period-meta-row">
            <text class="period-meta" v-if="p.durationMinutes">时长：{{ formatDuration(p.durationMinutes) }}</text>
            <text class="period-meta">日志：{{ p.logCount || 0 }}条</text>
            <text class="period-meta" v-if="p.patientConditionAtEnd">离手状态：{{ conditionLabel(p.patientConditionAtEnd) }}</text>
          </view>
          <text class="period-source">{{ sourceLabel(p.sourceType) }}</text>
        </view>
      </view>
    </view>

    <!-- 交接详情列表 -->
    <view v-if="activeTab === 'details'" class="detail-list">
      <view v-if="loading" class="card empty"><text class="empty-tip">加载中...</text></view>
      <view v-else-if="changes.length === 0" class="card empty"><text class="empty-tip">暂无换班交接记录</text></view>
      <view v-else v-for="c in changes" :key="c.id" class="card change-card" @click="toggleExpand(c.id)">
        <view class="change-header">
          <text class="change-time">{{ formatDt(c.changeTime) }}</text>
          <text :class="['change-status-badge', c.status === 'ACCEPTED' ? 'cs-accepted' : c.status === 'PENDING' ? 'cs-pending' : 'cs-rejected']">
            {{ c.status === 'ACCEPTED' ? '已确认' : c.status === 'PENDING' ? '待确认' : '已拒绝' }}
          </text>
        </view>
        <view class="change-nurses">
          <text class="change-nurse-out">{{ c.outgoingNurseName || '-' }}</text>
          <text class="change-arrow">→</text>
          <text class="change-nurse-in">{{ c.incomingNurseName || '-' }}</text>
        </view>
        <view class="change-vitals">
          <text class="vital-item" v-if="c.temperature">体温{{ c.temperature }}℃</text>
          <text class="vital-item" v-if="c.bloodPressureHigh">血压{{ c.bloodPressureHigh }}/{{ c.bloodPressureLow }}</text>
          <text class="vital-item" v-if="c.heartRate">心率{{ c.heartRate }}</text>
          <text class="vital-item">{{ conditionLabel(c.overallCondition) }}</text>
        </view>

        <!-- 展开详情 -->
        <view v-if="expandedId === c.id" class="change-expanded">
          <view class="expanded-section" v-if="c.skinCondition">
            <text class="expanded-label">皮肤情况</text><text class="expanded-val">{{ c.skinCondition }}</text>
          </view>
          <view class="expanded-section" v-if="c.tubeCondition">
            <text class="expanded-label">管路情况</text><text class="expanded-val">{{ c.tubeCondition }}</text>
          </view>
          <view class="expanded-section" v-if="c.dietCondition">
            <text class="expanded-label">饮食情况</text><text class="expanded-val">{{ c.dietCondition }}</text>
          </view>
          <view class="expanded-section" v-if="c.excretionCondition">
            <text class="expanded-label">排泄情况</text><text class="expanded-val">{{ c.excretionCondition }}</text>
          </view>
          <view class="expanded-section" v-if="c.safetyEmotion">
            <text class="expanded-label">安全/情绪</text><text class="expanded-val">{{ c.safetyEmotion }}</text>
          </view>
          <view class="expanded-section" v-if="c.medicationRecord">
            <text class="expanded-label">用药记录</text><text class="expanded-val">{{ c.medicationRecord }}</text>
          </view>
          <view class="expanded-section" v-if="c.keyNotes">
            <text class="expanded-label">重点事项</text><text class="expanded-val expanded-val-highlight">{{ c.keyNotes }}</text>
          </view>
        </view>
        <text v-if="expandedId !== c.id" class="expand-hint">点击展开详情</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { get } from '../../utils/request'

const activeTab = ref('periods')
const loading = ref(true)
const periods = ref([])
const changes = ref([])
const orderInfo = ref(null)
const expandedId = ref('')

let orderId = ''
let teamId = ''

onLoad(async (options) => {
  orderId = options?.orderId || ''
  teamId = options?.teamId || ''
  if (!orderId && !teamId) { loading.value = false; return }
  loading.value = true
  try {
    if (orderId) {
      const [pRes, cRes, oRes] = await Promise.all([
        get('/api/care/nurse/order-periods', { orderId }),
        get('/api/care/nurse/shift-change/history', { orderId }),
        get(`/api/care/orders/${orderId}`)
      ])
      periods.value = Array.isArray(pRes) ? pRes : []
      changes.value = Array.isArray(cRes) ? cRes : []
      orderInfo.value = oRes
    } else if (teamId) {
      const [pRes, cRes, tRes] = await Promise.all([
        get('/api/care/nurse/order-periods', { teamId }),
        get('/api/care/nurse/shift-change/history', { teamId }),
        get(`/api/care/teams/${teamId}`)
      ])
      periods.value = Array.isArray(pRes) ? pRes : []
      changes.value = Array.isArray(cRes) ? cRes : []
      const team = tRes?.team || tRes || {}
      orderInfo.value = { patientName: team.teamName || '班组', bedNumber: '', serviceName: `${team.hospitalName || ''} · ${team.departmentName || ''}` }
    }
  } catch (e) {
    // ignore
  } finally {
    loading.value = false
  }
})

function toggleExpand(id) {
  expandedId.value = expandedId.value === id ? '' : id
}

function formatDt(v) {
  if (!v) return '-'
  const d = new Date(v)
  if (isNaN(d.getTime())) return String(v)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const mi = String(d.getMinutes()).padStart(2, '0')
  return `${mm}-${dd} ${hh}:${mi}`
}

function formatDuration(mins) {
  if (!mins) return '-'
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return h > 0 ? `${h}h${m > 0 ? m + 'min' : ''}` : `${m}min`
}

function conditionLabel(v) {
  const map = { STABLE: '稳定', IMPROVING: '好转', WORSENING: '加重', CRITICAL: '危重' }
  return map[v] || v || '-'
}
function sourceLabel(v) {
  const map = { INITIAL_ASSIGN: '首次派单', SHIFT_CHANGE: '换班接入', REASSIGN: '重新派单' }
  return map[v] || v || '-'
}
</script>

<style scoped>
.page { min-height: 100vh; background: #f4f6fb; padding: 24rpx; padding-bottom: 40rpx; }
.card { background: #fff; border-radius: 24rpx; padding: 24rpx; margin-bottom: 18rpx; box-shadow: 0 8rpx 24rpx rgba(31,41,55,0.06); }
.empty { text-align: center; padding: 40rpx 0; }
.empty-tip { font-size: 26rpx; color: #9ca3af; }

.summary-card { display: flex; flex-direction: column; gap: 6rpx; }
.summary-title { font-size: 30rpx; font-weight: 700; color: #1f2937; }
.summary-sub { font-size: 24rpx; color: #6b7280; }

.tab-bar { display: flex; background: #fff; border-radius: 16rpx; padding: 6rpx; margin-bottom: 20rpx; box-shadow: 0 4rpx 12rpx rgba(0,0,0,0.04); }
.tab-item { flex: 1; text-align: center; padding: 16rpx 0; border-radius: 12rpx; transition: all 0.2s; }
.tab-active { background: linear-gradient(135deg, #f59e0b, #ea580c); }
.tab-text { font-size: 26rpx; font-weight: 600; color: #6b7280; }
.tab-active .tab-text { color: #fff; }

/* 时间轴 */
.timeline { position: relative; padding-left: 40rpx; }
.timeline-item { position: relative; margin-bottom: 0; }
.timeline-dot { position: absolute; left: -40rpx; top: 28rpx; width: 20rpx; height: 20rpx; border-radius: 50%; background: #d1d5db; border: 4rpx solid #fff; z-index: 2; }
.dot-active { background: #22c55e; box-shadow: 0 0 0 6rpx rgba(34,197,94,0.2); }
.timeline-line { position: absolute; left: -32rpx; top: 52rpx; bottom: -4rpx; width: 4rpx; background: #e5e7eb; z-index: 1; }
.timeline-content { margin-left: 8rpx; }

.period-header { display: flex; align-items: center; gap: 10rpx; margin-bottom: 8rpx; }
.period-nurse { font-size: 28rpx; font-weight: 700; color: #1f2937; }
.period-shift-badge { font-size: 20rpx; padding: 4rpx 14rpx; border-radius: 20rpx; }
.shift-day { background: #fef3c7; color: #d97706; }
.shift-night { background: #dbeafe; color: #2563eb; }
.period-status-active { font-size: 20rpx; padding: 4rpx 14rpx; border-radius: 20rpx; background: #dcfce7; color: #16a34a; margin-left: auto; }
.period-status-done { font-size: 20rpx; padding: 4rpx 14rpx; border-radius: 20rpx; background: #f3f4f6; color: #6b7280; margin-left: auto; }
.period-time { margin-bottom: 8rpx; }
.period-time-text { font-size: 22rpx; color: #6b7280; }
.period-meta-row { display: flex; gap: 16rpx; flex-wrap: wrap; margin-bottom: 6rpx; }
.period-meta { font-size: 22rpx; color: #9ca3af; }
.period-source { font-size: 20rpx; color: #d1d5db; }

/* 交接详情 */
.change-card { transition: all 0.2s; }
.change-card:active { transform: scale(0.99); }
.change-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10rpx; }
.change-time { font-size: 24rpx; color: #6b7280; font-weight: 600; }
.change-status-badge { font-size: 20rpx; padding: 4rpx 14rpx; border-radius: 20rpx; }
.cs-accepted { background: #dcfce7; color: #16a34a; }
.cs-pending { background: #fef3c7; color: #d97706; }
.cs-rejected { background: #fee2e2; color: #dc2626; }
.change-nurses { display: flex; align-items: center; gap: 12rpx; margin-bottom: 10rpx; }
.change-nurse-out { font-size: 28rpx; font-weight: 700; color: #6b7280; }
.change-arrow { font-size: 28rpx; color: #d1d5db; }
.change-nurse-in { font-size: 28rpx; font-weight: 700; color: #1f2937; }
.change-vitals { display: flex; gap: 12rpx; flex-wrap: wrap; }
.vital-item { font-size: 22rpx; color: #6b7280; background: #f9fafb; padding: 4rpx 12rpx; border-radius: 8rpx; }
.expand-hint { display: block; text-align: center; font-size: 22rpx; color: #d1d5db; margin-top: 12rpx; }

.change-expanded { margin-top: 16rpx; padding-top: 16rpx; border-top: 2rpx solid #f3f4f6; }
.expanded-section { margin-bottom: 12rpx; }
.expanded-label { display: block; font-size: 22rpx; color: #9ca3af; margin-bottom: 4rpx; }
.expanded-val { display: block; font-size: 24rpx; color: #374151; line-height: 1.6; }
.expanded-val-highlight { color: #ea580c; font-weight: 600; }
</style>
