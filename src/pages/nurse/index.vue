<template>
  <view class="workspace">
    <view class="header">
      <text class="header-title">护工工作台</text>
      <text class="header-subtitle">{{ nurseInfo.name || '加载中...' }}</text>
    </view>
    <view class="stat-row">
      <view class="stat-card">
        <text class="stat-value">{{ nurseInfo.todayEarnings || 0 }}</text>
        <text class="stat-label">今日收益</text>
      </view>
      <view class="stat-card">
        <text class="stat-value">{{ nurseInfo.monthlyEarnings || 0 }}</text>
        <text class="stat-label">本月累计</text>
      </view>
      <view class="stat-card">
        <text class="stat-value">{{ nurseInfo.balance || 0 }}</text>
        <text class="stat-label">当前余额</text>
      </view>
    </view>
    <view class="section-title">
      <text>待接工单</text>
    </view>
    <view class="empty-state" v-if="!orders.length">
      <text>暂无待接工单</text>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { get } from '../../utils/request.js'

const nurseInfo = ref({})
const orders = ref([])

onMounted(async () => {
  try {
    const res = await get('/api/care/nurse/dashboard')
    nurseInfo.value = res || {}
  } catch (e) {
    console.error('获取护工信息失败', e)
  }
})
</script>

<style scoped>
.workspace { padding: 20rpx; }
.header { padding: 30rpx; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 20rpx; color: #fff; margin-bottom: 30rpx; }
.header-title { font-size: 36rpx; font-weight: bold; display: block; }
.header-subtitle { font-size: 24rpx; opacity: 0.8; }
.stat-row { display: flex; gap: 20rpx; margin-bottom: 30rpx; }
.stat-card { flex: 1; background: #fff; border-radius: 16rpx; padding: 24rpx; text-align: center; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.06); }
.stat-value { font-size: 40rpx; font-weight: bold; color: #333; display: block; }
.stat-label { font-size: 22rpx; color: #999; display: block; margin-top: 8rpx; }
.section-title { font-size: 30rpx; font-weight: 600; color: #333; margin-bottom: 20rpx; }
.empty-state { text-align: center; padding: 60rpx; color: #999; font-size: 26rpx; }
</style>
