<template>
  <view class="page">
    <!-- 视图模式切换 -->
    <view class="card view-switch">
      <view :class="['view-tab', viewMode === 'week' ? 'view-tab-active' : '']" @click="viewMode = 'week'">
        <text class="view-tab-text">按周</text>
      </view>
      <view :class="['view-tab', viewMode === 'month' ? 'view-tab-active' : '']" @click="viewMode = 'month'">
        <text class="view-tab-text">按月</text>
      </view>
    </view>

    <!-- 周选择器 -->
    <view v-if="viewMode === 'week'" class="card week-nav">
      <view class="week-btn" @click="changeWeek(-1)"><text class="week-btn-text">‹</text></view>
      <text class="week-label">{{ weekLabel }}</text>
      <view class="week-btn" @click="changeWeek(1)"><text class="week-btn-text">›</text></view>
    </view>

    <!-- 月选择器 -->
    <view v-if="viewMode === 'month'" class="card week-nav">
      <view class="week-btn" @click="changeMonth(-1)"><text class="week-btn-text">‹</text></view>
      <text class="week-label">{{ monthLabel }}</text>
      <view class="week-btn" @click="changeMonth(1)"><text class="week-btn-text">›</text></view>
    </view>

    <!-- 排班网格 -->
    <view class="card schedule-card">
      <scroll-view scroll-x class="schedule-scroll">
        <view class="schedule-grid">
          <view class="grid-header">
            <view class="grid-cell grid-cell-date header-cell"><text class="cell-text header-text">日期</text></view>
            <view class="grid-cell header-cell"><text class="cell-text header-text">白班</text></view>
            <view class="grid-cell header-cell"><text class="cell-text header-text">夜班</text></view>
            <view class="grid-cell grid-cell-status header-cell"><text class="cell-text header-text">状态</text></view>
          </view>

          <view v-for="d in displayDays" :key="d.key" class="grid-row" :class="{ 'row-today': d.isToday }">
            <view class="grid-cell grid-cell-date">
              <text class="date-weekday">{{ d.weekday }}</text>
              <text class="date-text">{{ d.date }}</text>
            </view>
            <view class="grid-cell" @click="isLeader ? openPicker('day', d.key) : null">
              <view v-if="getSchedule(d.key, 'day')" class="nurse-chip nurse-chip-day">
                <text class="nurse-chip-text">{{ getSchedule(d.key, 'day') }}</text>
              </view>
              <text v-else-if="isLeader" class="assign-hint">+ 指派</text>
              <text v-else class="empty-cell">-</text>
            </view>
            <view class="grid-cell" @click="isLeader ? openPicker('night', d.key) : null">
              <view v-if="getSchedule(d.key, 'night')" class="nurse-chip nurse-chip-night">
                <text class="nurse-chip-text">{{ getSchedule(d.key, 'night') }}</text>
              </view>
              <text v-else-if="isLeader" class="assign-hint">+ 指派</text>
              <text v-else class="empty-cell">-</text>
            </view>
            <view class="grid-cell grid-cell-status">
              <text :class="['status-dot', getScheduleStatus(d.key) === 'PUBLISHED' ? 'dot-published' : 'dot-draft']"></text>
            </view>
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 图例 -->
    <view class="card legend-card">
      <view class="legend-item"><view class="legend-dot shift-day-bg"></view><text class="legend-text">白班</text></view>
      <view class="legend-item"><view class="legend-dot shift-night-bg"></view><text class="legend-text">夜班</text></view>
      <view class="legend-item"><view class="legend-dot dot-published"></view><text class="legend-text">已发布</text></view>
      <view class="legend-item"><view class="legend-dot dot-draft"></view><text class="legend-text">草稿</text></view>
    </view>

    <!-- 组长操作栏 -->
    <view v-if="isLeader" class="bottom-bar">
      <view class="btn-publish" :class="{ disabled: saving }" @click="publishSchedule">
        <text class="btn-text">{{ saving ? '处理中...' : '发布排班' }}</text>
      </view>
      <view class="btn-save" :class="{ disabled: saving }" @click="saveSchedule">
        <text class="btn-text">{{ saving ? '处理中...' : '保存草稿' }}</text>
      </view>
    </view>

    <!-- 选择护工弹窗 -->
    <view v-if="showPicker" class="popup-mask" @click="showPicker = false">
      <view class="popup-sheet" @click.stop>
        <view class="popup-header">
          <text class="popup-title">{{ pickerShift === 'day' ? '指派白班护工' : '指派夜班护工' }}</text>
          <text class="popup-close" @click="showPicker = false">✕</text>
        </view>
        <text class="popup-date-label">{{ pickerDate }}</text>
        <scroll-view scroll-y class="popup-list">
          <view class="nurse-option" @click="assignNurse(null)">
            <text class="nurse-option-text" style="color: #9ca3af;">清除指派</text>
          </view>
          <view v-for="m in members" :key="m.id"
            :class="['nurse-option', isAssigned(m.id) ? 'nurse-option-selected' : '']"
            @click="assignNurse(m)">
            <view class="nurse-avatar-mini"><text class="nurse-avatar-text-mini">{{ (m.name || '?')[0] }}</text></view>
            <view class="nurse-option-info">
              <text class="nurse-option-name">{{ m.name }}</text>
              <text class="nurse-option-meta">{{ m.teamRole === 'LEADER' ? '组长' : '成员' }}</text>
            </view>
            <view v-if="isAssigned(m.id)" class="nurse-check-mini"><text class="nurse-check-text-mini">✓</text></view>
          </view>
        </scroll-view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { get, post } from '../../utils/request'

