<template>
  <view class="page">
    <view class="hero card">
      <view class="hero-head">
        <text class="hero-title">本周排班</text>
        <view class="calendar-icon" aria-hidden="true">
          <view class="calendar-ring left"></view>
          <view class="calendar-ring right"></view>
          <view class="calendar-line"></view>
        </view>
      </view>

      <view class="hero-grid">
        <view class="hero-item">
          <text class="hero-k">总班次</text>
          <text class="hero-v">{{ visibleShifts.length }}</text>
        </view>
        <view class="hero-item split">
          <text class="hero-k">白班</text>
          <text class="hero-v">{{ dayCount }}</text>
        </view>
        <view class="hero-item split">
          <text class="hero-k">夜班</text>
          <text class="hero-v">{{ nightCount }}</text>
        </view>
      </view>
    </view>

    <view class="filter-wrap card">
      <view
        v-for="item in quickFilters"
        :key="item.value"
        class="filter-pill"
        :class="{ active: activeFilter === item.value }"
        @click="activeFilter = item.value"
      >
        {{ item.label }}
      </view>
    </view>

    <view class="section-head">
      <text class="section-title">日程列表</text>
      <text class="section-sub">{{ activeFilterLabel }} · {{ visibleShifts.length }} 条</text>
    </view>

    <template v-if="loading">
      <view class="card skeleton" v-for="i in 3" :key="`sk-${i}`">
        <view class="sk-line w50"></view>
        <view class="sk-line w80"></view>
        <view class="sk-line w65"></view>
      </view>
    </template>

    <view v-else-if="visibleShifts.length === 0" class="card empty">
      <text class="empty-title">暂无日程安排</text>
      <text class="empty-sub">可切换“今日 / 本周 / 本月”查看</text>
    </view>

    <view v-else>
      <view
        v-for="s in visibleShifts"
        :key="s.id"
        class="card shift card-press"
        :class="s.type === 'DAY' ? 'border-day' : 'border-night'"
      >
        <view class="shift-top">
          <view>
            <view class="shift-main">
              <text class="shift-date">{{ s.mmdd }}</text>
              <text class="tag" :class="s.type === 'DAY' ? 'tag-day' : 'tag-night'">
                {{ s.type === 'DAY' ? '白班' : '夜班' }}
              </text>
            </view>
            <text class="shift-time">{{ s.startText }} 至 {{ s.endText }}</text>
          </view>
          <text class="clock" :class="s.type === 'DAY' ? 'clock-day' : 'clock-night'">◷</text>
        </view>

        <view class="shift-info">
          <text class="line">🏥 {{ s.hospital }}</text>
          <text class="line">👤 {{ s.patient }}（{{ s.department }} {{ s.bed }}）</text>
          <text class="line">服务：{{ s.serviceName }}</text>
        </view>
      </view>
    </view>
  </view>

  <NurseTabbar active="schedule" />
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { get } from '../../utils/request'
import NurseTabbar from './components/NurseTabbar.vue'

const loading = ref(true)
const rawOrders = ref([])
const activeFilter = ref('today')

const quickFilters = [
  { label: '今日', value: 'today' },
  { label: '本周', value: 'week' },
  { label: '本月', value: 'month' }
]

function pad(n) {
  return String(n).padStart(2, '0')
}

function formatMMDD(date) {
  return `${pad(date.getMonth() + 1)}/${pad(date.getDate())}`
}

function formatDateTime(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function parseDate(v) {
  if (!v) return null
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? null : d
}

function resolveServiceStart(order) {
  return parseDate(order.startDate || order.serviceStartedAt || order.assignedAt || order.createdAt)
}

function resolveServiceEnd(order) {
  return parseDate(order.endDate || order.completedAt || order.startDate || order.serviceStartedAt || order.createdAt)
}

function inferShiftType(startAt) {
  if (!startAt) return 'DAY'
  const hour = startAt.getHours()
  return hour >= 18 || hour < 6 ? 'NIGHT' : 'DAY'
}

function getWeekStart(date) {
  const d = new Date(date)
  const day = d.getDay()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - day)
  return d
}

