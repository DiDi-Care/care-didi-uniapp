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

      <!-- 患者当前状态 -->
      <view class="card">
        <text class="card-label">患者当前状态 <text class="required">*</text></text>
        <view class="form-grid">
          <view class="form-item">
            <text class="form-label">体温(℃)</text>
            <input class="form-input" v-model="form.temperature" type="digit" placeholder="36.5" />
          </view>
          <view class="form-item">
            <text class="form-label">收缩压</text>
            <input class="form-input" v-model="form.bloodPressureHigh" type="number" placeholder="120" />
          </view>
          <view class="form-item">
            <text class="form-label">舒张压</text>
            <input class="form-input" v-model="form.bloodPressureLow" type="number" placeholder="80" />
          </view>
          <view class="form-item">
            <text class="form-label">心率(次/分)</text>
            <input class="form-input" v-model="form.heartRate" type="number" placeholder="75" />
          </view>
        </view>
        <text class="form-label" style="margin-top:20rpx;">意识状态</text>
        <view class="chip-row">
          <view v-for="opt in consciousnessOptions" :key="opt.value"
            :class="['chip', form.consciousnessLevel === opt.value ? 'chip-active' : '']"
            @click="form.consciousnessLevel = opt.value">
            <text class="chip-text">{{ opt.label }}</text>
          </view>
        </view>
        <text class="form-label" style="margin-top:20rpx;">整体状态</text>
        <view class="chip-row">
          <view v-for="opt in conditionOptions" :key="opt.value"
            :class="['chip', form.overallCondition === opt.value ? 'chip-active' : '']"
            @click="form.overallCondition = opt.value">
            <text class="chip-text">{{ opt.label }}</text>
          </view>
        </view>
      </view>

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

      <!-- 交班方签名 -->
      <view class="card">
        <text class="card-label">交班方签名 <text class="required">*</text></text>
        <text class="sign-hint">请在下方区域手写签名</text>
        <view class="sign-canvas-wrap">
          <canvas canvas-id="signCanvas" class="sign-canvas"
            @touchstart="onTouchStart" @touchmove="onTouchMove" @touchend="onTouchEnd" />
        </view>
        <view class="sign-actions">
          <view class="sign-clear-btn" @click="clearSign"><text class="sign-clear-text">清除</text></view>
        </view>
      </view>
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
        <view v-if="loadingNurses" class="popup-loading"><text class="popup-loading-text">加载中...</text></view>
        <view v-else-if="availableNurses.length === 0" class="popup-empty"><text class="popup-loading-text">暂无空闲护工</text></view>
        <scroll-view v-else scroll-y class="popup-list">
          <view v-for="n in availableNurses" :key="n.id"
            :class="['nurse-card', selectedNurseId === n.id ? 'nurse-card-selected' : '']"
            @click="selectedNurseId = n.id">
            <view class="nurse-avatar"><text class="nurse-avatar-text">{{ (n.name || '?')[0] }}</text></view>
            <view class="nurse-info">
              <text class="nurse-name">{{ n.name }}</text>
              <text class="nurse-meta">{{ n.currentShift === 'DAY' ? '白班' : n.currentShift === 'NIGHT' ? '晚班' : '休息' }} · {{ n.status === 'IDLE' ? '空闲' : '休息中' }}</text>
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
  setTimeout(() => {
    ctx = uni.createCanvasContext('signCanvas')
    ctx.setStrokeStyle('#1f2937')
    ctx.setLineWidth(3)
    ctx.setLineCap('round')
    ctx.setLineJoin('round')
  }, 500)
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
  return new Promise((resolve) => {
    uni.canvasToTempFilePath({
      canvasId: 'signCanvas',
      success(res) {
        const fs = uni.getFileSystemManager()
        try {
          const base64 = fs.readFileSync(res.tempFilePath, 'base64')
          resolve('data:image/png;base64,' + base64)
        } catch {
          resolve('')
        }
      },
      fail() { resolve('') }
    })
  })
}

function formatLocation(item) {
  return `${item?.hospitalName || ''} · ${item?.departmentName || ''} · ${item?.bedNumber || ''}床`
}

function goBack() { uni.navigateBack() }

function validate() {
  if (!form.temperature && !form.consciousnessLevel) {
    uni.showToast({ title: '请至少填写体温或意识状态', icon: 'none' })
    return false
  }
  let filled = 0
  nursingFields.forEach(f => { if (form[f.key]?.trim()) filled++ })
  if (filled < 1) {
    uni.showToast({ title: '请至少填写1项护理记录', icon: 'none' })
    return false
  }
  if (!hasSigned.value) {
    uni.showToast({ title: '请在签名区域签名', icon: 'none' })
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
    availableNurses.value = Array.isArray(res) ? res : []
  } catch (e) {
    availableNurses.value = []
  } finally {
    loadingNurses.value = false
  }
}

async function handleSubmit() {
  if (!selectedNurseId.value || submitting.value) return
  submitting.value = true
  try {
    const signature = await getSignatureBase64()
    await post('/api/care/nurse/shift-change/submit', {
      orderId,
      teamId: order.value?.teamId,
      incomingNurseId: selectedNurseId.value,
      temperature: form.temperature || null,
      bloodPressureHigh: form.bloodPressureHigh || null,
      bloodPressureLow: form.bloodPressureLow || null,
      heartRate: form.heartRate || null,
      consciousnessLevel: form.consciousnessLevel,
      overallCondition: form.overallCondition,
      skinCondition: form.skinCondition,
      tubeCondition: form.tubeCondition,
      dietCondition: form.dietCondition,
      excretionCondition: form.excretionCondition,
      safetyEmotion: form.safetyEmotion,
      medicationRecord: form.medicationRecord,
      keyNotes: form.keyNotes,
      serviceSummary: form.serviceSummary,
      outgoingSignature: signature
    })
    showPopup.value = false
    const targetName = availableNurses.value.find(n => n.id === selectedNurseId.value)?.name || '目标护工'
    uni.showToast({ title: '已提交，等待 ' + targetName + ' 确认', icon: 'success', duration: 2000 })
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

.nurse-card { display: flex; align-items: center; gap: 16rpx; padding: 20rpx; border-radius: 16rpx; border: 2rpx solid #f3f4f6; margin-bottom: 12rpx; transition: all 0.2s; }
.nurse-card:active { transform: scale(0.98); }
.nurse-card-selected { border-color: #f59e0b; background: #fffbeb; }
.nurse-avatar { width: 72rpx; height: 72rpx; border-radius: 50%; background: linear-gradient(135deg, #3b82f6, #1d4ed8); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.nurse-avatar-text { font-size: 28rpx; color: #fff; font-weight: 700; }
.nurse-info { flex: 1; }
.nurse-name { display: block; font-size: 28rpx; font-weight: 700; color: #1f2937; }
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
