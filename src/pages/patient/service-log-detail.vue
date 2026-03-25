<template>
  <view class="page">
    <template v-if="loading">
      <view class="box">
        <view class="skeleton sk-block"></view>
        <view class="skeleton sk-line w70"></view>
        <view class="skeleton sk-line w90"></view>
        <view class="skeleton sk-line w50"></view>
      </view>
    </template>

    <template v-else-if="!log">
      <view class="empty-wrap">
        <text class="empty-tip">日志不存在或已删除</text>
      </view>
    </template>

    <template v-else>
      <!-- 护理日志内容 -->
      <view class="box">
        <view class="box-head-row">
          <text class="box-title">护理日志</text>
        </view>
        <view class="log-box">
          <view class="log-box-head">
            <text class="log-box-title">{{ formatDateTime(log.serviceDate || log.createdAt) }}</text>
            <view class="log-box-tags">
              <text class="log-task-tag">{{ log.careItems || '日常护理' }}</text>
            </view>
          </view>
          <text class="log-content-text">{{ log.content || '暂无内容' }}</text>
        </view>

        <!-- 生命体征 -->
        <view v-if="hasVitalSigns" class="vital-section">
          <text class="section-label">生命体征</text>
          <view class="vital-grid">
            <view v-if="log.vitalSigns?.temperature" class="vital-item">
              <text class="vital-value">{{ log.vitalSigns.temperature }}°C</text>
              <text class="vital-label">体温</text>
            </view>
            <view v-if="log.vitalSigns?.bloodPressureHigh" class="vital-item">
              <text class="vital-value">{{ log.vitalSigns.bloodPressureHigh }}/{{ log.vitalSigns.bloodPressureLow }}</text>
              <text class="vital-label">血压</text>
            </view>
            <view v-if="log.vitalSigns?.heartRate" class="vital-item">
              <text class="vital-value">{{ log.vitalSigns.heartRate }}</text>
              <text class="vital-label">心率</text>
            </view>
            <view v-if="log.vitalSigns?.bloodOxygen" class="vital-item">
              <text class="vital-value">{{ log.vitalSigns.bloodOxygen }}%</text>
              <text class="vital-label">血氧</text>
            </view>
          </view>
        </view>

        <!-- 日志图片 -->
        <view v-if="log.images && log.images.length > 0" class="images-section">
          <text class="section-label">日志图片</text>
          <view class="image-grid">
            <image
              v-for="(img, idx) in log.images"
              :key="idx"
              :src="img"
              mode="aspectFill"
              class="log-image"
              @click="previewImage(img)"
            />
          </view>
        </view>
      </view>

      <!-- 整改要求（仅展示，不可操作） -->
      <view v-if="tasks.length > 0" class="box">
        <view class="box-head-row">
          <text class="box-title">整改要求</text>
          <text class="task-count">{{ tasks.length }}条</text>
        </view>
        <view
          v-for="task in tasks"
          :key="task.id"
          class="task-card"
        >
          <view class="task-header">
            <view class="task-type-row">
              <text :class="['task-type-tag', getTaskTypeClass(task.type)]">{{ getTaskTypeText(task.type) }}</text>
              <text :class="['task-status-tag', task.status === 'COMPLETED' ? 'task-status-done' : 'task-status-pending']">
                {{ task.status === 'COMPLETED' ? '已完成' : '待处理' }}
              </text>
            </view>
          </view>
          <text class="task-content">{{ task.content }}</text>
          <view class="task-footer">
            <text class="task-time">{{ formatDateTime(task.createdAt) }}</text>
          </view>
          <view v-if="task.status === 'COMPLETED' && task.nurseReply" class="task-reply">
            <text class="task-reply-label">护工回复：</text>
            <text class="task-reply-text">{{ task.nurseReply }}</text>
          </view>
        </view>
      </view>
    </template>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { get } from '../../utils/request.js'

const log = ref(null)
const tasks = ref([])
const loading = ref(true)

let logId = ''

const hasVitalSigns = computed(() => {
  const v = log.value?.vitalSigns
  return v && (v.temperature || v.bloodPressureHigh || v.heartRate || v.bloodOxygen)
})

onLoad((options) => {
  logId = options?.id || ''
  if (logId) loadDetail()
})

async function loadDetail() {
  loading.value = true
  try {
    const [logRes, taskRes] = await Promise.all([
      get('/api/care/logs', {}, { showLoading: false, showError: false }),
      get('/api/care/inspector/tasks', {}, { showLoading: false, showError: false })
    ])
    const allLogs = logRes?.records || (Array.isArray(logRes) ? logRes : [])
    log.value = allLogs.find(l => l.id === logId) || null

    const allTasks = Array.isArray(taskRes) ? taskRes : (taskRes?.records || [])
    const oid = log.value?.orderId
    const ono = log.value?.order?.orderNo
    if (oid || ono) {
      tasks.value = allTasks.filter(t => (oid && t.orderId === oid) || (ono && t.orderId === ono))
    } else {
      tasks.value = []
    }
  } catch (e) {
    log.value = null
    tasks.value = []
  }
  loading.value = false
}

function previewImage(url) {
  const urls = (log.value?.images || []).filter(Boolean)
  uni.previewImage({ current: url, urls })
}

function getTaskTypeText(type) {
  const m = { ADD_SERVICE: '新增服务', EVALUATE: '服务评价', REQUIREMENT: '整改要求' }
  return m[type] || '整改要求'
}

function getTaskTypeClass(type) {
  if (type === 'ADD_SERVICE') return 'type-add'
  if (type === 'EVALUATE') return 'type-evaluate'
  return 'type-requirement'
}

