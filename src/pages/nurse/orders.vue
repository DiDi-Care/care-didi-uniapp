<template>
  <view class="page">
    <view class="filter card">
      <view v-for="f in filters" :key="f.value" class="filter-item" :class="{ active: status === f.value }" @click="status = f.value">
        {{ f.label }}
      </view>
    </view>

    <view v-if="loading" class="card skeleton" v-for="i in 3" :key="`s-${i}`">
      <view class="sk-line w60"></view>
      <view class="sk-line w90"></view>
      <view class="sk-line w40"></view>
    </view>

    <view v-else-if="filtered.length === 0" class="card empty">
      <text class="empty-tip">暂无订单</text>
      <text class="empty-sub">去抢单大厅看看新任务</text>
    </view>

    <view v-else v-for="item in filtered" :key="item.id" class="card order card-press">
      <view class="row">
        <text class="name">{{ item.serviceName || '护理服务' }}</text>
        <text class="tag" :class="item.status === 'COMPLETED' ? 'done' : ''">{{ item.status === 'COMPLETED' ? '已完成' : '服务中' }}</text>
      </view>
      <text class="sub">{{ item.hospitalName || '-' }} | {{ item.departmentName || '-' }} | {{ item.bedNumber || '-' }}</text>
      <text class="sub">患者：{{ item.patientName || '-' }}</text>
      <text class="date">{{ formatDate(item.startDate || item.createdAt) }}</text>
    </view>
  </view>
  <NurseTabbar active="orders" />
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { get } from '../../utils/request'
import NurseTabbar from './components/NurseTabbar.vue'

const orders = ref([])
const status = ref('ALL')
const loading = ref(true)

const filters = [
  { value: 'ALL', label: '全部' },
  { value: 'WAITING_NURSE_ACCEPT', label: '待接单' },
  { value: 'PENDING_SERVICE', label: '待服务' },
  { value: 'ACTIVE', label: '服务中' },
  { value: 'COMPLETED', label: '已完成' }
]

const filtered = computed(() => {
  if (status.value === 'ALL') return orders.value
  if (status.value === 'WAITING_NURSE_ACCEPT') return orders.value.filter(i => i.status === 'WAITING_NURSE_ACCEPT')
  if (status.value === 'PENDING_SERVICE') return orders.value.filter(i => i.status === 'PENDING_SERVICE')
  if (status.value === 'ACTIVE') return orders.value.filter(i => ['IN_SERVICE', 'ACTIVE'].includes(i.status))
  return orders.value.filter(i => i.status === 'COMPLETED')
})

onMounted(() => {
  try {
    const pages = getCurrentPages()
    const current = pages[pages.length - 1]
    const qStatus = current?.options?.status
    if (qStatus && filters.some(f => f.value === qStatus)) {
      status.value = qStatus
    }
  } catch (e) {}
  load()
})

async function load() {
  loading.value = true
  const res = await get('/api/care/nurse/orders', {}, { showLoading: false })
  orders.value = Array.isArray(res) ? res : []
  loading.value = false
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
.filter { display: flex; padding: 8rpx; }
.filter-item { flex: 1; text-align: center; padding: 12rpx 0; border-radius: 14rpx; color: #6b7280; font-size: 24rpx; }
.filter-item.active { background: #f59e0b; color: #fff; font-weight: 700; }
.row { display: flex; justify-content: space-between; }
.name { font-size: 30rpx; font-weight: 700; color: #111827; }
.tag { background: #fef3c7; color: #b45309; padding: 6rpx 12rpx; border-radius: 14rpx; font-size: 20rpx; }
.tag.done { background: #f3f4f6; color: #6b7280; }
.sub { display: block; margin-top: 10rpx; color: #4b5563; font-size: 23rpx; }
.date { display: block; margin-top: 12rpx; color: #9ca3af; font-size: 22rpx; }
.card-press { transition: transform 0.16s ease, box-shadow 0.16s ease; }
.card-press:active { transform: scale(0.985); box-shadow: 0 4rpx 14rpx rgba(31, 41, 55, 0.08); }
.skeleton { animation: pulse 1.3s ease-in-out infinite; }
.sk-line { height: 20rpx; border-radius: 999rpx; background: linear-gradient(90deg, #f3f4f6, #e5e7eb, #f3f4f6); margin-bottom: 14rpx; }
.sk-line:last-child { margin-bottom: 0; }
.w60 { width: 60%; }
.w90 { width: 90%; }
.w40 { width: 40%; }
.empty { text-align: center; color: #9ca3af; font-size: 24rpx; padding: 32rpx 0; }
.empty-tip { display: block; color: #6b7280; font-size: 26rpx; font-weight: 600; }
.empty-sub { display: block; margin-top: 10rpx; font-size: 22rpx; color: #9ca3af; }
@keyframes pulse {
  0% { opacity: 0.8; }
  50% { opacity: 0.45; }
  100% { opacity: 0.8; }
}
</style>
