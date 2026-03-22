<template>
  <view class="page">
    <view class="card editor">
      <view class="title">新建护理日志</view>
      <textarea v-model="content" class="textarea" placeholder="请输入服务记录..." />
      <button class="btn" @click="submit">提交日志</button>
    </view>

    <view class="section-title">历史日志</view>
    <template v-if="loading">
      <view class="card skeleton" v-for="i in 3" :key="`sk-${i}`">
        <view class="sk-line w55"></view>
        <view class="sk-line w92"></view>
        <view class="sk-line w35"></view>
      </view>
    </template>
    <view v-else-if="logs.length === 0" class="card empty">
      <text class="empty-tip">暂无日志</text>
      <text class="empty-sub">可在服务后补充护理记录</text>
    </view>
    <view v-else v-for="item in logs" :key="item.id" class="card log card-press">
      <view class="row">
        <text class="name">{{ item.patientName || item.order?.patient?.name || '未知患者' }}</text>
        <text class="date">{{ formatDate(item.createdAt) }}</text>
      </view>
      <text class="log-content">{{ item.content || '-' }}</text>
      <text class="status">状态：{{ item.status || 'PENDING_AUDIT' }}</text>
    </view>
  </view>
  <NurseTabbar active="home" />
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { get, post } from '../../utils/request'
import NurseTabbar from './components/NurseTabbar.vue'

const logs = ref([])
const content = ref('')
const loading = ref(true)
let orderIdFromQuery = ''
let patientNameFromQuery = ''

onMounted(async () => {
  const pages = getCurrentPages()
  const current = pages[pages.length - 1]
  orderIdFromQuery = current?.options?.orderId || ''
  patientNameFromQuery = current?.options?.patientName || ''

  await loadLogs()
})

async function loadLogs() {
  loading.value = true
  const res = await get('/api/care/nurse/logs', {}, { showLoading: false })
  logs.value = Array.isArray(res) ? res : []
  loading.value = false
}

async function submit() {
  if (!content.value.trim()) {
    uni.showToast({ title: '请输入日志内容', icon: 'none' })
    return
  }
  await post('/api/care/nurse/logs', {
    orderId: orderIdFromQuery,
    patientName: patientNameFromQuery,
    content: content.value,
    careItems: '日常护理',
    status: 'PENDING_AUDIT'
  })
  uni.showToast({ title: '提交成功', icon: 'success' })
  content.value = ''
  loadLogs()
}

function formatDate(v) {
  if (!v) return '-'
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return String(v)
  return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
</script>

<style scoped>
.page { min-height: 100vh; background: #f4f6fb; padding: 24rpx; padding-bottom: 150rpx; }
.card { background: #fff; border-radius: 24rpx; padding: 24rpx; margin-bottom: 18rpx; box-shadow: 0 8rpx 24rpx rgba(31, 41, 55, 0.06); }
.editor .title { font-size: 30rpx; font-weight: 700; color: #111827; margin-bottom: 14rpx; }
.textarea { width: 100%; height: 220rpx; background: #f9fafb; border-radius: 16rpx; padding: 16rpx; box-sizing: border-box; font-size: 24rpx; }
.btn { margin-top: 16rpx; background: linear-gradient(135deg, #f59e0b, #ea580c); color: #fff; border-radius: 16rpx; font-size: 26rpx; height: 78rpx; line-height: 78rpx; transition: transform 0.16s ease, filter 0.16s ease; }
.btn:active { transform: scale(0.97); filter: brightness(0.96); }
.section-title { margin: 10rpx 4rpx 14rpx; font-size: 28rpx; font-weight: 700; color: #111827; }
.row { display: flex; justify-content: space-between; }
.name { font-size: 26rpx; color: #111827; font-weight: 700; }
.date { font-size: 20rpx; color: #9ca3af; }
.log-content { display: block; margin-top: 10rpx; color: #4b5563; font-size: 23rpx; line-height: 1.7; }
.status { display: block; margin-top: 10rpx; color: #6b7280; font-size: 21rpx; }
.card-press { transition: transform 0.16s ease, box-shadow 0.16s ease; }
.card-press:active { transform: scale(0.985); box-shadow: 0 4rpx 14rpx rgba(31, 41, 55, 0.08); }
.skeleton { animation: pulse 1.3s ease-in-out infinite; }
.sk-line { height: 20rpx; border-radius: 999rpx; background: linear-gradient(90deg, #f3f4f6, #e5e7eb, #f3f4f6); margin-bottom: 14rpx; }
.sk-line:last-child { margin-bottom: 0; }
.w55 { width: 55%; }
.w92 { width: 92%; }
.w35 { width: 35%; }
.empty { text-align: center; color: #9ca3af; font-size: 24rpx; padding: 32rpx 0; }
.empty-tip { display: block; color: #6b7280; font-size: 26rpx; font-weight: 600; }
.empty-sub { display: block; margin-top: 10rpx; font-size: 22rpx; color: #9ca3af; }
@keyframes pulse {
  0% { opacity: 0.8; }
  50% { opacity: 0.45; }
  100% { opacity: 0.8; }
}
</style>
