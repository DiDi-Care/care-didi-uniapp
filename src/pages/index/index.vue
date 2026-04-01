<template>
  <view class="workspace">
    <view class="header">
      <text class="header-title">邦家优护 管理中心</text>
    </view>
    <view class="section-title"><text>系统概览</text></view>
    <view class="empty-state"><text>请使用 PC 端 SaaS 管理系统进行详细操作</text></view>
  </view>
</template>

<script setup>
</script>

<style scoped>
.workspace { padding: 20rpx; }
.header { padding: 30rpx; background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%); border-radius: 20rpx; color: #fff; margin-bottom: 30rpx; }
.header-title { font-size: 36rpx; font-weight: bold; }
.section-title { font-size: 30rpx; font-weight: 600; color: #333; margin-bottom: 20rpx; }
.empty-state { text-align: center; padding: 60rpx; color: #999; font-size: 26rpx; }
</style>
