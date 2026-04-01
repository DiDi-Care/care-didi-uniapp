<template>
  <view class="page">
    <view v-if="!order" class="card empty"><text class="empty-tip">加载中...</text></view>
    <template v-else>
      <!-- 患者信息（只读） -->
      <view class="card">
        <text class="card-label">患者信息</text>
        <view class="info-rows">
          <view class="info-row"><text class="info-key">姓名</text><text class="info-val">{{ order.patientName || '-' }}</text></view>
          <view class="info-row"><text class="info-key">床位</text><text class="info-val">{{ formatLocation(order) }}</text></view>
          <view class="info-row"><text class="info-key">服务</text><text class="info-val">{{ order.serviceName || '-' }}</text></view>
        </view>
      </view>

      <!-- 患者当前状态（暂时隐藏） -->
      <!-- <view class="card">
        <text class="card-label">患者当前状态</text>
        ...
      </view> -->

      <!-- 六维护理记录 -->
      <view class="card">
        <text class="card-label">护理情况记录</text>
        <view class="textarea-group">
          <view class="textarea-item" v-for="field in nursingFields" :key="field.key">
            <text class="form-label">{{ field.label }}</text>
            <textarea class="form-textarea" v-model="form[field.key]" :placeholder="field.placeholder" :maxlength="500" />
          </view>
        </view>
      </view>

      <!-- 重点交代 -->
      <view class="card">
        <text class="card-label">重点交代事项</text>
        <textarea class="form-textarea lg" v-model="form.keyNotes" placeholder="例：3点需测血糖，夜间注意翻身防褥疮..." :maxlength="1000" />
      </view>

      <!-- 本段服务小结 -->
      <view class="card">
        <text class="card-label">本段服务小结</text>
        <textarea class="form-textarea" v-model="form.serviceSummary" placeholder="简述本班次的服务情况..." :maxlength="500" />
      </view>

      <!-- 交班方签名（暂时隐藏） -->
      <!-- <view class="card">
        <text class="card-label">交班方签名</text>
        ...
      </view> -->
    </template>

    <!-- 底部按钮 -->
    <view class="bottom-bar">
      <view class="btn-back" @click="goBack"><text class="btn-back-text">返回</text></view>
      <view class="btn-submit" :class="{ disabled: submitting }" @click="openNursePopup">
        <text class="btn-submit-text">{{ submitting ? '处理中...' : '选择接班护工' }}</text>
      </view>
    </view>

    <!-- 选择接班护工弹窗 -->
    <view v-if="showPopup" class="popup-mask" @click="showPopup = false">
      <view class="popup-sheet" @click.stop>
        <view class="popup-header">
          <text class="popup-title">选择接班护工</text>
          <text class="popup-close" @click="showPopup = false">✕</text>
        </view>

        <!-- 今日排班概览 -->
        <view v-if="scheduleInfo.dayNurseName || scheduleInfo.nightNurseName" class="schedule-banner">
          <text class="schedule-title">今日排班</text>
          <view class="schedule-row">
            <view class="schedule-item">
              <text class="schedule-label">☀ 白班</text>
              <text class="schedule-name">{{ scheduleInfo.dayNurseName || '未排班' }}</text>
            </view>
            <view class="schedule-divider"></view>
            <view class="schedule-item">
              <text class="schedule-label">🌙 夜班</text>
              <text class="schedule-name">{{ scheduleInfo.nightNurseName || '未排班' }}</text>
            </view>
          </view>
        </view>

        <view v-if="loadingNurses" class="popup-loading"><text class="popup-loading-text">加载中...</text></view>
        <view v-else-if="availableNurses.length === 0" class="popup-empty"><text class="popup-loading-text">暂无可换班护工</text></view>
        <scroll-view v-else scroll-y class="popup-list">
          <view v-for="n in availableNurses" :key="n.id"
            :class="['nurse-card', selectedNurseId === n.id ? 'nurse-card-selected' : '', n.recommended ? 'nurse-card-recommended' : '']"
            @click="selectedNurseId = n.id">
            <view class="nurse-avatar" :class="n.recommended ? 'avatar-recommended' : ''">
              <text class="nurse-avatar-text">{{ (n.name || '?')[0] }}</text>
            </view>
            <view class="nurse-info">
              <view class="nurse-name-row">
                <text class="nurse-name">{{ n.name }}</text>
                <text v-if="n.recommended" class="recommend-tag">推荐接班</text>
                <text v-if="n.scheduledShift === 'DAY'" class="shift-tag shift-day">今日白班</text>
                <text v-else-if="n.scheduledShift === 'NIGHT'" class="shift-tag shift-night">今日夜班</text>
              </view>
              <text class="nurse-meta">{{ n.status === 'IDLE' ? '空闲' : '休息中' }}{{ n.rating ? ' · 评分' + n.rating : '' }}</text>
            </view>
            <view v-if="selectedNurseId === n.id" class="nurse-check"><text class="nurse-check-text">✓</text></view>
          </view>
        </scroll-view>
        <view class="popup-footer">
          <view class="btn-cancel" @click="showPopup = false"><text class="btn-cancel-text">取消</text></view>
          <view class="btn-confirm" :class="{ disabled: !selectedNurseId || submitting }" @click="handleSubmit">
            <text class="btn-confirm-text">{{ submitting ? '提交中...' : '确认换班' }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { get, post } from '../../utils/request'

const order = ref(null)
const submitting = ref(false)
const showPopup = ref(false)
const loadingNurses = ref(false)
const availableNurses = ref([])
const selectedNurseId = ref('')
const hasSigned = ref(false)
const scheduleInfo = ref({})

const form = reactive({
  temperature: '',
  bloodPressureHigh: '',
  bloodPressureLow: '',
  heartRate: '',
  consciousnessLevel: 'CLEAR',
  overallCondition: 'STABLE',
  skinCondition: '',
  tubeCondition: '',
  dietCondition: '',
  excretionCondition: '',
  safetyEmotion: '',
  medicationRecord: '',
  keyNotes: '',
  serviceSummary: ''
})

const consciousnessOptions = [
  { value: 'CLEAR', label: '清醒' },
  { value: 'DROWSY', label: '嗜睡' },
  { value: 'CONFUSED', label: '模糊' },
  { value: 'COMA', label: '昏迷' }
]
const conditionOptions = [
  { value: 'STABLE', label: '稳定' },
  { value: 'IMPROVING', label: '好转' },
  { value: 'WORSENING', label: '加重' },
  { value: 'CRITICAL', label: '危重' }
]
const nursingFields = [
  { key: 'skinCondition', label: '皮肤情况', placeholder: '皮肤完整性、有无压疮...' },
  { key: 'tubeCondition', label: '管路情况', placeholder: '有无管路、是否通畅、引流量...' },
  { key: 'dietCondition', label: '饮食情况', placeholder: '进食量、种类、有无呕吐...' },
  { key: 'excretionCondition', label: '排泄情况', placeholder: '大小便次数、性状...' },
  { key: 'safetyEmotion', label: '安全/情绪', placeholder: '防跌倒措施、患者情绪...' },
  { key: 'medicationRecord', label: '用药记录', placeholder: '本班次用药情况...' }
]

let orderId = ''
let ctx = null
let drawing = false
let lastX = 0, lastY = 0

onLoad(async (options) => {
  orderId = options?.orderId || ''
  if (!orderId) return
  try {
    const res = await get('/api/care/nurse/shift-change/init', { orderId })
    order.value = res?.order || res
  } catch (e) {
    uni.showToast({ title: '加载失败', icon: 'none' })
  }
  // 签名画布暂时隐藏，无需初始化
})

function onTouchStart(e) {
  if (!ctx) return
  drawing = true
  hasSigned.value = true
  const t = e.touches[0]
  lastX = t.x
  lastY = t.y
  ctx.beginPath()
  ctx.moveTo(lastX, lastY)
}

function onTouchMove(e) {
  if (!drawing || !ctx) return
  const t = e.touches[0]
  ctx.lineTo(t.x, t.y)
  ctx.stroke()
  ctx.draw(true)
  ctx.beginPath()
  ctx.moveTo(t.x, t.y)
  lastX = t.x
  lastY = t.y
}

function onTouchEnd() {
  drawing = false
}

function clearSign() {
  if (!ctx) return
  ctx.clearRect(0, 0, 999, 999)
  ctx.draw()
  hasSigned.value = false
}

function getSignatureBase64() {
  return Promise.resolve('')
}

function formatLocation(item) {
  return `${item?.hospitalName || ''} · ${item?.departmentName || ''} · ${item?.bedNumber || ''}床`
}

function goBack() { uni.navigateBack() }

function validate() {
  let filled = 0
  nursingFields.forEach(f => { if (form[f.key]?.trim()) filled++ })
  if (filled < 1) {
    uni.showToast({ title: '请至少填写1项护理记录', icon: 'none' })
    return false
  }
  return true
}

async function openNursePopup() {
  if (!validate()) return
  showPopup.value = true
  loadingNurses.value = true
  selectedNurseId.value = ''
  try {
    const res = await get('/api/care/nurse/shift-change/available-nurses', {
      teamId: order.value?.teamId,
      excludeNurseId: order.value?.nurseId
    })
    availableNurses.value = Array.isArray(res?.nurses) ? res.nurses : (Array.isArray(res) ? res : [])
    scheduleInfo.value = {
      currentShift: res?.currentShift,
      dayNurseName: res?.dayShiftNurseName,
      dayNurseId: res?.dayShiftNurseId,
      nightNurseName: res?.nightShiftNurseName,
      nightNurseId: res?.nightShiftNurseId,
      recommendedNurseId: res?.recommendedNurseId
    }
    // 默认选中推荐护工
    if (res?.recommendedNurseId && availableNurses.value.some(n => n.id === res.recommendedNurseId)) {
      selectedNurseId.value = res.recommendedNurseId
    }
  } catch (e) {
    availableNurses.value = []
    scheduleInfo.value = {}
  } finally {
    loadingNurses.value = false
  }
}

async function handleSubmit() {
  if (!selectedNurseId.value || submitting.value) return
  submitting.value = true
  try {
    await post('/api/care/nurse/shift-change/submit', {
      orderId,
      teamId: order.value?.teamId,
      incomingNurseId: selectedNurseId.value,
      skinCondition: form.skinCondition,
      tubeCondition: form.tubeCondition,
      dietCondition: form.dietCondition,
      excretionCondition: form.excretionCondition,
      safetyEmotion: form.safetyEmotion,
      medicationRecord: form.medicationRecord,
      keyNotes: form.keyNotes,
      serviceSummary: form.serviceSummary
    })
    showPopup.value = false
    const targetName = availableNurses.value.find(n => n.id === selectedNurseId.value)?.name || '目标护工'
    uni.showToast({ title: '已成功换班给' + targetName, icon: 'success', duration: 2000 })
    setTimeout(() => {
      uni.reLaunch({ url: '/pages/nurse/index' })
    }, 1500)
  } catch (e) {
    uni.showToast({ title: e?.message || '换班失败', icon: 'none' })
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.page { min-height: 100vh; background: #f4f6fb; padding: 24rpx; padding-bottom: 180rpx; }
.card { background: #fff; border-radius: 24rpx; padding: 24rpx; margin-bottom: 18rpx; box-shadow: 0 8rpx 24rpx rgba(31,41,55,0.06); }
.card-label { display: block; font-size: 26rpx; color: #6b7280; margin-bottom: 16rpx; font-weight: 600; }
.required { color: #ef4444; }
.empty { text-align: center; padding: 60rpx 0; }
.empty-tip { font-size: 26rpx; color: #9ca3af; }

.info-rows { display: flex; flex-direction: column; gap: 12rpx; }
.info-row { display: flex; align-items: center; }
.info-key { font-size: 24rpx; color: #9ca3af; width: 100rpx; flex-shrink: 0; }
.info-val { font-size: 26rpx; color: #1f2937; font-weight: 600; }

.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16rpx; }
.form-item { display: flex; flex-direction: column; gap: 8rpx; }
.form-label { font-size: 24rpx; color: #6b7280; }
.form-input { height: 72rpx; background: #f9fafb; border-radius: 12rpx; padding: 0 20rpx; font-size: 28rpx; color: #1f2937; border: 2rpx solid #f3f4f6; }

.chip-row { display: flex; gap: 12rpx; flex-wrap: wrap; margin-top: 8rpx; }
.chip { padding: 12rpx 28rpx; border-radius: 40rpx; background: #f3f4f6; transition: all 0.2s; }
.chip:active { transform: scale(0.96); }
.chip-active { background: linear-gradient(135deg, #f59e0b, #ea580c); }
.chip-text { font-size: 24rpx; font-weight: 600; color: #4b5563; }
.chip-active .chip-text { color: #fff; }

.textarea-group { display: flex; flex-direction: column; gap: 16rpx; }
.textarea-item { display: flex; flex-direction: column; gap: 8rpx; }
.form-textarea { width: 100%; height: 140rpx; background: #f9fafb; border-radius: 12rpx; padding: 16rpx; box-sizing: border-box; font-size: 26rpx; color: #374151; line-height: 1.6; border: 2rpx solid #f3f4f6; }
.form-textarea.lg { height: 200rpx; }

/* 签名区 */
.sign-hint { display: block; font-size: 22rpx; color: #9ca3af; margin-bottom: 12rpx; }
.sign-canvas-wrap { width: 100%; height: 300rpx; border: 2rpx dashed #d1d5db; border-radius: 16rpx; overflow: hidden; background: #fafafa; }
.sign-canvas { width: 100%; height: 300rpx; }
.sign-actions { display: flex; justify-content: flex-end; margin-top: 12rpx; }
.sign-clear-btn { padding: 10rpx 28rpx; background: #fee2e2; border-radius: 12rpx; }
.sign-clear-btn:active { transform: scale(0.96); }
.sign-clear-text { font-size: 24rpx; color: #dc2626; font-weight: 600; }

.bottom-bar { position: fixed; bottom: 0; left: 0; right: 0; padding: 20rpx 32rpx; padding-bottom: calc(20rpx + env(safe-area-inset-bottom)); background: #fff; box-shadow: 0 -4rpx 16rpx rgba(31,41,55,0.08); display: flex; align-items: center; gap: 16rpx; z-index: 100; }
.btn-back { flex: 1; height: 88rpx; border-radius: 20rpx; background: #f3f4f6; display: flex; align-items: center; justify-content: center; }
.btn-back-text { color: #374151; font-size: 28rpx; font-weight: 600; }
.btn-submit { flex: 2; height: 88rpx; border-radius: 20rpx; background: linear-gradient(135deg, #f59e0b, #ea580c); display: flex; align-items: center; justify-content: center; box-shadow: 0 10rpx 30rpx rgba(234,88,12,0.3); }
.btn-submit:active { transform: scale(0.97); }
.btn-submit.disabled { opacity: 0.6; pointer-events: none; }
.btn-submit-text { color: #fff; font-size: 30rpx; font-weight: 700; }

/* 弹窗 */
.popup-mask { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); z-index: 1000; display: flex; align-items: flex-end; }
.popup-sheet { width: 100%; max-height: 75vh; background: #fff; border-radius: 32rpx 32rpx 0 0; padding: 32rpx; padding-bottom: calc(32rpx + env(safe-area-inset-bottom)); display: flex; flex-direction: column; }
.popup-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24rpx; }
.popup-title { font-size: 32rpx; font-weight: 700; color: #1f2937; }
.popup-close { font-size: 36rpx; color: #9ca3af; padding: 8rpx; }
.popup-loading, .popup-empty { padding: 60rpx 0; text-align: center; }
.popup-loading-text { font-size: 26rpx; color: #9ca3af; }
.popup-list { flex: 1; max-height: 50vh; }

/* 排班概览 */
.schedule-banner { background: linear-gradient(135deg, #fef3c7, #fde68a); border-radius: 16rpx; padding: 20rpx 24rpx; margin-bottom: 20rpx; }
.schedule-title { font-size: 22rpx; color: #92400e; font-weight: 700; display: block; margin-bottom: 12rpx; }
.schedule-row { display: flex; align-items: center; }
.schedule-item { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4rpx; }
.schedule-label { font-size: 22rpx; color: #a16207; }
.schedule-name { font-size: 28rpx; font-weight: 700; color: #78350f; }
.schedule-divider { width: 2rpx; height: 48rpx; background: #d97706; opacity: 0.3; }

.nurse-card { display: flex; align-items: center; gap: 16rpx; padding: 20rpx; border-radius: 16rpx; border: 2rpx solid #f3f4f6; margin-bottom: 12rpx; transition: all 0.2s; }
.nurse-card:active { transform: scale(0.98); }
.nurse-card-selected { border-color: #f59e0b; background: #fffbeb; }
.nurse-card-recommended { border-color: #fbbf24; background: #fffdf5; }
.nurse-avatar { width: 72rpx; height: 72rpx; border-radius: 50%; background: linear-gradient(135deg, #3b82f6, #1d4ed8); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.avatar-recommended { background: linear-gradient(135deg, #f59e0b, #ea580c) !important; }
.nurse-avatar-text { font-size: 28rpx; color: #fff; font-weight: 700; }
.nurse-info { flex: 1; }
.nurse-name-row { display: flex; align-items: center; gap: 8rpx; flex-wrap: wrap; }
.nurse-name { font-size: 28rpx; font-weight: 700; color: #1f2937; }
.recommend-tag { font-size: 18rpx; padding: 2rpx 12rpx; border-radius: 8rpx; background: linear-gradient(135deg, #f59e0b, #ea580c); color: #fff; font-weight: 700; }
.shift-tag { font-size: 18rpx; padding: 2rpx 12rpx; border-radius: 8rpx; font-weight: 600; }
.shift-day { background: #fef3c7; color: #a16207; }
.shift-night { background: #ede9fe; color: #6d28d9; }
.nurse-meta { display: block; font-size: 22rpx; color: #6b7280; margin-top: 4rpx; }
.nurse-check { width: 44rpx; height: 44rpx; border-radius: 50%; background: #f59e0b; display: flex; align-items: center; justify-content: center; }
.nurse-check-text { color: #fff; font-size: 24rpx; font-weight: 700; }

.popup-footer { display: flex; gap: 16rpx; margin-top: 24rpx; }
.btn-cancel { flex: 1; height: 84rpx; border-radius: 16rpx; background: #f3f4f6; display: flex; align-items: center; justify-content: center; }
.btn-cancel-text { font-size: 28rpx; font-weight: 600; color: #6b7280; }
.btn-confirm { flex: 2; height: 84rpx; border-radius: 16rpx; background: linear-gradient(135deg, #f59e0b, #ea580c); display: flex; align-items: center; justify-content: center; }
.btn-confirm:active { transform: scale(0.97); }
.btn-confirm.disabled { opacity: 0.5; pointer-events: none; }
.btn-confirm-text { font-size: 28rpx; font-weight: 700; color: #fff; }
</style>
