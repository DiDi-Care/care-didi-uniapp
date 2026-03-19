<template>
  <view class="workspace">
    <view class="header">
      <text class="header-title">质检经理工作台</text>
    </view>
    <view class="stat-row">
      <view class="stat-card">
        <text class="stat-value">0</text>
        <text class="stat-label">待审核</text>
      </view>
      <view class="stat-card">
        <text class="stat-value">0</text>
        <text class="stat-label">已审核</text>
      </view>
      <view class="stat-card">
        <text class="stat-value">0</text>
        <text class="stat-label">驳回</text>
      </view>
    </view>
    <view class="section-title"><text>最新待审工单</text></view>
    <view class="empty-state"><text>暂无待审工单</text></view>
  </view>
</template>

<script setup>
</script>

<style scoped>
.workspace { padding: 20rpx; }
.header { padding: 30rpx; background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); border-radius: 20rpx; color: #fff; margin-bottom: 30rpx; }
.header-title { font-size: 36rpx; font-weight: bold; }
.stat-row { display: flex; gap: 20rpx; margin-bottom: 30rpx; }
.stat-card { flex: 1; background: #fff; border-radius: 16rpx; padding: 24rpx; text-align: center; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.06); }
.stat-value { font-size: 40rpx; font-weight: bold; color: #333; display: block; }
.stat-label { font-size: 22rpx; color: #999; display: block; margin-top: 8rpx; }
.section-title { font-size: 30rpx; font-weight: 600; color: #333; margin-bottom: 20rpx; }
.empty-state { text-align: center; padding: 60rpx; color: #999; font-size: 26rpx; }
</style>
