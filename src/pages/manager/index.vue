<template>
  <view class="workspace">
    <view class="header">
      <text class="header-title">项目经理工作台</text>
    </view>
    <view class="quick-actions">
      <view class="action-card" v-for="item in actions" :key="item.label">
        <text class="action-icon">{{ item.icon }}</text>
        <text class="action-label">{{ item.label }}</text>
      </view>
    </view>
    <view class="section-title"><text>护工排班概览</text></view>
    <view class="empty-state"><text>数据加载中...</text></view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
const actions = ref([
  { icon: '📋', label: '护工排班' },
  { icon: '📊', label: '工单统计' },
  { icon: '👥', label: '团队管理' },
  { icon: '🔔', label: '消息通知' }
])
</script>

<style scoped>
.workspace { padding: 20rpx; }
.header { padding: 30rpx; background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); border-radius: 20rpx; color: #fff; margin-bottom: 30rpx; }
.header-title { font-size: 36rpx; font-weight: bold; }
.quick-actions { display: flex; flex-wrap: wrap; gap: 20rpx; margin-bottom: 30rpx; }
.action-card { width: calc(50% - 10rpx); background: #fff; border-radius: 16rpx; padding: 30rpx; text-align: center; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.06); }
.action-icon { font-size: 48rpx; display: block; margin-bottom: 10rpx; }
.action-label { font-size: 26rpx; color: #333; }
.section-title { font-size: 30rpx; font-weight: 600; color: #333; margin-bottom: 20rpx; }
.empty-state { text-align: center; padding: 60rpx; color: #999; font-size: 26rpx; }
</style>
