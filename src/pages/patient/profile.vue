<template>
  <view class="container">
    <!-- 用户信息卡片 -->
    <view class="profile-header">
      <view class="avatar-wrap">
        <text class="avatar-text">{{ userInfo.name ? userInfo.name[0] : '用' }}</text>
      </view>
      <view class="user-detail">
        <text class="user-name">{{ userInfo.name || '用户' }}</text>
        <text class="user-phone">{{ userInfo.phone || userInfo.username || '' }}</text>
      </view>
    </view>

    <!-- 订单统计 -->
    <view class="stats-card">
      <view class="stat-item" @click="goOrders('PENDING_PAY')">
        <text class="stat-num">{{ stats.pendingPay }}</text>
        <text class="stat-label">待支付</text>
      </view>
      <view class="stat-divider"></view>
      <view class="stat-item" @click="goOrders('IN_SERVICE')">
        <text class="stat-num">{{ stats.inService }}</text>
        <text class="stat-label">服务中</text>
      </view>
      <view class="stat-divider"></view>
      <view class="stat-item" @click="goOrders('COMPLETED')">
        <text class="stat-num">{{ stats.completed }}</text>
        <text class="stat-label">已完成</text>
      </view>
    </view>

    <!-- 功能菜单 -->
    <view class="menu-section">
      <view class="menu-item" @click="goOrders('all')">
        <text class="menu-icon">📋</text>
        <text class="menu-label">全部订单</text>
        <text class="menu-arrow">›</text>
      </view>
      <view class="menu-item" @click="goNurseList">
        <text class="menu-icon">👩‍⚕️</text>
        <text class="menu-label">护工列表</text>
        <text class="menu-arrow">›</text>
      </view>
      <view class="menu-item" @click="showComingSoon('我的收藏')">
        <text class="menu-icon">❤️</text>
        <text class="menu-label">我的收藏</text>
        <text class="menu-arrow">›</text>
      </view>
      <view class="menu-item" @click="showComingSoon('地址管理')">
        <text class="menu-icon">📍</text>
        <text class="menu-label">地址管理</text>
        <text class="menu-arrow">›</text>
      </view>
      <view class="menu-item" @click="showComingSoon('联系客服')">
        <text class="menu-icon">💬</text>
        <text class="menu-label">联系客服</text>
        <text class="menu-arrow">›</text>
      </view>
      <view class="menu-item" @click="showComingSoon('帮助中心')">
        <text class="menu-icon">❓</text>
        <text class="menu-label">帮助中心</text>
        <text class="menu-arrow">›</text>
      </view>
    </view>

    <!-- 退出登录 -->
    <view class="logout-btn" @click="handleLogout">退出登录</view>

    <view style="height: 120rpx;"></view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { get } from '../../utils/request.js'

const userInfo = ref({})
const stats = ref({ pendingPay: 0, inService: 0, completed: 0 })

onShow(() => {
  loadUserInfo()
  loadStats()
})

const loadUserInfo = () => {
  const stored = uni.getStorageSync('userInfo')
  if (stored) {
    try { userInfo.value = JSON.parse(stored) } catch (e) {}
  }
}

const loadStats = async () => {
  try {
    const res = await get('/api/care/orders/my', {}, { showLoading: false })
    const orders = Array.isArray(res) ? res : (res?.data || [])
    stats.value = {
      pendingPay: orders.filter(o => o.status === 'PENDING_PAY').length,
      inService: orders.filter(o => o.status === 'IN_SERVICE').length,
      completed: orders.filter(o => o.status === 'COMPLETED').length
    }
  } catch (e) {
    // 忽略错误，保持默认值
  }
}

const goOrders = (tab) => {
  uni.switchTab({ url: '/pages/patient/orders' })
}

const goNurseList = () => {
  uni.navigateTo({ url: '/pages/patient/nurse-list' })
}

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
.container {
  min-height: 100vh;
  background: #f5f7fa;
}

.profile-header {
  background: linear-gradient(135deg, #FF6B35 0%, #e85d2a 100%);
  padding: 60rpx 32rpx 40rpx;
  display: flex;
  align-items: center;
  gap: 24rpx;
}

.avatar-wrap {
  width: 100rpx;
  height: 100rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.25);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.avatar-text {
  font-size: 44rpx;
  font-weight: bold;
  color: #fff;
}

.user-detail {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.user-name {
  font-size: 40rpx;
  font-weight: bold;
  color: #fff;
}

.user-phone {
  font-size: 26rpx;
  color: rgba(255, 255, 255, 0.8);
}

.stats-card {
  background: #fff;
  margin: 16rpx 24rpx;
  border-radius: 16rpx;
  display: flex;
  padding: 32rpx 0;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.06);
}

.stat-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
}

.stat-num {
  font-size: 44rpx;
  font-weight: bold;
  color: #FF6B35;
}

.stat-label {
  font-size: 24rpx;
  color: #999;
}

.stat-divider {
  width: 2rpx;
  background: #f0f0f0;
  margin: 8rpx 0;
}

.menu-section {
  background: #fff;
  margin: 0 24rpx 16rpx;
  border-radius: 16rpx;
  overflow: hidden;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.06);
}

.menu-item {
  display: flex;
  align-items: center;
  padding: 32rpx 28rpx;
  border-bottom: 2rpx solid #f5f5f5;
}

.menu-item:last-child {
  border-bottom: none;
}

.menu-icon {
  font-size: 40rpx;
  margin-right: 20rpx;
}

.menu-label {
  flex: 1;
  font-size: 30rpx;
  color: #333;
}

.menu-arrow {
  font-size: 32rpx;
  color: #ccc;
}

.logout-btn {
  margin: 0 24rpx;
  padding: 28rpx;
  background: #fff;
  border-radius: 16rpx;
  text-align: center;
  font-size: 30rpx;
  color: #f5222d;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.06);
}
</style>
