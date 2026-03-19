<template>
  <view class="workspace">
    <!-- 顶部用户信息栏 -->
    <view class="header">
      <view class="user-info">
        <view class="avatar-circle">
          <text class="avatar-text">{{ userInfo.name ? userInfo.name[0] : '质' }}</text>
        </view>
        <view class="user-detail">
          <text class="user-name">{{ userInfo.name || '质检员' }}</text>
          <text class="user-role-tag">质检端</text>
        </view>
      </view>
      <text class="logout-btn" @click="handleLogout">退出</text>
    </view>

    <!-- 统计数据 -->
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

    <!-- 快捷功能 -->
    <view class="quick-actions">
      <view class="action-card" v-for="item in actions" :key="item.label" @click="showComingSoon(item.label)">
        <text class="action-icon">{{ item.icon }}</text>
        <text class="action-label">{{ item.label }}</text>
      </view>
    </view>

    <view class="section-title"><text>最新待审工单</text></view>
    <view class="empty-state">
      <text class="empty-icon">✅</text>
      <text class="empty-text">暂无待审工单</text>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'

const userInfo = ref({})
const actions = ref([
  { icon: '🔍', label: '服务日志审核' },
  { icon: '📊', label: '质检报告' },
  { icon: '⚠️', label: '异常处理' },
  { icon: '📋', label: '质检任务' }
])

onMounted(() => {
  const stored = uni.getStorageSync('userInfo')
  if (stored) {
    try { userInfo.value = JSON.parse(stored) } catch (e) {}
  }
})

const showComingSoon = (label) => {
  uni.showToast({ title: `${label} 功能开发中`, icon: 'none' })
}

const handleLogout = () => {
  uni.showModal({
    title: '提示',
    content: '确定要退出登录吗？',
    success: (res) => {
      if (res.confirm) {
        uni.removeStorageSync('token')
        uni.removeStorageSync('userInfo')
        uni.reLaunch({ url: '/pages/login/login' })
      }
    }
  })
}
</script>

<style scoped>
.workspace { padding: 20rpx; background: #f5f7fa; min-height: 100vh; }
.header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 30rpx; background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  border-radius: 20rpx; color: #fff; margin-bottom: 30rpx;
}
.user-info { display: flex; align-items: center; gap: 20rpx; }
.avatar-circle {
  width: 80rpx; height: 80rpx; border-radius: 50%;
  background: rgba(255,255,255,0.3); display: flex;
  align-items: center; justify-content: center;
}
.avatar-text { font-size: 36rpx; font-weight: bold; color: #fff; }
.user-name { font-size: 32rpx; font-weight: bold; display: block; }
.user-role-tag { font-size: 22rpx; opacity: 0.85; background: rgba(255,255,255,0.2); padding: 4rpx 16rpx; border-radius: 20rpx; }
.logout-btn { font-size: 26rpx; color: rgba(255,255,255,0.9); border: 2rpx solid rgba(255,255,255,0.5); padding: 10rpx 24rpx; border-radius: 30rpx; }
.stat-row { display: flex; gap: 20rpx; margin-bottom: 30rpx; }
.stat-card { flex: 1; background: #fff; border-radius: 16rpx; padding: 24rpx; text-align: center; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.06); }
.stat-value { font-size: 40rpx; font-weight: bold; color: #333; display: block; }
.stat-label { font-size: 22rpx; color: #999; display: block; margin-top: 8rpx; }
.quick-actions { display: flex; flex-wrap: wrap; gap: 20rpx; margin-bottom: 30rpx; }
.action-card { width: calc(50% - 10rpx); background: #fff; border-radius: 16rpx; padding: 30rpx; text-align: center; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.06); }
.action-icon { font-size: 48rpx; display: block; margin-bottom: 10rpx; }
.action-label { font-size: 26rpx; color: #333; }
.section-title { font-size: 30rpx; font-weight: 600; color: #333; margin-bottom: 20rpx; }
.empty-state { text-align: center; padding: 80rpx 40rpx; background: #fff; border-radius: 16rpx; }
.empty-icon { font-size: 80rpx; display: block; margin-bottom: 20rpx; }
.empty-text { font-size: 26rpx; color: #999; }
</style>