const members = ref([])
const scheduleMap = ref({})
const weekOffset = ref(0)
const monthOffset = ref(0)
const viewMode = ref('week')
const isLeader = ref(false)
const saving = ref(false)
const showPicker = ref(false)
const pickerShift = ref('day')
const pickerDate = ref('')
let teamId = ''

const WEEKDAY_LABELS = ['周日','周一','周二','周三','周四','周五','周六']

function getMonday(offset) {
  const d = new Date()
  d.setDate(d.getDate() - d.getDay() + 1 + offset * 7)
  d.setHours(0, 0, 0, 0)
  return d
}

function fmtKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}

/** 后端 Jackson 常为 yyyy-MM-dd HH:mm:ss，部分浏览器无法解析带空格的日期字符串 */
function scheduleDateToKey(raw) {
  if (raw == null || raw === '') return ''
  if (typeof raw === 'string') {
    const m = raw.trim().match(/^(\d{4})-(\d{2})-(\d{2})/)
    if (m) return `${m[1]}-${m[2]}-${m[3]}`
  }
  const d = new Date(raw)
  if (Number.isNaN(d.getTime())) return ''
  return fmtKey(d)
}

const todayKey = fmtKey(new Date())

const weekDays = computed(() => {
  const base = getMonday(weekOffset.value)
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(base)
    d.setDate(d.getDate() + i)
    const key = fmtKey(d)
    return {
      key,
      weekday: WEEKDAY_LABELS[d.getDay()],
      date: `${d.getMonth()+1}/${d.getDate()}`,
      isToday: key === todayKey
    }
  })
})

const monthDays = computed(() => {
  const now = new Date()
  const y = now.getFullYear()
  const m = now.getMonth() + monthOffset.value
  const first = new Date(y, m, 1)
  const last = new Date(y, m + 1, 0)
  const days = []
  for (let i = 1; i <= last.getDate(); i++) {
    const d = new Date(y, m, i)
    const key = fmtKey(d)
    days.push({
      key,
      weekday: WEEKDAY_LABELS[d.getDay()],
      date: `${d.getMonth()+1}/${d.getDate()}`,
      isToday: key === todayKey
    })
  }
  return days
})

const displayDays = computed(() => viewMode.value === 'week' ? weekDays.value : monthDays.value)

const weekLabel = computed(() => {
  if (!weekDays.value.length) return ''
  return `${weekDays.value[0].key} ~ ${weekDays.value[6].key}`
})

