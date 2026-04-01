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
      <!-- 审核状态横幅 -->
      <view class="status-banner" :class="statusBannerClass">
        <text class="status-banner-text">{{ statusBannerText }}</text>
      </view>

      <!-- 订单信息 -->
      <view class="box">
        <view class="box-head-row">
          <text class="box-title">订单信息</text>
          <text class="box-order-no">{{ log.order?.orderNo || '-' }}</text>
        </view>
        <view class="detail-grid">
          <text class="meta">姓名：{{ log.patientName || log.order?.patientName || '-' }}</text>
          <text class="meta">性别：{{ log.order?.patientGender || '-' }}</text>
          <text class="meta">年龄：{{ log.order?.patientAge || '-' }}</text>
          <text class="meta">医院：{{ log.order?.hospitalName || log.hospitalName || '-' }}</text>
          <text class="meta">科室：{{ log.order?.departmentName || log.departmentName || '-' }}</text>
          <text class="meta">床位：{{ (log.order?.bedNumber || log.bedNumber) ? `${log.order?.bedNumber || log.bedNumber}床` : '-' }}</text>
          <text class="meta">服务：{{ log.order?.serviceName || log.serviceName || '护理服务' }}</text>
          <text v-if="log.order?.days" class="meta">服务天数：{{ log.order.days }}天</text>
          <text v-if="log.order?.startDate" class="meta detail-grid-full">服务开始：{{ formatDateTime(log.order.startDate) }}</text>
          <text v-if="log.order?.endDate" class="meta detail-grid-full">服务结束：{{ formatDateTime(log.order.endDate) }}</text>
          <view v-if="log.order?.contactPhone" class="detail-grid-full log-contact-phone" @click="callPhone(log.order.contactPhone)">
            <image class="log-contact-phone-icon" src="/static/manager/icon-phone.png" mode="aspectFit" />
            <text class="log-contact-phone-text">{{ log.order.contactPhone }}</text>
          </view>
          <view v-if="log.order?.notes || log.order?.dispatchRequirements" class="detail-grid-full condition-inline">
            <view v-if="log.order?.notes" class="condition-item">
              <text class="condition-tag">下单备注</text>
              <text class="condition-text">{{ log.order.notes }}</text>
            </view>
            <view v-if="log.order?.dispatchRequirements" class="condition-item">
              <text class="condition-tag">指派备注</text>
              <text class="condition-text">{{ log.order.dispatchRequirements }}</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 护理日志内容 -->
      <view class="box">
        <view class="box-head-row">
          <text class="box-title">护理日志</text>
        </view>
        <view class="log-box" :class="{ 'log-box-abnormal': log.isAbnormal }">
          <view class="log-box-head">
            <text class="log-box-title">{{ formatDateTime(log.serviceDate || log.createdAt) }}</text>
            <view class="log-box-tags">
              <text :class="['log-task-tag', statusTagClass]">{{ statusText }}</text>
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

      <!-- 质检信息（审核结果 + 整改要求） -->
      <view v-if="log.auditedAt || tasks.length > 0" class="box qc-box" :class="{ 'qc-box-rejected': log.status === 'REJECTED' }">
        <view class="box-head-row">
          <text class="box-title">质检信息</text>
        </view>

        <!-- 审核结果 -->
        <view v-if="log.auditedAt" class="audit-info">
          <view class="audit-row">
            <text class="audit-label">审核结果</text>
            <text class="audit-value" :class="log.status === 'REJECTED' ? 'val-rejected' : 'val-approved'">{{ log.status === 'REJECTED' ? '已驳回' : '已通过' }}</text>
          </view>
          <view class="audit-row">
            <text class="audit-label">审核人</text>
            <text class="audit-value">{{ log.auditorName || '-' }}</text>
          </view>
          <view class="audit-row">
            <text class="audit-label">审核时间</text>
            <text class="audit-value">{{ formatDateTime(log.auditedAt) }}</text>
          </view>
          <view v-if="log.auditComment" class="audit-row">
            <text class="audit-label">{{ log.status === 'REJECTED' ? '驳回原因' : '审核备注' }}</text>
            <text class="audit-value">{{ log.auditComment }}</text>
          </view>
        </view>

        <!-- 整改要求 -->
        <view v-if="tasks.length > 0" class="task-section" :class="{ 'task-section-border': log.auditedAt }">
          <view class="task-section-head">
            <text class="task-section-title">整改要求</text>
            <text class="task-count">{{ tasks.length }}条</text>
          </view>
          <view
            v-for="task in tasks"
            :key="task.id"
            class="task-card"
            :class="{ 'task-completed': task.status === 'COMPLETED' }"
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
              <text class="task-inspector-text">质检员：{{ task.inspectorName || '-' }}</text>
              <text class="task-time">{{ formatDateTime(task.createdAt) }}</text>
            </view>
            <view v-if="task.serviceItem" class="task-meta-row">
              <text class="task-meta-label">服务项：</text>
              <text class="task-meta-value">{{ task.serviceItem }}</text>
            </view>
            <view v-if="task.rating" class="task-meta-row">
              <text class="task-meta-label">评分：</text>
              <view class="task-rating">
                <text v-for="s in 5" :key="s" class="star" :class="{ filled: s <= task.rating }">★</text>
              </view>
            </view>

            <view v-if="task.status === 'COMPLETED' && task.nurseReply" class="task-reply">
              <text class="task-reply-label">我的回复：</text>
              <text class="task-reply-text">{{ task.nurseReply }}</text>
            </view>
            <view v-if="task.status === 'PENDING'" class="task-action">
              <input
                v-model="taskReplyMap[task.id]"
                class="task-reply-input"
                placeholder="输入回复内容（可选）"
              />
              <view class="task-complete-btn" :class="{ disabled: completingTaskId === task.id }" @click="completeTask(task)">
                <text class="task-complete-btn-text">{{ completingTaskId === task.id ? '提交中...' : '回复并已完成' }}</text>
              </view>
            </view>
          </view>
        </view>
      </view>
    </template>
  </view>
