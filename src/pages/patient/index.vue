<template>
  <view class="workspace">
    <view class="header">
      <text class="header-title">预约护理服务</text>
      <text class="header-subtitle">邦家优护 为您提供专业的陪护方案</text>
    </view>
    <view class="quick-actions">
      <view class="action-card" v-for="item in services" :key="item.label">
        <text class="action-icon">{{ item.icon }}</text>
        <text class="action-label">{{ item.label }}</text>
      </view>
    </view>
    <view class="section-title"><text>我的订单</text></view>
    <view class="empty-state"><text>暂无订单</text></view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
const services = ref([
  { icon: '🏥', label: '医院陪护' },
  { icon: '🏠', label: '居家护理' },
  { icon: '💊', label: '术后康复' },
  { icon: '📞', label: '在线咨询' }
])
</script>

<style scoped>
.workspace { padding: 20rpx; }
.header { padding: 30rpx; background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%); border-radius: 20rpx; color: #fff; margin-bottom: 30rpx; }
.header-title { font-size: 36rpx; font-weight: bold; display: block; }
.header-subtitle { font-size: 24rpx; opacity: 0.8; }
.quick-actions { display: flex; flex-wrap: wrap; gap: 20rpx; margin-bottom: 30rpx; }
.action-card { width: calc(50% - 10rpx); background: #fff; border-radius: 16rpx; padding: 30rpx; text-align: center; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.06); }
.action-icon { font-size: 48rpx; display: block; margin-bottom: 10rpx; }
.action-label { font-size: 26rpx; color: #333; }
.section-title { font-size: 30rpx; font-weight: 600; color: #333; margin-bottom: 20rpx; }
.empty-state { text-align: center; padding: 60rpx; color: #999; font-size: 26rpx; }
</style>