const monthLabel = computed(() => {
  const now = new Date()
  const d = new Date(now.getFullYear(), now.getMonth() + monthOffset.value, 1)
  return `${d.getFullYear()}年${d.getMonth()+1}月`
})

onLoad(async (options) => {
  teamId = options?.teamId || ''
  isLeader.value = options?.isLeader === '1'
  const nurseInfo = (() => { try { return JSON.parse(uni.getStorageSync('nurseInfo') || uni.getStorageSync('userInfo') || '{}') } catch { return {} } })()
  if (!teamId && nurseInfo?.teamId) teamId = nurseInfo.teamId
})

onShow(() => {
  if (teamId) loadData()
})

async function loadData() {
  try {
    const teamRes = await get(`/api/care/teams/${teamId}`, {}, { showLoading: false })
    const memberList = []
    if (Array.isArray(teamRes?.members)) {
      teamRes.members.forEach(m => memberList.push(m))
    } else if (teamRes?.memberIds) {
      (Array.isArray(teamRes.memberIds) ? teamRes.memberIds : []).forEach((id, idx) => {
        const names = Array.isArray(teamRes.memberNames) ? teamRes.memberNames : []
        memberList.push({ id, name: names[idx] || id.slice(-4) })
      })
    }
    members.value = memberList
  } catch {}

  try {
    const scheduleRes = await get(`/api/care/teams/${teamId}/schedule`, {}, { showLoading: false, showError: false })
    const scheduleList = Array.isArray(scheduleRes) ? scheduleRes
      : Array.isArray(scheduleRes?.schedules) ? scheduleRes.schedules : []
    const map = {}
    scheduleList.forEach(s => {
      const dateKey = scheduleDateToKey(s.scheduleDate)
      if (!dateKey) return
      map[dateKey] = {
        dayNurseId: s.dayShiftNurseId || '',
        dayNurseName: s.dayShiftNurseName || '',
        nightNurseId: s.nightShiftNurseId || '',
        nightNurseName: s.nightShiftNurseName || '',
        status: s.status || 'DRAFT'
      }
    })
    scheduleMap.value = map
  } catch {
    scheduleMap.value = {}
  }
}

function getSchedule(dateKey, shift) {
  const s = scheduleMap.value[dateKey]
  if (!s) return ''
  return shift === 'day' ? s.dayNurseName : s.nightNurseName
}

function getScheduleStatus(dateKey) {
  return scheduleMap.value[dateKey]?.status || 'DRAFT'
}

function isAssigned(nurseId) {
  const s = scheduleMap.value[pickerDate.value]
  if (!s) return false
  return pickerShift.value === 'day' ? s.dayNurseId === nurseId : s.nightNurseId === nurseId
}

function openPicker(shift, dateKey) {
  pickerShift.value = shift
  pickerDate.value = dateKey
  showPicker.value = true
}

function assignNurse(nurse) {
  const dateKey = pickerDate.value
  if (!scheduleMap.value[dateKey]) {
    scheduleMap.value[dateKey] = { dayNurseId: '', dayNurseName: '', nightNurseId: '', nightNurseName: '', status: 'DRAFT' }
  }
  const s = scheduleMap.value[dateKey]
  if (pickerShift.value === 'day') {
    s.dayNurseId = nurse?.id || ''
    s.dayNurseName = nurse?.name || ''
  } else {
    s.nightNurseId = nurse?.id || ''
    s.nightNurseName = nurse?.name || ''
  }
  scheduleMap.value = { ...scheduleMap.value }
  showPicker.value = false
}

function changeWeek(dir) { weekOffset.value += dir }
function changeMonth(dir) { monthOffset.value += dir }

function buildPayload(status) {
  const items = []
  Object.entries(scheduleMap.value).forEach(([dateKey, s]) => {
    if (!s.dayNurseId && !s.nightNurseId) return
    items.push({
      teamId,
      scheduleDate: dateKey,
      dayShiftNurseId: s.dayNurseId || null,
      dayShiftNurseName: s.dayNurseName || null,
      nightShiftNurseId: s.nightNurseId || null,
      nightShiftNurseName: s.nightNurseName || null,
      status
    })
  })
  return items
}

