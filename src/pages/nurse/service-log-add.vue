<template>
  <view class="page">
    <!-- 服务对象 -->
    <view class="card">
      <text class="card-label">服务对象</text>
      <view v-if="activeOrders.length > 0" class="patient-selector">
        <view
          v-for="(item, idx) in activeOrders"
          :key="item.id"
          :class="['patient-option', selectedIdx === idx ? 'patient-selected' : '']"
          @click="selectedIdx = idx"
        >
          <view class="patient-avatar-sm">
            <text class="avatar-text">{{ (item.patientName || '未')[0] }}</text>
          </view>
          <view class="patient-detail">
            <text class="patient-name-text">{{ formatPatientMeta(item) }}</text>
            <text class="patient-hospital">{{ formatLocation(item) }}</text>
            <text class="patient-note" v-if="item.notes || item.patientCondition">用户备注：{{ item.notes || item.patientCondition }}</text>
            <text class="patient-note" v-if="item.dispatchRequirements || item.dispatchTasks">护理要求/备注：{{ item.dispatchRequirements || item.dispatchTasks }}</text>
          </view>
          <view v-if="selectedIdx === idx" class="check-icon">
            <text class="check-text">✓</text>
          </view>
        </view>
      </view>
      <view v-else class="patient-fixed">
        <view class="patient-avatar-sm">
          <text class="avatar-text">{{ (patientNameFromQuery || '未')[0] }}</text>
        </view>
        <text class="patient-name-text">{{ patientNameFromQuery || '未知患者' }}</text>
      </view>
    </view>

    <!-- 护理任务 -->
    <view class="card">
      <text class="card-label">护理任务（可多选）</text>
      <view v-if="taskOptions.length > 0" class="task-grid">
        <view
          v-for="task in taskOptions"
          :key="task"
          :class="['task-chip', selectedTasks.includes(task) ? 'task-chip-active' : '']"
          @click="toggleTask(task)"
        >
          <text class="task-chip-text">{{ task }}</text>
        </view>
      </view>
      <view v-else class="task-empty">
        <text class="task-empty-text">该订单暂无指定护理任务</text>
      </view>
    </view>

    <!-- 日志内容 -->
    <view class="card">
      <view class="content-header">
        <text class="card-label">服务日志内容</text>
      </view>
      <textarea
        v-model="logContent"
        class="log-textarea"
        placeholder="请在此填写护理日志内容，记录患者情况、护理操作等..."
        :maxlength="2000"
      />
      <view class="textarea-footer">
        <text class="char-count">{{ logContent.length }}/2000</text>
      </view>
    </view>

    <!-- 异常标记 -->
    <view class="card abnormal-toggle" @click="isAbnormal = !isAbnormal">
      <view class="abnormal-left">
        <image class="abnormal-warn-icon" src="/static/nurse/icon-warning.png" mode="aspectFit" />
        <text class="abnormal-label">标记为异常情况</text>
      </view>
      <view :class="['toggle-switch', isAbnormal ? 'toggle-on' : '']">
        <view class="toggle-dot"></view>
      </view>
    </view>

    <!-- 底部提交 -->
    <view class="bottom-bar">
      <view class="btn-back" @click="goBack">
        <text class="btn-back-text">返回</text>
      </view>
      <view class="btn-submit" :class="{ disabled: submitting }" @click="handleSubmit">
        <text class="btn-submit-text">{{ submitting ? '提交中...' : '提交日志' }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { get, post } from '../../utils/request'

const activeOrders = ref([])
const selectedIdx = ref(0)
const selectedTasks = ref([])
const logContent = ref('')
const isAbnormal = ref(false)
const submitting = ref(false)

let orderIdFromQuery = ''
let patientNameFromQuery = ref('')

// 护理任务选项：从当前选中订单的 dispatchTasks 动态获取
const taskOptions = computed(() => {
  const currentOrder = activeOrders.value[selectedIdx.value]
  if (currentOrder?.dispatchTasks) {
    // dispatchTasks 是逗号分隔的字符串
    return currentOrder.dispatchTasks.split(',').map(t => t.trim()).filter(Boolean)
  }
  return []
})

// 切换服务对象时，清空已选任务（因为不同订单的任务列表可能不同）
watch(selectedIdx, () => {
  selectedTasks.value = []
})

onLoad(async (options) => {
  orderIdFromQuery = options?.orderId || ''
  patientNameFromQuery.value = decodeURIComponent(options?.patientName || '')

  try {
    // 从订单详情或首页指定某个订单进入：服务对象只展示该订单
    if (orderIdFromQuery) {
      const detail = await get(`/api/care/orders/${orderIdFromQuery}`, {}, { showLoading: false })
      const fixedOrder = detail?.id ? detail : (detail?.data || null)
      if (fixedOrder) {
        activeOrders.value = [fixedOrder]
        selectedIdx.value = 0
        return
      }
    }

    // 常规入口：加载当前护工可写日志的订单列表
    const res = await get('/api/care/nurse/orders', {}, { showLoading: false })
    const orders = Array.isArray(res) ? res : []
    activeOrders.value = orders.filter(o => ['PENDING_SERVICE', 'IN_SERVICE'].includes(o.status))

    if (orderIdFromQuery && activeOrders.value.length > 0) {
      const idx = activeOrders.value.findIndex(o => o.id === orderIdFromQuery)
      if (idx >= 0) selectedIdx.value = idx
    }
  } catch (e) {
    // 加载失败时使用 query 参数
  }
})

function toggleTask(task) {
  const idx = selectedTasks.value.indexOf(task)
  if (idx >= 0) {
    selectedTasks.value.splice(idx, 1)
  } else {
    selectedTasks.value.push(task)
  }
}

function formatPatientMeta(item) {
  const name = item?.patientName || '未知患者'
  const gender = item?.patientGender || '-'
  const age = item?.patientAge ? `${item.patientAge}岁` : '-'
  return `${name} · ${gender} · ${age}`
}

function formatLocation(item) {
  const hospital = item?.hospitalName || '未知医院'
  const dept = item?.departmentName || item?.department || '未知科室'
  const bed = item?.bedNumber || '-'
  return `${hospital} · ${dept} · ${bed}床`
}

function goBack() {
  uni.navigateBack()
}

async function handleSubmit() {
  if (!logContent.value.trim()) {
    uni.showToast({ title: '请填写日志内容', icon: 'none' })
    return
  }
  if (submitting.value) return
  submitting.value = true

  const currentOrder = activeOrders.value[selectedIdx.value]
  const orderId = currentOrder?.id || orderIdFromQuery
  const patientName = currentOrder?.patientName || patientNameFromQuery.value

  if (!orderId) {
    uni.showToast({ title: '请选择服务对象', icon: 'none' })
    submitting.value = false
    return
  }

  try {
    await post('/api/care/nurse/logs', {
      orderId,
      patientName,
      content: logContent.value,
      careItems: selectedTasks.value.length > 0 ? selectedTasks.value.join('、') : '日常护理',
      isAbnormal: isAbnormal.value,
      status: isAbnormal.value ? 'ABNORMAL' : 'PENDING_AUDIT'
    })
    uni.showToast({ title: '提交成功', icon: 'success' })
    setTimeout(() => {
      uni.navigateBack()
    }, 1200)
  } catch (e) {
    uni.showToast({ title: '提交失败，请重试', icon: 'none' })
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: #f4f6fb;
  padding: 24rpx;
  padding-bottom: 180rpx;
}

.card {
  background: #fff;
  border-radius: 24rpx;
  padding: 24rpx;
  margin-bottom: 18rpx;
  box-shadow: 0 8rpx 24rpx rgba(31, 41, 55, 0.06);
}

.card-label {
  display: block;
  font-size: 26rpx;
  color: #6b7280;
  margin-bottom: 16rpx;
}

/* 服务对象选择 */
.patient-selector {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}
.patient-option {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 16rpx;
  border-radius: 16rpx;
  border: 2rpx solid #f3f4f6;
  transition: all 0.2s ease;
}
.patient-option:active { transform: scale(0.98); }
.patient-selected {
  border-color: #f59e0b;
  background: #fffbeb;
}
.patient-fixed {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 16rpx;
  border-radius: 16rpx;
  background: #f9fafb;
}
.patient-avatar-sm {
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #f59e0b, #ea580c);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.avatar-text { font-size: 30rpx; color: #fff; font-weight: 700; }
.patient-detail { flex: 1; }
.patient-name-text { display: block; font-size: 28rpx; font-weight: 700; color: #111827; }
.patient-hospital { display: block; font-size: 22rpx; color: #6b7280; margin-top: 4rpx; }
.patient-note { display: block; font-size: 22rpx; color: #9ca3af; margin-top: 4rpx; line-height: 1.5; }
.check-icon {
  width: 44rpx;
  height: 44rpx;
  border-radius: 50%;
  background: #f59e0b;
  display: flex;
  align-items: center;
  justify-content: center;
}
.check-text { color: #fff; font-size: 24rpx; font-weight: 700; }

/* 护理任务多选 */
.task-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16rpx;
}
.task-chip {
  height: 72rpx;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f3f4f6;
  transition: all 0.2s ease;
}
.task-chip:active { transform: scale(0.96); }
.task-chip-text { font-size: 24rpx; font-weight: 600; color: #4b5563; }
.task-chip-active {
  background: linear-gradient(135deg, #f59e0b, #ea580c);
}
.task-chip-active .task-chip-text { color: #fff; }
.task-empty { padding: 20rpx 0; text-align: center; }
.task-empty-text { font-size: 24rpx; color: #9ca3af; }

/* 日志内容 */
.content-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.log-textarea {
  width: 100%;
  height: 320rpx;
  background: #f9fafb;
  border-radius: 16rpx;
  padding: 20rpx;
  box-sizing: border-box;
  font-size: 26rpx;
  color: #374151;
  line-height: 1.7;
}
.textarea-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 8rpx;
}
.char-count { font-size: 22rpx; color: #9ca3af; }

/* 异常标记 */
.abnormal-toggle {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.abnormal-left {
  display: flex;
  align-items: center;
  gap: 12rpx;
}
.abnormal-warn-icon { width: 36rpx; height: 36rpx; }
.abnormal-label { font-size: 26rpx; color: #374151; font-weight: 600; }
.toggle-switch {
  width: 88rpx;
  height: 48rpx;
  border-radius: 24rpx;
  background: #e5e7eb;
  padding: 4rpx;
  transition: background 0.2s ease;
  display: flex;
  align-items: center;
}
.toggle-on { background: #ef4444; }
.toggle-dot {
  width: 40rpx;
  height: 40rpx;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 2rpx 6rpx rgba(0, 0, 0, 0.12);
  transition: transform 0.2s ease;
}
.toggle-on .toggle-dot { transform: translateX(40rpx); }

/* 底部提交 */
.bottom-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 20rpx 32rpx;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  background: #fff;
  box-shadow: 0 -4rpx 16rpx rgba(31, 41, 55, 0.08);
  display: flex;
  align-items: center;
  gap: 16rpx;
}
.btn-back {
  flex: 1;
  height: 88rpx;
  border-radius: 20rpx;
  background: #f3f4f6;
  display: flex;
  align-items: center;
  justify-content: center;
}
.btn-back-text { color: #374151; font-size: 28rpx; font-weight: 600; }
.btn-submit {
  flex: 2;
  height: 88rpx;
  border-radius: 20rpx;
  background: linear-gradient(135deg, #f59e0b, #ea580c);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 10rpx 30rpx rgba(234, 88, 12, 0.3);
  transition: transform 0.16s ease, filter 0.16s ease;
}
.btn-submit:active { transform: scale(0.97); filter: brightness(0.96); }
.btn-submit.disabled { opacity: 0.6; pointer-events: none; }
.btn-submit-text { color: #fff; font-size: 30rpx; font-weight: 700; }
</style>