function getWeekEnd(date) {
  const start = getWeekStart(date)
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  end.setHours(23, 59, 59, 999)
  return end
}

function getMonthStart(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), 1)
  d.setHours(0, 0, 0, 0)
  return d
}

function getMonthEnd(date) {
  const d = new Date(date.getFullYear(), date.getMonth() + 1, 0)
  d.setHours(23, 59, 59, 999)
  return d
}

function intersectsRange(startAt, endAt, rangeStart, rangeEnd) {
  const s = startAt || endAt
  const e = endAt || startAt
  if (!s || !e) return false
  return s <= rangeEnd && e >= rangeStart
}

const allShifts = computed(() => {
  return rawOrders.value
    .filter((o) => ['IN_SERVICE', 'ASSIGNED', 'ACTIVE', 'COMPLETED'].includes(o.status))
    .map((o, idx) => {
      const startAt = parseDate(o.startDate || o.createdAt)
      const endAt = parseDate(o.endDate || o.startDate || o.createdAt)
      const type = inferShiftType(startAt)
      const safeStart = startAt || endAt
      const safeEnd = endAt || startAt
      return {
        id: o.id || o.orderNo || `shift-${idx}`,
        startAt: safeStart,
        endAt: safeEnd,
        mmdd: safeStart ? formatMMDD(safeStart) : '--/--',
        startText: safeStart ? formatDateTime(safeStart) : '--',
        endText: safeEnd ? formatDateTime(safeEnd) : '--',
        type,
        hospital: o.hospitalName || '-',
        department: o.departmentName || '-',
        bed: o.bedNumber || '-',
        patient: o.patientName || '未知患者',
        serviceName: o.serviceName || '护理服务'
      }
    })
    .filter((s) => s.startAt && s.endAt)
    .sort((a, b) => a.startAt - b.startAt)
})

const visibleShifts = computed(() => {
  const now = new Date()

  if (activeFilter.value === 'today') {
    const start = new Date(now)
    start.setHours(0, 0, 0, 0)
    const end = new Date(now)
    end.setHours(23, 59, 59, 999)
    return allShifts.value.filter((s) => intersectsRange(s.startAt, s.endAt, start, end))
  }

  if (activeFilter.value === 'week') {
    const start = getWeekStart(now)
    const end = getWeekEnd(now)
    return allShifts.value.filter((s) => intersectsRange(s.startAt, s.endAt, start, end))
  }

  const monthStart = getMonthStart(now)
  const monthEnd = getMonthEnd(now)
  return allShifts.value.filter((s) => intersectsRange(s.startAt, s.endAt, monthStart, monthEnd))
})

const dayCount = computed(() => visibleShifts.value.filter((s) => s.type === 'DAY').length)
const nightCount = computed(() => visibleShifts.value.filter((s) => s.type === 'NIGHT').length)

const activeFilterLabel = computed(() => {
  const hit = quickFilters.find((x) => x.value === activeFilter.value)
  return hit ? hit.label : '今日'
})

async function loadSchedule() {
  loading.value = true
  try {
    const res = await get('/api/care/nurse/orders', {}, { showLoading: false })
    rawOrders.value = Array.isArray(res) ? res : []
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadSchedule()
})
</script>