async function saveSchedule() {
  if (saving.value) return
  saving.value = true
  try {
    const items = buildPayload('DRAFT')
    if (items.length === 0) {
      uni.showToast({ title: '没有排班数据', icon: 'none' })
      return
    }
    await post(`/api/care/teams/${teamId}/schedule`, { schedules: items })
    uni.showToast({ title: '草稿已保存', icon: 'success' })
  } catch (e) {
    uni.showToast({ title: e?.message || '保存失败', icon: 'none' })
  } finally {
    saving.value = false
  }
}

async function publishSchedule() {
  if (saving.value) return
  const confirmRes = await new Promise(resolve => {
    uni.showModal({
      title: '发布排班',
      content: '发布后排班将对所有成员可见，确认发布？',
      success: resolve,
      fail: () => resolve({ confirm: false })
    })
  })
  if (!confirmRes?.confirm) return

  saving.value = true
  try {
    const items = buildPayload('PUBLISHED')
    if (items.length === 0) {
      uni.showToast({ title: '没有排班数据', icon: 'none' })
      return
    }
    await post(`/api/care/teams/${teamId}/schedule`, { schedules: items })
    Object.values(scheduleMap.value).forEach(s => { s.status = 'PUBLISHED' })
    scheduleMap.value = { ...scheduleMap.value }
    uni.showToast({ title: '排班已发布', icon: 'success' })
  } catch (e) {
    uni.showToast({ title: e?.message || '发布失败', icon: 'none' })
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.page { min-height: 100vh; background: #f4f6fb; padding: 24rpx; padding-bottom: 200rpx; }
.card { background: #fff; border-radius: 24rpx; padding: 24rpx; margin-bottom: 18rpx; box-shadow: 0 8rpx 24rpx rgba(31,41,55,0.06); }

.view-switch { display: flex; background: #f3f4f6; border-radius: 16rpx; padding: 6rpx; }
.view-tab { flex: 1; text-align: center; padding: 14rpx 0; border-radius: 12rpx; transition: all 0.2s; }
.view-tab-active { background: linear-gradient(135deg, #f59e0b, #ea580c); }
.view-tab-text { font-size: 26rpx; font-weight: 600; color: #6b7280; }
.view-tab-active .view-tab-text { color: #fff; }

.week-nav { display: flex; align-items: center; justify-content: space-between; }
.week-btn { width: 56rpx; height: 56rpx; border-radius: 50%; background: #f3f4f6; display: flex; align-items: center; justify-content: center; }
.week-btn:active { background: #e5e7eb; }
.week-btn-text { font-size: 36rpx; color: #6b7280; font-weight: 700; }
.week-label { font-size: 26rpx; font-weight: 600; color: #1f2937; }

.schedule-card { padding: 12rpx; }
.schedule-scroll { width: 100%; }
.schedule-grid { min-width: 600rpx; }
.grid-header { display: flex; border-bottom: 2rpx solid #f3f4f6; padding-bottom: 12rpx; margin-bottom: 8rpx; }
.grid-row { display: flex; border-bottom: 1rpx solid #fafafa; padding: 8rpx 0; }
.row-today { background: #fffbeb; border-radius: 12rpx; }
.grid-cell { flex: 1; padding: 10rpx 4rpx; display: flex; align-items: center; justify-content: center; min-height: 64rpx; }
.grid-cell-date { min-width: 120rpx; flex: none; width: 120rpx; flex-direction: column; align-items: flex-start; gap: 2rpx; }
.grid-cell-status { min-width: 60rpx; flex: none; width: 60rpx; }
.header-cell {}
.cell-text { font-size: 22rpx; color: #6b7280; }
.header-text { font-weight: 600; color: #374151; }
.date-weekday { font-size: 22rpx; color: #9ca3af; }
.date-text { font-size: 24rpx; font-weight: 600; color: #1f2937; }

.nurse-chip { padding: 8rpx 16rpx; border-radius: 20rpx; max-width: 160rpx; }
.nurse-chip-day { background: #fef3c7; }
.nurse-chip-night { background: #dbeafe; }
.nurse-chip-text { font-size: 22rpx; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nurse-chip-day .nurse-chip-text { color: #d97706; }
.nurse-chip-night .nurse-chip-text { color: #2563eb; }

.assign-hint { font-size: 22rpx; color: #d1d5db; }
.empty-cell { font-size: 22rpx; color: #e5e7eb; }

.status-dot { width: 16rpx; height: 16rpx; border-radius: 50%; }
.dot-published { background: #22c55e; }
.dot-draft { background: #d1d5db; }

.legend-card { display: flex; gap: 24rpx; justify-content: center; flex-wrap: wrap; }
.legend-item { display: flex; align-items: center; gap: 8rpx; }
.legend-dot { width: 24rpx; height: 24rpx; border-radius: 6rpx; }
.shift-day-bg { background: #fef3c7; }
.shift-night-bg { background: #dbeafe; }
.legend-text { font-size: 22rpx; color: #6b7280; }

.bottom-bar { position: fixed; bottom: 0; left: 0; right: 0; padding: 20rpx 32rpx; padding-bottom: calc(20rpx + env(safe-area-inset-bottom)); background: #fff; box-shadow: 0 -4rpx 16rpx rgba(31,41,55,0.08); display: flex; gap: 16rpx; }
.btn-publish { flex: 2; height: 88rpx; border-radius: 20rpx; background: linear-gradient(135deg, #f59e0b, #ea580c); display: flex; align-items: center; justify-content: center; box-shadow: 0 10rpx 30rpx rgba(234,88,12,0.3); }
.btn-publish:active { transform: scale(0.97); }
.btn-save { flex: 1; height: 88rpx; border-radius: 20rpx; background: #f3f4f6; display: flex; align-items: center; justify-content: center; }
.btn-save:active { transform: scale(0.97); }
.btn-publish .btn-text { color: #fff; font-size: 30rpx; font-weight: 700; }
.btn-save .btn-text { color: #374151; font-size: 28rpx; font-weight: 600; }
.btn-publish.disabled, .btn-save.disabled { opacity: 0.6; pointer-events: none; }

/* 弹窗 */
.popup-mask { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); z-index: 1000; display: flex; align-items: flex-end; }
.popup-sheet { width: 100%; max-height: 65vh; background: #fff; border-radius: 32rpx 32rpx 0 0; padding: 32rpx; padding-bottom: calc(32rpx + env(safe-area-inset-bottom)); display: flex; flex-direction: column; }
.popup-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12rpx; }
.popup-title { font-size: 32rpx; font-weight: 700; color: #1f2937; }
.popup-close { font-size: 36rpx; color: #9ca3af; padding: 8rpx; }
.popup-date-label { font-size: 24rpx; color: #6b7280; margin-bottom: 16rpx; }
.popup-list { flex: 1; max-height: 50vh; }

.nurse-option { display: flex; align-items: center; gap: 16rpx; padding: 20rpx 16rpx; border-radius: 16rpx; margin-bottom: 8rpx; border: 2rpx solid #f3f4f6; transition: all 0.2s; }
.nurse-option:active { transform: scale(0.98); }
.nurse-option-selected { border-color: #f59e0b; background: #fffbeb; }
.nurse-option-text { font-size: 26rpx; color: #374151; }
.nurse-avatar-mini { width: 56rpx; height: 56rpx; border-radius: 50%; background: linear-gradient(135deg, #3b82f6, #1d4ed8); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.nurse-avatar-text-mini { font-size: 22rpx; color: #fff; font-weight: 700; }
.nurse-option-info { flex: 1; }
.nurse-option-name { display: block; font-size: 28rpx; font-weight: 600; color: #1f2937; }
.nurse-option-meta { display: block; font-size: 22rpx; color: #9ca3af; margin-top: 4rpx; }
.nurse-check-mini { width: 36rpx; height: 36rpx; border-radius: 50%; background: #f59e0b; display: flex; align-items: center; justify-content: center; }
.nurse-check-text-mini { color: #fff; font-size: 20rpx; font-weight: 700; }
</style>