</template>

<script setup>
import { ref, computed, reactive } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { get, patch } from '../../utils/request'

const log = ref(null)
const tasks = ref([])
const loading = ref(true)
const completingTaskId = ref('')
const taskReplyMap = reactive({})

let logId = ''

const statusText = computed(() => {
  const m = { PENDING_AUDIT: '待审核', APPROVED: '已通过', REJECTED: '已驳回', ABNORMAL: '异常' }
  return m[log.value?.status] || '待审核'
})

const statusTagClass = computed(() => {
  const s = log.value?.status
  if (s === 'REJECTED') return 'tag-rejected'
  if (s === 'APPROVED') return 'tag-approved'
  return 'tag-pending'
})

const statusBannerClass = computed(() => {
  const s = log.value?.status
  if (s === 'REJECTED') return 'banner-rejected'
  if (s === 'APPROVED') return 'banner-approved'
  return 'banner-pending'
})

const statusBannerText = computed(() => {
  const s = log.value?.status
  if (s === 'REJECTED') return '该日志已被质检驳回，请查看驳回原因并修改后重新提交'
  if (s === 'APPROVED') return '该日志已通过质检审核'
  return '该日志正在等待质检审核'
})

const hasVitalSigns = computed(() => {
  const v = log.value?.vitalSigns
  return v && (v.temperature || v.bloodPressureHigh || v.heartRate || v.bloodOxygen)
})

onLoad((options) => {
  logId = options?.id || ''
  if (logId) {
    loadDetail()
  }
})

async function loadDetail() {
  loading.value = true
  try {
    const [logRes, taskRes] = await Promise.all([
      get('/api/care/nurse/logs', {}, { showLoading: false, showError: false }),
      get('/api/care/nurse/inspector-tasks', {}, { showLoading: false, showError: false })
    ])
    const allLogs = Array.isArray(logRes) ? logRes : []
    log.value = allLogs.find(l => l.id === logId) || null

    const allTasks = Array.isArray(taskRes) ? taskRes : []
    const oid = log.value?.orderId
    const ono = log.value?.order?.orderNo
    if (oid || ono) {
      tasks.value = allTasks.filter(t => (oid && t.orderId === oid) || (ono && t.orderId === ono))
    } else {
      tasks.value = []
    }
    markUnviewedTasks()
  } catch (e) {
    log.value = null
    tasks.value = []
  }
  loading.value = false
}

async function markUnviewedTasks() {
  const unviewedIds = tasks.value.filter(t => !t.viewedAt).map(t => t.id)
  if (unviewedIds.length === 0) return
  try {
    await patch('/api/care/inspector/tasks/mark-viewed', { ids: unviewedIds }, { showLoading: false, showError: false })
    const now = new Date().toISOString()
    tasks.value.forEach(t => { if (!t.viewedAt && unviewedIds.includes(t.id)) t.viewedAt = now })
  } catch (e) {}
}

async function completeTask(task) {
  if (completingTaskId.value) return
  completingTaskId.value = task.id
  try {
    const body = {}
    if (taskReplyMap[task.id]) body.nurseReply = taskReplyMap[task.id]
    await patch(`/api/care/inspector/tasks/${task.id}/complete`, body, { showLoading: false })
    uni.showToast({ title: '已完成', icon: 'success' })
    task.status = 'COMPLETED'
    if (body.nurseReply) task.nurseReply = body.nurseReply
  } catch (e) {
    uni.showToast({ title: '操作失败', icon: 'none' })
  }
  completingTaskId.value = ''
}

