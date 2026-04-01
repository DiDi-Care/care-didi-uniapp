<template>
  <view class="page">
    <view class="card location">
      <text>当前位置：罗湖区人民医院</text>
      <text class="switch">切换</text>
    </view>

    <template v-if="loading">
      <view class="card skeleton" v-for="i in 2" :key="`sk-${i}`">
        <view class="sk-line w70"></view>
        <view class="sk-line w95"></view>
        <view class="sk-line w45"></view>
      </view>
    </template>

    <view v-else-if="list.length === 0" class="card empty">
      <text class="empty-tip">暂无可抢订单</text>
      <text class="empty-sub">请稍后刷新，或切换位置</text>
    </view>

    <view v-else v-for="item in list" :key="item.id" class="card order card-press">
      <view class="badge">新订单</view>
      <view class="row">
        <view>
          <text class="name">{{ item.serviceName || '护理服务' }}</text>
          <text class="sub">{{ item.hospitalName || '-' }} | {{ item.departmentName || '-' }}</text>
        </view>
        <view class="price-box">
          <text class="price">¥{{ item.totalPrice || 0 }}</text>
          <text class="tip">预计收入</text>
        </view>
      </view>
      <view class="info">
        <text class="line">患者：{{ item.patientName || '未知' }} {{ item.patientGender || '' }} {{ item.patientAge || '-' }}岁</text>
        <text class="line">需求：{{ item.patientCondition || item.notes || '暂无描述' }}</text>
        <text class="line">时间：{{ formatDate(item.startDate || item.createdAt) }}</text>
      </view>
      <view class="foot">
        <text class="meta">距离 {{ item.distance || '1km' }} | 难度 {{ item.difficulty || '中等' }}</text>
        <button class="btn" @click="grab(item)">立即抢单</button>
      </view>
    </view>
  </view>
  <NurseTabbar active="grab" />
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { get, post } from '../../utils/request'
import NurseTabbar from './components/NurseTabbar.vue'

const list = ref([])
const loading = ref(true)

onMounted(async () => {
  await load()
})

async function load() {
  loading.value = true
  const res = await get('/api/care/nurse/pool', {}, { showLoading: false })
  list.value = Array.isArray(res) ? res : []
  loading.value = false
}

async function grab(item) {
  await post(`/api/care/nurse/grab/${item.id}`, {}, { showLoading: true })
  uni.showToast({ title: '抢单成功', icon: 'success' })
  load()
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
.location { display: flex; justify-content: space-between; color: #374151; font-size: 24rpx; }
.switch { color: #3b82f6; }
.order { position: relative; }
.badge { position: absolute; right: 0; top: 0; background: #ef4444; color: #fff; font-size: 18rpx; padding: 8rpx 12rpx; border-radius: 0 20rpx 0 14rpx; }
.row { display: flex; justify-content: space-between; }
.name { display: block; font-size: 30rpx; color: #111827; font-weight: 700; }
.sub { display: block; margin-top: 10rpx; color: #4b5563; font-size: 22rpx; }
.price-box { text-align: right; }
.price { display: block; color: #dc2626; font-size: 34rpx; font-weight: 700; }
.tip { color: #9ca3af; font-size: 20rpx; }
.info { margin-top: 16rpx; background: #fff7ed; border-radius: 16rpx; padding: 14rpx; }
.line { display: block; color: #4b5563; font-size: 22rpx; line-height: 1.7; }
.foot { margin-top: 16rpx; display: flex; justify-content: space-between; align-items: center; }
.meta { color: #9ca3af; font-size: 20rpx; }
.btn { margin: 0; background: linear-gradient(135deg, #ef4444, #f97316); color: #fff; border-radius: 999rpx; font-size: 24rpx; height: 64rpx; line-height: 64rpx; padding: 0 24rpx; transition: transform 0.16s ease, filter 0.16s ease; }
.btn:active { transform: scale(0.96); filter: brightness(0.96); }
.card-press { transition: transform 0.16s ease, box-shadow 0.16s ease; }
.card-press:active { transform: scale(0.985); box-shadow: 0 4rpx 14rpx rgba(31, 41, 55, 0.08); }
.skeleton { animation: pulse 1.3s ease-in-out infinite; }
.sk-line { height: 20rpx; border-radius: 999rpx; background: linear-gradient(90deg, #f3f4f6, #e5e7eb, #f3f4f6); margin-bottom: 14rpx; }
.sk-line:last-child { margin-bottom: 0; }
.w70 { width: 70%; }
.w95 { width: 95%; }
.w45 { width: 45%; }
.empty { text-align: center; color: #9ca3af; font-size: 24rpx; padding: 32rpx 0; }
.empty-tip { display: block; color: #6b7280; font-size: 26rpx; font-weight: 600; }
.empty-sub { display: block; margin-top: 10rpx; font-size: 22rpx; color: #9ca3af; }
@keyframes pulse {
  0% { opacity: 0.8; }
  50% { opacity: 0.45; }
  100% { opacity: 0.8; }
}
</style>