<style scoped>
.page { min-height: 100vh; background: #f4f6fb; padding: 24rpx; padding-bottom: 150rpx; }
.card { background: #fff; border-radius: 24rpx; padding: 24rpx; margin-bottom: 18rpx; box-shadow: 0 8rpx 24rpx rgba(31, 41, 55, 0.06); }

.hero { background: linear-gradient(135deg, #f59e0b, #ea580c); color: #fff; border-radius: 28rpx; box-shadow: 0 10rpx 28rpx rgba(234, 88, 12, 0.24); padding: 20rpx; }
.hero-head { display: flex; justify-content: space-between; align-items: center; }
.hero-title { font-size: 30rpx; font-weight: 700; }
.calendar-icon {
  width: 34rpx;
  height: 34rpx;
  border: 3rpx solid #ffffff;
  border-radius: 8rpx;
  position: relative;
  box-sizing: border-box;
  margin-right: 8rpx;
}
.calendar-ring {
  position: absolute;
  top: -6rpx;
  width: 3rpx;
  height: 8rpx;
  border-radius: 999rpx;
  background: #ffffff;
}
.calendar-ring.left { left: 8rpx; }
.calendar-ring.right { right: 8rpx; }
.calendar-line {
  position: absolute;
  left: 5rpx;
  right: 5rpx;
  top: 11rpx;
  height: 3rpx;
  border-radius: 999rpx;
  background: #ffffff;
}

.hero-grid { margin-top: 12rpx; display: flex; border-top: 1rpx solid rgba(255, 255, 255, 0.22); padding-top: 12rpx; }
.hero-item { flex: 1; text-align: center; }
.hero-item.split { border-left: 1rpx solid rgba(255, 255, 255, 0.2); }
.hero-k { display: block; font-size: 20rpx; opacity: 0.82; }
.hero-v { display: block; margin-top: 4rpx; font-size: 34rpx; font-weight: 700; }

.filter-wrap {
  display: flex;
  align-items: center;
  gap: 0;
  padding: 6rpx;
  border-radius: 16rpx;
  background: #ffffff;
  border: 2rpx solid #edf1f5;
  box-shadow: 0 2rpx 10rpx rgba(15, 23, 42, 0.04);
  overflow: hidden;
}
.filter-pill {
  flex: 1;
  text-align: center;
  padding: 12rpx 0;
  border-radius: 8rpx;
  font-size: 24rpx;
  color: #6b7280;
  font-weight: 600;
  background: #ffffff;
  border: 0;
  position: relative;
}
.filter-pill.active {
  color: #ffffff;
  background: linear-gradient(135deg, #f59e0b, #ea580c);
  box-shadow: none;
}

.section-head { display: flex; justify-content: space-between; align-items: center; padding: 6rpx 4rpx 12rpx; }
.section-title { font-size: 30rpx; font-weight: 700; color: #111827; }
.section-sub { font-size: 22rpx; color: #9ca3af; }

.skeleton { animation: pulse 1.3s ease-in-out infinite; }
.sk-line { height: 20rpx; border-radius: 999rpx; background: linear-gradient(90deg, #f3f4f6, #e5e7eb, #f3f4f6); margin-bottom: 14rpx; }
.sk-line:last-child { margin-bottom: 0; }
.w50 { width: 50%; }
.w80 { width: 80%; }
.w65 { width: 65%; }

.shift { border-left: 8rpx solid transparent; }
.border-day { border-left-color: #f59e0b; }
.border-night { border-left-color: #6366f1; }
.shift-top { display: flex; justify-content: space-between; align-items: flex-start; }
.shift-main { display: flex; align-items: center; gap: 12rpx; }
.shift-date { font-size: 30rpx; font-weight: 700; color: #111827; }
.tag { font-size: 20rpx; padding: 6rpx 12rpx; border-radius: 12rpx; font-weight: 600; }
.tag-day { background: #fff7ed; color: #ea580c; }
.tag-night { background: #eef2ff; color: #4338ca; }
.shift-time { display: block; margin-top: 8rpx; font-size: 22rpx; color: #6b7280; line-height: 1.4; }
.clock { font-size: 32rpx; }
.clock-day { color: #f59e0b; }
.clock-night { color: #6366f1; }
.shift-info { margin-top: 16rpx; padding-top: 14rpx; border-top: 1rpx solid #f3f4f6; }
.line { display: block; font-size: 22rpx; color: #4b5563; margin-top: 6rpx; }
.line:first-child { margin-top: 0; }

.empty { text-align: center; padding: 36rpx 20rpx; }
.empty-title { display: block; color: #6b7280; font-size: 26rpx; font-weight: 600; }
.empty-sub { display: block; margin-top: 10rpx; color: #9ca3af; font-size: 22rpx; }

.card-press { transition: transform 0.16s ease, box-shadow 0.16s ease; }
.card-press:active { transform: scale(0.985); box-shadow: 0 4rpx 14rpx rgba(31, 41, 55, 0.08); }

@keyframes pulse {
  0% { opacity: 0.8; }
  50% { opacity: 0.45; }
  100% { opacity: 0.8; }
}
</style>