function formatDateTime(v) {
  if (!v) return '-'
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return String(v)
  const y = d.getFullYear()
  const M = String(d.getMonth() + 1).padStart(2, '0')
  const D = String(d.getDate()).padStart(2, '0')
  const h = String(d.getHours()).padStart(2, '0')
  const m = String(d.getMinutes()).padStart(2, '0')
  return `${y}-${M}-${D} ${h}:${m}`
}
</script>

<style scoped>
.page { min-height: 100vh; background: #f4f6fb; padding-bottom: 60rpx; }

.box {
  background: #fff;
  border-radius: 20rpx;
  margin: 16rpx 24rpx;
  padding: 24rpx;
  box-shadow: 0 8rpx 24rpx rgba(15, 23, 42, 0.04);
}

.box-head-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14rpx;
}

.box-title {
  font-size: 28rpx;
  font-weight: 700;
  color: #1f2937;
}

/* 日志内容 */
.log-box {
  margin-top: 4rpx;
  padding: 16rpx 18rpx 16rpx 22rpx;
  border-radius: 12rpx;
  background: #fff7ed;
  border: 1rpx solid #fed7aa;
  border-left: 6rpx solid #f59e0b;
}

.log-box-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6rpx;
}

.log-box-title {
  font-size: 22rpx;
  color: #94a3b8;
}

.log-box-tags {
  display: flex;
  gap: 8rpx;
  align-items: center;
  flex-shrink: 0;
}

.log-task-tag {
  font-size: 20rpx;
  padding: 4rpx 12rpx;
  border-radius: 999rpx;
  background: #ffedd5;
  color: #ea580c;
  white-space: nowrap;
}

.log-content-text {
  display: block;
  color: #1e293b;
  font-size: 26rpx;
  font-weight: 500;
  line-height: 1.7;
}

/* 生命体征 */
.section-label {
  display: block;
  font-size: 24rpx;
  font-weight: 600;
  color: #374151;
  margin-top: 20rpx;
  margin-bottom: 12rpx;
}

.vital-section {
  margin-top: 16rpx;
  padding-top: 16rpx;
  border-top: 1rpx solid #f3f4f6;
}

.vital-grid {
  display: flex;
  gap: 16rpx;
  flex-wrap: wrap;
}

.vital-item {
  flex: 1;
  min-width: 120rpx;
  text-align: center;
  padding: 16rpx 12rpx;
  background: #f9fafb;
  border-radius: 12rpx;
}

.vital-value {
  display: block;
  font-size: 30rpx;
  font-weight: 700;
  color: #f59e0b;
}

.vital-label {
  display: block;
  font-size: 20rpx;
  color: #6b7280;
  margin-top: 4rpx;
}

/* 日志图片 */
.images-section {
  margin-top: 16rpx;
  padding-top: 16rpx;
  border-top: 1rpx solid #f3f4f6;
}

.image-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.log-image {
  width: 160rpx;
  height: 160rpx;
  border-radius: 12rpx;
}

/* 整改要求 */
.task-count {
  font-size: 22rpx;
  color: #9ca3af;
}

.task-card {
  margin-top: 16rpx;
  padding: 20rpx;
  background: #f9fafb;
  border-radius: 16rpx;
  border: 1rpx solid #e5e7eb;
}

.task-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12rpx;
}

.task-type-row {
  display: flex;
  gap: 8rpx;
  align-items: center;
}

.task-type-tag {
  font-size: 20rpx;
  padding: 4rpx 14rpx;
  border-radius: 999rpx;
  font-weight: 600;
}

.type-requirement { background: #fee2e2; color: #dc2626; }
.type-add { background: #dbeafe; color: #2563eb; }
.type-evaluate { background: #fef3c7; color: #d97706; }

.task-status-tag {
  font-size: 20rpx;
  padding: 4rpx 12rpx;
  border-radius: 999rpx;
}

.task-status-pending { background: #ffedd5; color: #ea580c; }
.task-status-done { background: #dcfce7; color: #16a34a; }

.task-content {
  display: block;
  font-size: 26rpx;
  color: #1f2937;
  line-height: 1.7;
  font-weight: 500;
}

.task-footer {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  margin-top: 12rpx;
  padding-top: 10rpx;
  border-top: 1rpx solid #f3f4f6;
}

.task-time {
  font-size: 22rpx;
  color: #9ca3af;
}

.task-reply {
  margin-top: 12rpx;
  padding: 14rpx 16rpx;
  background: #fff;
  border-radius: 10rpx;
  border: 1rpx solid #e5e7eb;
}

.task-reply-label {
  font-size: 22rpx;
  color: #6b7280;
  display: block;
  margin-bottom: 4rpx;
}

.task-reply-text {
  font-size: 24rpx;
  color: #374151;
  line-height: 1.6;
}

/* 空状态 / 骨架 */
.empty-wrap {
  text-align: center;
  padding: 120rpx 0;
}

.empty-tip {
  display: block;
  color: #6b7280;
  font-size: 28rpx;
  font-weight: 600;
}

.skeleton { animation: pulse 1.3s ease-in-out infinite; }
.sk-block {
  height: 120rpx;
  border-radius: 12rpx;
  background: linear-gradient(90deg, #f3f4f6, #e5e7eb, #f3f4f6);
  margin-bottom: 16rpx;
}
.sk-line {
  height: 24rpx;
  border-radius: 999rpx;
  background: linear-gradient(90deg, #f3f4f6, #e5e7eb, #f3f4f6);
  margin-bottom: 14rpx;
}
.w70 { width: 70%; }
.w90 { width: 90%; }
.w50 { width: 50%; }
@keyframes pulse {
  0% { opacity: 0.8; }
  50% { opacity: 0.45; }
  100% { opacity: 0.8; }
}
</style>
