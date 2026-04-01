<template>
  <view class="page">
    <view v-if="loading" class="card empty"><text class="empty-tip">加载中...</text></view>
    <view v-else-if="!record" class="card empty"><text class="empty-tip">未找到换班记录</text></view>
    <template v-else>
      <!-- 换班信息头部 -->
      <view class="card info-header">
        <view class="handover-flow">
          <view class="flow-item">
            <view class="flow-avatar out"><text class="flow-avatar-text">{{ (record.outgoingNurseName || '?')[0] }}</text></view>
            <text class="flow-name">{{ record.outgoingNurseName || '-' }}</text>
            <text class="flow-role">交班方</text>
          </view>
          <view class="flow-arrow-wrap">
            <text class="flow-arrow">→</text>
            <text class="flow-time">{{ formatDt(record.changeTime) }}</text>
          </view>
          <view class="flow-item">
            <view class="flow-avatar in"><text class="flow-avatar-text">{{ (record.incomingNurseName || '?')[0] }}</text></view>
            <text class="flow-name">{{ record.incomingNurseName || '-' }}</text>
            <text class="flow-role">接班方</text>
          </view>
        </view>
      </view>

      <!-- 患者信息 -->
      <view class="card">
        <text class="card-label">患者信息</text>
        <view class="info-rows">
          <view class="info-row"><text class="info-key">姓名</text><text class="info-val">{{ record.patientName || '-' }}</text></view>
          <view class="info-row"><text class="info-key">床位</text><text class="info-val">{{ record.bedNumber || '-' }}床</text></view>
        </view>
      </view>

      <!-- 患者当前状态 -->
      <view class="card">
        <text class="card-label">患者当前状态</text>
        <view class="vitals-grid">
          <view class="vital-card" v-if="record.temperature">
            <text class="vital-num">{{ record.temperature }}℃</text>
            <text class="vital-label">体温</text>
          </view>
          <view class="vital-card" v-if="record.bloodPressureHigh">
            <text class="vital-num">{{ record.bloodPressureHigh }}/{{ record.bloodPressureLow }}</text>
            <text class="vital-label">血压</text>
          </view>
          <view class="vital-card" v-if="record.heartRate">
            <text class="vital-num">{{ record.heartRate }}</text>
            <text class="vital-label">心率</text>
          </view>
          <view class="vital-card">
            <text class="vital-num">{{ consciousnessLabel(record.consciousnessLevel) }}</text>
            <text class="vital-label">意识</text>
          </view>
          <view class="vital-card">
            <text class="vital-num">{{ conditionLabel(record.overallCondition) }}</text>
            <text class="vital-label">整体</text>
          </view>
        </view>
      </view>

      <!-- 护理记录 -->
      <view class="card">
        <text class="card-label">护理情况</text>
        <view class="detail-rows">
          <view class="detail-item" v-if="record.skinCondition">
            <text class="detail-label">皮肤情况</text>
            <text class="detail-val">{{ record.skinCondition }}</text>
          </view>
          <view class="detail-item" v-if="record.tubeCondition">
            <text class="detail-label">管路情况</text>
            <text class="detail-val">{{ record.tubeCondition }}</text>
          </view>
          <view class="detail-item" v-if="record.dietCondition">
            <text class="detail-label">饮食情况</text>
            <text class="detail-val">{{ record.dietCondition }}</text>
          </view>
          <view class="detail-item" v-if="record.excretionCondition">
            <text class="detail-label">排泄情况</text>
            <text class="detail-val">{{ record.excretionCondition }}</text>
          </view>
          <view class="detail-item" v-if="record.safetyEmotion">
            <text class="detail-label">安全/情绪</text>
            <text class="detail-val">{{ record.safetyEmotion }}</text>
          </view>
          <view class="detail-item" v-if="record.medicationRecord">
            <text class="detail-label">用药记录</text>
            <text class="detail-val">{{ record.medicationRecord }}</text>
          </view>
        </view>
      </view>

      <!-- 重点事项 -->
      <view v-if="record.keyNotes" class="card highlight-card">
        <text class="card-label">重点交代事项</text>
        <text class="highlight-text">{{ record.keyNotes }}</text>
      </view>

      <!-- 交班方签名 -->
      <view v-if="record.outgoingSignature" class="card">
        <text class="card-label">交班方签名</text>
        <image class="sign-image" :src="record.outgoingSignature" mode="aspectFit" />
      </view>

      <!-- 接班方签名 -->
      <view v-if="record.status === 'SUBMITTED'" class="card">
        <text class="card-label">接班方签名 <text class="required">*</text></text>
        <text class="sign-hint">请在下方区域手写签名确认接班</text>
        <view class="sign-canvas-wrap">
          <canvas canvas-id="confirmSignCanvas" class="sign-canvas"
            @touchstart="onTouchStart" @touchmove="onTouchMove" @touchend="onTouchEnd" />
        </view>
        <view class="sign-actions">
          <view class="sign-clear-btn" @click="clearSign"><text class="sign-clear-text">清除</text></view>
        </view>
      </view>

      <!-- 已确认状态 -->
      <view v-if="record.status === 'CONFIRMED'" class="card confirmed-card">
        <text class="confirmed-icon">✓</text>
        <text class="confirmed-text">换班已确认</text>
        <text class="confirmed-time">确认时间：{{ formatDt(record.acceptedAt) }}</text>
      </view>
    </template>

    <!-- 底部操作 -->
    <view v-if="record && record.status === 'SUBMITTED'" class="bottom-bar">
      <view class="btn-reject" @click="handleReject">
        <text class="btn-reject-text">拒绝接班</text>
      </view>
      <view class="btn-confirm-accept" :class="{ disabled: confirming }" @click="handleConfirm">
        <text class="btn-confirm-text">{{ confirming ? '确认中...' : '确认接班' }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { get, post } from '../../utils/request'

const record = ref(null)
const loading = ref(true)
const confirming = ref(false)
const hasSigned = ref(false)

let recordId = ''
let ctx = null
let drawing = false
let lastX = 0, lastY = 0

onLoad(async (options) => {
  recordId = options?.recordId || options?.id || ''
  if (!recordId) { loading.value = false; return }
  loading.value = true
  try {
    const res = await get('/api/care/nurse/shift-change/detail', { recordId })
    record.value = res
  } catch {
    record.value = null
  } finally {
    loading.value = false
  }
  setTimeout(() => {
    ctx = uni.createCanvasContext('confirmSignCanvas')
    if (ctx) {
      ctx.setStrokeStyle('#1f2937')
      ctx.setLineWidth(3)
      ctx.setLineCap('round')
      ctx.setLineJoin('round')
    }
  }, 500)
})

function onTouchStart(e) {
  if (!ctx) return
  drawing = true
  hasSigned.value = true
  const t = e.touches[0]
  lastX = t.x; lastY = t.y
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
}

function onTouchEnd() { drawing = false }

function clearSign() {
  if (!ctx) return
  ctx.clearRect(0, 0, 999, 999)
  ctx.draw()
  hasSigned.value = false
}

function getSignatureBase64() {
  return new Promise((resolve) => {
    uni.canvasToTempFilePath({
      canvasId: 'confirmSignCanvas',
      success(res) {
        const fs = uni.getFileSystemManager()
        try {
          const base64 = fs.readFileSync(res.tempFilePath, 'base64')
          resolve('data:image/png;base64,' + base64)
        } catch { resolve('') }
      },
      fail() { resolve('') }
    })
  })
}

async function handleConfirm() {
  if (confirming.value) return
  if (!hasSigned.value) {
    uni.showToast({ title: '请先签名确认', icon: 'none' })
    return
  }
  confirming.value = true
  try {
    const signature = await getSignatureBase64()
    await post('/api/care/nurse/shift-change/confirm', {
      recordId,
      incomingSignature: signature
    })
    uni.showToast({ title: '接班确认成功', icon: 'success' })
    record.value = { ...record.value, status: 'CONFIRMED', acceptedAt: new Date().toISOString() }
    setTimeout(() => { uni.reLaunch({ url: '/pages/nurse/index' }) }, 1500)
  } catch (e) {
    uni.showToast({ title: e?.message || '确认失败', icon: 'none' })
  } finally {
    confirming.value = false
  }
}

async function handleReject() {
  const confirmRes = await new Promise(resolve => {
    uni.showModal({
      title: '拒绝接班',
      content: '确定要拒绝接班吗？此操作将通知交班方重新安排。',
      confirmText: '确定拒绝',
      confirmColor: '#dc2626',
      success: resolve,
      fail: () => resolve({ confirm: false })
    })
  })
  if (!confirmRes?.confirm) return
  try {
    await post('/api/care/nurse/shift-change/reject', { recordId })
    uni.showToast({ title: '已拒绝', icon: 'none' })
    setTimeout(() => { uni.navigateBack() }, 1000)
  } catch (e) {
    uni.showToast({ title: e?.message || '操作失败', icon: 'none' })
  }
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

function consciousnessLabel(v) {
  return { CLEAR: '清醒', DROWSY: '嗜睡', CONFUSED: '模糊', COMA: '昏迷' }[v] || v || '-'
}
function conditionLabel(v) {
  return { STABLE: '稳定', IMPROVING: '好转', WORSENING: '加重', CRITICAL: '危重' }[v] || v || '-'
}
</script>

<style scoped>
.page { min-height: 100vh; background: #f4f6fb; padding: 24rpx; padding-bottom: 200rpx; }
.card { background: #fff; border-radius: 24rpx; padding: 24rpx; margin-bottom: 18rpx; box-shadow: 0 8rpx 24rpx rgba(31,41,55,0.06); }
.card-label { display: block; font-size: 26rpx; color: #6b7280; margin-bottom: 16rpx; font-weight: 600; }
.required { color: #ef4444; }
.empty { text-align: center; padding: 60rpx 0; }
.empty-tip { font-size: 26rpx; color: #9ca3af; }

/* 换班流程头 */
.handover-flow { display: flex; align-items: center; justify-content: center; gap: 24rpx; }
.flow-item { display: flex; flex-direction: column; align-items: center; gap: 8rpx; }
.flow-avatar { width: 80rpx; height: 80rpx; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
.flow-avatar.out { background: linear-gradient(135deg, #6b7280, #9ca3af); }
.flow-avatar.in { background: linear-gradient(135deg, #f59e0b, #ea580c); }
.flow-avatar-text { font-size: 32rpx; color: #fff; font-weight: 700; }
.flow-name { font-size: 26rpx; font-weight: 700; color: #1f2937; }
.flow-role { font-size: 20rpx; color: #9ca3af; }
.flow-arrow-wrap { display: flex; flex-direction: column; align-items: center; gap: 4rpx; }
.flow-arrow { font-size: 40rpx; color: #d1d5db; }
.flow-time { font-size: 20rpx; color: #9ca3af; }

.info-rows { display: flex; flex-direction: column; gap: 12rpx; }
.info-row { display: flex; }
.info-key { font-size: 24rpx; color: #9ca3af; width: 100rpx; flex-shrink: 0; }
.info-val { font-size: 26rpx; color: #1f2937; font-weight: 600; }

.vitals-grid { display: flex; flex-wrap: wrap; gap: 12rpx; }
.vital-card { flex: 1; min-width: 30%; background: #f9fafb; border-radius: 16rpx; padding: 16rpx; text-align: center; }
.vital-num { display: block; font-size: 30rpx; font-weight: 700; color: #1f2937; }
.vital-label { display: block; font-size: 20rpx; color: #9ca3af; margin-top: 4rpx; }

.detail-rows { display: flex; flex-direction: column; gap: 16rpx; }
.detail-item { }
.detail-label { display: block; font-size: 22rpx; color: #9ca3af; margin-bottom: 4rpx; }
.detail-val { display: block; font-size: 26rpx; color: #374151; line-height: 1.6; }

.highlight-card { background: linear-gradient(135deg, #fffbeb, #fef3c7); border: 2rpx solid #fde68a; }
.highlight-text { font-size: 26rpx; color: #92400e; line-height: 1.8; font-weight: 500; }

.sign-image { width: 100%; height: 200rpx; border-radius: 12rpx; background: #fafafa; }

/* 签名区 */
.sign-hint { display: block; font-size: 22rpx; color: #9ca3af; margin-bottom: 12rpx; }
.sign-canvas-wrap { width: 100%; height: 300rpx; border: 2rpx dashed #d1d5db; border-radius: 16rpx; overflow: hidden; background: #fafafa; }
.sign-canvas { width: 100%; height: 300rpx; }
.sign-actions { display: flex; justify-content: flex-end; margin-top: 12rpx; }
.sign-clear-btn { padding: 10rpx 28rpx; background: #fee2e2; border-radius: 12rpx; }
.sign-clear-text { font-size: 24rpx; color: #dc2626; font-weight: 600; }

.confirmed-card { display: flex; flex-direction: column; align-items: center; padding: 40rpx; background: linear-gradient(135deg, #ecfdf5, #d1fae5); border: 2rpx solid #86efac; }
.confirmed-icon { font-size: 60rpx; color: #16a34a; margin-bottom: 12rpx; }
.confirmed-text { font-size: 32rpx; font-weight: 700; color: #166534; }
.confirmed-time { font-size: 22rpx; color: #6b7280; margin-top: 8rpx; }

.bottom-bar { position: fixed; bottom: 0; left: 0; right: 0; padding: 20rpx 32rpx; padding-bottom: calc(20rpx + env(safe-area-inset-bottom)); background: #fff; box-shadow: 0 -4rpx 16rpx rgba(31,41,55,0.08); display: flex; gap: 16rpx; }
.btn-reject { flex: 1; height: 88rpx; border-radius: 20rpx; background: #fee2e2; display: flex; align-items: center; justify-content: center; }
.btn-reject:active { transform: scale(0.97); }
.btn-reject-text { color: #dc2626; font-size: 28rpx; font-weight: 600; }
.btn-confirm-accept { flex: 2; height: 88rpx; border-radius: 20rpx; background: linear-gradient(135deg, #f59e0b, #ea580c); display: flex; align-items: center; justify-content: center; box-shadow: 0 10rpx 30rpx rgba(234,88,12,0.3); }
.btn-confirm-accept:active { transform: scale(0.97); }
.btn-confirm-accept.disabled { opacity: 0.6; pointer-events: none; }
.btn-confirm-text { color: #fff; font-size: 30rpx; font-weight: 700; }
</style>