function callPhone(phone) {
  if (!phone) return
  uni.makePhoneCall({ phoneNumber: phone })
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

/* Status Banner */
.status-banner { padding: 24rpx 28rpx; margin: 0 0 4rpx; }
.status-banner-text { font-size: 24rpx; font-weight: 500; line-height: 1.6; }
.banner-rejected { background: linear-gradient(135deg, #fef2f2, #fee2e2); }
.banner-rejected .status-banner-text { color: #dc2626; }
.banner-approved { background: linear-gradient(135deg, #f0fdf4, #dcfce7); }
.banner-approved .status-banner-text { color: #16a34a; }
.banner-pending { background: linear-gradient(135deg, #fffbeb, #fef3c7); }
.banner-pending .status-banner-text { color: #d97706; }

/* Box */
.box { background: #fff; border-radius: 20rpx; margin: 16rpx 24rpx; padding: 24rpx; box-shadow: 0 8rpx 24rpx rgba(15, 23, 42, 0.04); }
.box-head-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14rpx; }
.box-title { font-size: 28rpx; font-weight: 700; color: #1f2937; }
.box-order-no { font-size: 22rpx; color: #9ca3af; font-weight: 500; }

/* Detail Grid */
.detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6rpx 12rpx; background: rgba(255, 248, 238, 0.5); padding: 20rpx 24rpx; border-radius: 12rpx; }
.detail-grid-full { grid-column: 1 / -1; }
.meta { font-size: 24rpx; color: #4b5563; line-height: 2; }
.log-contact-phone { display: inline-flex; align-items: center; gap: 8rpx; margin-top: 8rpx; padding: 8rpx 18rpx; background: #f0fdf4; border-radius: 10rpx; align-self: flex-start; }
.log-contact-phone-icon { width: 28rpx; height: 28rpx; flex-shrink: 0; }
.log-contact-phone-text { font-size: 24rpx; color: #16a34a; font-weight: 600; }
.condition-inline { display: flex; flex-direction: column; gap: 8rpx; margin-top: 8rpx; padding-top: 12rpx; border-top: 1rpx solid rgba(0,0,0,0.05); }
.condition-item { margin-bottom: 6rpx; }
.condition-tag { display: inline-block; font-size: 20rpx; padding: 2rpx 12rpx; border-radius: 6rpx; background: #fef3c7; color: #d97706; font-weight: 500; margin-bottom: 4rpx; }
.condition-text { display: block; font-size: 24rpx; color: #4b5563; line-height: 1.6; margin-top: 4rpx; }

/* Log Box */
.log-box { margin-top: 4rpx; padding: 16rpx 18rpx 16rpx 22rpx; border-radius: 12rpx; background: #fff7ed; border: 1rpx solid #fed7aa; border-left: 6rpx solid #f59e0b; }
.log-box-abnormal { background: #fff5f5; border-color: #fecdd3; border-left-color: #ef4444; }
.log-box-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6rpx; }
.log-box-title { font-size: 22rpx; color: #94a3b8; }
.log-box-tags { display: flex; gap: 8rpx; align-items: center; flex-shrink: 0; }
.log-task-tag { font-size: 20rpx; padding: 4rpx 12rpx; border-radius: 999rpx; background: #ffedd5; color: #ea580c; white-space: nowrap; }
.tag-rejected { background: #fee2e2; color: #dc2626; }
.tag-approved { background: #dcfce7; color: #16a34a; }
.tag-pending { background: #fef3c7; color: #d97706; }
.log-content-text { display: block; color: #1e293b; font-size: 26rpx; font-weight: 500; line-height: 1.7; }

/* Section Label */
.section-label { display: block; font-size: 24rpx; font-weight: 600; color: #374151; margin-top: 20rpx; margin-bottom: 12rpx; }

/* Vital Signs */
.vital-section { margin-top: 16rpx; padding-top: 16rpx; border-top: 1rpx solid #f3f4f6; }
.vital-grid { display: flex; gap: 16rpx; flex-wrap: wrap; }
.vital-item { flex: 1; min-width: 120rpx; text-align: center; padding: 16rpx 12rpx; background: #f9fafb; border-radius: 12rpx; }
.vital-value { display: block; font-size: 30rpx; font-weight: 700; color: #f59e0b; }
.vital-label { display: block; font-size: 20rpx; color: #6b7280; margin-top: 4rpx; }

/* Images */
.images-section { margin-top: 16rpx; padding-top: 16rpx; border-top: 1rpx solid #f3f4f6; }
.image-grid { display: flex; flex-wrap: wrap; gap: 12rpx; }
.log-image { width: 160rpx; height: 160rpx; border-radius: 12rpx; }

/* QC Info Box */
.qc-box-rejected { border-left: 6rpx solid #ef4444; }
.audit-info { display: flex; flex-direction: column; gap: 12rpx; }
.audit-row { display: flex; gap: 16rpx; }
.audit-label { font-size: 24rpx; color: #9ca3af; width: 140rpx; flex-shrink: 0; }
.audit-value { font-size: 24rpx; color: #374151; flex: 1; line-height: 1.6; }
.val-rejected { color: #dc2626; font-weight: 600; }
.val-approved { color: #16a34a; font-weight: 600; }

/* Task Section */
.task-section-border { margin-top: 20rpx; padding-top: 20rpx; border-top: 1rpx solid #f3f4f6; }
.task-section-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8rpx; }
.task-section-title { font-size: 26rpx; font-weight: 600; color: #374151; }
.task-count { font-size: 22rpx; color: #9ca3af; }
.task-card { margin-top: 16rpx; padding: 20rpx; background: #f9fafb; border-radius: 16rpx; border: 1rpx solid #e5e7eb; }
.task-card.task-completed { opacity: 0.7; }
.task-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12rpx; }
.task-type-row { display: flex; gap: 8rpx; align-items: center; }
.task-type-tag { font-size: 20rpx; padding: 4rpx 14rpx; border-radius: 999rpx; font-weight: 600; }
.type-requirement { background: #fee2e2; color: #dc2626; }
.type-add { background: #dbeafe; color: #2563eb; }
.type-evaluate { background: #fef3c7; color: #d97706; }
.task-status-tag { font-size: 20rpx; padding: 4rpx 12rpx; border-radius: 999rpx; }
.task-status-pending { background: #ffedd5; color: #ea580c; }
.task-status-done { background: #dcfce7; color: #16a34a; }
.task-content { display: block; font-size: 26rpx; color: #1f2937; line-height: 1.7; font-weight: 500; }
.task-footer { display: flex; justify-content: space-between; align-items: center; margin-top: 12rpx; padding-top: 10rpx; border-top: 1rpx solid #f3f4f6; }
.task-inspector-text { font-size: 22rpx; color: #6b7280; }
.task-time { font-size: 22rpx; color: #9ca3af; }
.task-meta-row { display: flex; align-items: center; margin-top: 8rpx; }
.task-meta-label { font-size: 22rpx; color: #6b7280; }
.task-meta-value { font-size: 22rpx; color: #374151; font-weight: 500; }
.task-rating { display: flex; gap: 2rpx; }
.star { font-size: 24rpx; color: #d1d5db; }
.star.filled { color: #f59e0b; }

/* Task Reply */
.task-reply { margin-top: 12rpx; padding: 14rpx 16rpx; background: #fff; border-radius: 10rpx; border: 1rpx solid #e5e7eb; }
.task-reply-label { font-size: 22rpx; color: #6b7280; display: block; margin-bottom: 4rpx; }
.task-reply-text { font-size: 24rpx; color: #374151; line-height: 1.6; }

/* Task Action */
.task-action { margin-top: 16rpx; display: flex; gap: 16rpx; align-items: center; }
.task-reply-input { flex: 1; height: 72rpx; border: 2rpx solid #e5e7eb; border-radius: 14rpx; padding: 0 20rpx; font-size: 24rpx; background: #fff; box-sizing: border-box; }
.task-complete-btn {
  flex-shrink: 0;
  height: 72rpx;
  padding: 0 28rpx;
  border-radius: 14rpx;
  background: linear-gradient(135deg, #f59e0b, #ea580c);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 6rpx 16rpx rgba(234, 88, 12, 0.3);
}
.task-complete-btn.disabled { opacity: 0.55; pointer-events: none; }
.task-complete-btn-text { color: #fff; font-size: 24rpx; font-weight: 600; white-space: nowrap; }

/* Empty */
.empty-wrap { text-align: center; padding: 120rpx 0; }
.empty-tip { display: block; color: #6b7280; font-size: 28rpx; font-weight: 600; }

/* Skeleton */
.skeleton { animation: pulse 1.3s ease-in-out infinite; }
.sk-block { height: 120rpx; border-radius: 12rpx; background: linear-gradient(90deg, #f3f4f6, #e5e7eb, #f3f4f6); margin-bottom: 16rpx; }
.sk-line { height: 24rpx; border-radius: 999rpx; background: linear-gradient(90deg, #f3f4f6, #e5e7eb, #f3f4f6); margin-bottom: 14rpx; }
.w70 { width: 70%; }
.w90 { width: 90%; }
.w50 { width: 50%; }
@keyframes pulse {
  0% { opacity: 0.8; }
  50% { opacity: 0.45; }
  100% { opacity: 0.8; }
}
</style>
