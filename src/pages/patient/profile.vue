<template>
  <scroll-view scroll-y class="container">
    <!-- 顶部 header -->
    <view class="profile-header">
      <view class="header-inner">
        <view class="avatar-wrap">
          <text class="avatar-text">{{ userInfo.name ? userInfo.name[0] : '用' }}</text>
        </view>
        <view class="user-detail">
          <text class="user-name">{{ userInfo.name || '用户' }}</text>
          <text class="user-sub">{{ userInfo.phone || userInfo.username || '登录后享受更多权益' }}</text>
        </view>
        <text class="header-arrow">›</text>
      </view>
    </view>

    <!-- Stats 卡片（悬浮） -->
    <view class="stats-card">
      <view class="stat-item" @click="goOrdersTab('PENDING_PAY')">
        <text class="stat-num">{{ stats.pendingPay }}</text>
        <text class="stat-label">待支付</text>
      </view>
      <view class="stat-divider"></view>
      <view class="stat-item" @click="goOrdersTab('IN_SERVICE')">
        <text class="stat-num">{{ stats.inService }}</text>
        <text class="stat-label">服务中</text>
      </view>
      <view class="stat-divider"></view>
      <view class="stat-item" @click="goOrdersTab('COMPLETED')">
        <text class="stat-num">{{ stats.completed }}</text>
        <text class="stat-label">已完成</text>
      </view>
    </view>

    <!-- 订单状态栏 -->
    <view class="order-bar">
      <view class="order-bar-item" @click="goOrdersTab('PENDING')">
        <image class="order-bar-svg" src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjZCMzUiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48cmVjdCB3aWR0aD0iMjAiIGhlaWdodD0iMTQiIHg9IjIiIHk9IjUiIHJ4PSIyIi8+PGxpbmUgeDE9IjIiIHgyPSIyMiIgeTE9IjEwIiB5Mj0iMTAiLz48L3N2Zz4=" />
        <text class="order-bar-label">待付款/确认</text>
      </view>
      <view class="order-bar-item" @click="goOrdersTab('IN_SERVICE')">
        <image class="order-bar-svg" src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjZCMzUiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48Y2lyY2xlIGN4PSIxMiIgY3k9IjEyIiByPSIxMCIvPjxwb2x5bGluZSBwb2ludHM9IjEyIDYgMTIgMTIgMTYgMTQiLz48L3N2Zz4=" />
        <text class="order-bar-label">服务中</text>
      </view>
      <view class="order-bar-item" @click="goOrdersTab('COMPLETED')">
        <image class="order-bar-svg" src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjZCMzUiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48cGF0aCBkPSJNMjEgMTVhMiAyIDAgMCAxLTIgMkg3bC00IDRWNWEyIDIgMCAwIDEgMi0yaDE0YTIgMiAwIDAgMSAyIDJ6Ii8+PC9zdmc+" />
        <text class="order-bar-label">待评价</text>
      </view>
      <view class="order-bar-item" @click="goOrdersTab('all')">
        <image class="order-bar-svg" src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjZCMzUiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48cGF0aCBkPSJNMTUgMkgzYTEgMSAwIDAgMC0xIDF2MThhMSAxIDAgMCAwIDEgMWgxOGExIDEgMCAwIDAgMS0xVjlsLTctN3oiLz48cGF0aCBkPSJNMTUgMnY3aDciLz48bGluZSB4MT0iOSIgeDI9IjE1IiB5MT0iMTIiIHkyPSIxMiIvPjxsaW5lIHgxPSI5IiB4Mj0iMTUiIHkxPSIxNiIgeTI9IjE2Ii8+PGxpbmUgeDE9IjkiIHgyPSIxMSIgeTE9IjgiIHkyPSI4Ii8+PC9zdmc+" />
        <text class="order-bar-label">全部订单</text>
      </view>
    </view>

    <!-- 我的亲友 -->
    <view class="menu-card">
      <view class="menu-item-rich" @click="goFriends">
        <view class="menu-icon-wrap blue">
          <text class="menu-icon-emoji">👥</text>
        </view>
        <view class="menu-rich-content">
          <text class="menu-rich-title">被照护人列表</text>
          <text class="menu-rich-sub">管理被照护人信息</text>
        </view>
        <text class="menu-arrow">›</text>
      </view>
    </view>

    <!-- 常用工具 -->
    <view class="tools-card">
      <text class="tools-title">常用工具</text>
      <view class="tools-grid">
        <!-- 联系客服 Headset orange -->
        <view class="tool-item" @click="showComingSoon('联系客服')">
          <image class="tool-svg" src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9IiNGRjZCMzUiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48cGF0aCBkPSJNMyAxOHYtNmE5IDkgMCAwIDEgMTggMHY2Ii8+PHBhdGggZD0iTTIxIDE5YTIgMiAwIDAgMS0yIDJoLTFhMiAyIDAgMCAxLTItMnYtM2EyIDIgMCAwIDEgMi0yaDN6Ii8+PHBhdGggZD0iTTMgMTlhMiAyIDAgMCAwIDIgMmgxYTIgMiAwIDAgMCAyLTJ2LTNhMiAyIDAgMCAwLTItMkgzeiIvPjwvc3ZnPg==" />
          <text class="tool-label">联系客服</text>
        </view>
        <!-- 情感陪伴 HeartHandshake rose -->
        <view class="tool-item" @click="showComingSoon('情感陪伴')">
          <image class="tool-svg" src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9IiNmNDMzNjkiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48cGF0aCBkPSJNMTkgMTRjMS40OS0xLjQ2IDMtMy4yMSAzLTUuNUE1LjUgNS41IDAgMCAwIDExLjUgNWwtLjUuNS0uNS0uNUE1LjUgNS41IDAgMCAwIDIgOC41YzAgMi4zIDEuNSA0LjA1IDMgNS41bDcgN3oiLz48cGF0aCBkPSJNMTIgNSA5LjA0IDcuOTZhMiAyIDAgMCAwIDAgMi44M2wuMDEuMDFhMiAyIDAgMCAwIDIuODMgMGwuMTYtLjE2YTEgMSAwIDAgMSAxLjQxIDBsLjE2LjE2YTIgMiAwIDAgMCAyLjgzIDBsLjAxLS4wMWEyIDIgMCAwIDAgMC0yLjgzTDEyIDV6Ii8+PC9zdmc+" />
          <text class="tool-label">情感陪伴</text>
        </view>
        <!-- 帮助中心 HelpCircle purple -->
        <view class="tool-item" @click="showComingSoon('帮助中心')">
          <image class="tool-svg" src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9IiM3MjJlZDEiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48Y2lyY2xlIGN4PSIxMiIgY3k9IjEyIiByPSIxMCIvPjxwYXRoIGQ9Ik05LjA5IDlhMyAzIDAgMCAxIDUuODMgMWMwIDItMyAzLTMgMyIvPjxsaW5lIHgxPSIxMiIgeTE9IjE3IiB4Mj0iMTIuMDEiIHkyPSIxNyIvPjwvc3ZnPg==" />
          <text class="tool-label">帮助中心</text>
        </view>
      </view>
    </view>

    <!-- 退出登录 -->
    <view class="logout-wrap">
      <view class="logout-btn" @click="handleLogout">退出登录</view>
    </view>

    <view style="height: 120rpx;"></view>
  </scroll-view>
</template>

<script setup>
import { ref } from 'vue'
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
    const userInfo = uni.getStorageSync('userInfo')
    const user = userInfo ? JSON.parse(userInfo) : {}
    const patientId = user.id || user.patientId || ''
    if (!patientId) return
    const res = await get('/api/care/orders/stats', { patientId }, { showLoading: false })
    stats.value = {
      pendingPay: res?.pendingPay || 0,
      inService: res?.inService || 0,
      completed: res?.completed || 0
    }
  } catch (e) {}
}

const goFriends = () => {
  uni.navigateTo({ url: '/pages/patient/friends' })
}

const goOrders = () => {
  uni.switchTab({ url: '/pages/patient/orders' })
}

const goOrdersTab = (tab) => {
  // 通过 storage 传递目标 tab，orders 页面 onShow 时读取
  uni.setStorageSync('ordersInitTab', tab)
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

/* 顶部 header */
.profile-header {
  background: linear-gradient(135deg, #FF6B35 0%, #e85d2a 100%);
  padding: 80rpx 32rpx 100rpx;
  border-radius: 0 0 48rpx 48rpx;
}

.header-inner {
  display: flex;
  align-items: center;
  gap: 24rpx;
}

.avatar-wrap {
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.15);
}

.avatar-text {
  font-size: 52rpx;
  font-weight: bold;
  color: #FF6B35;
}

.user-detail {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}

.user-name {
  font-size: 40rpx;
  font-weight: bold;
  color: #fff;
}

.user-sub {
  font-size: 26rpx;
  color: rgba(255, 255, 255, 0.8);
}

.header-arrow {
  font-size: 40rpx;
  color: rgba(255,255,255,0.6);
}

/* Stats 卡片悬浮 */
.stats-card {
  background: #fff;
  margin: -48rpx 32rpx 0;
  border-radius: 20rpx;
  display: flex;
  padding: 36rpx 0;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.1);
  position: relative;
  z-index: 10;
}

.stat-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8rpx;
}

.stat-num {
  font-size: 48rpx;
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

/* 订单状态栏 */
.order-bar {
  background: #fff;
  margin: 24rpx 32rpx 0;
  border-radius: 20rpx;
  display: flex;
  justify-content: space-between;
  padding: 32rpx 16rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.06);
}

.order-bar-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12rpx;
}

.order-bar-svg {
  width: 48rpx;
  height: 48rpx;
}

.order-bar-label {
  font-size: 22rpx;
  color: #666;
}

/* 我的亲友卡片 */
.menu-card {
  background: #fff;
  margin: 24rpx 32rpx 0;
  border-radius: 20rpx;
  overflow: hidden;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.06);
}

.menu-item-rich {
  display: flex;
  align-items: center;
  padding: 28rpx 28rpx;
  gap: 20rpx;
}

.menu-icon-wrap {
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.menu-icon-wrap.blue {
  background: #e8f0ff;
}

.menu-icon-emoji {
  font-size: 36rpx;
}

.menu-rich-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6rpx;
}

.menu-rich-title {
  font-size: 30rpx;
  font-weight: bold;
  color: #222;
}

.menu-rich-sub {
  font-size: 24rpx;
  color: #999;
}

.menu-arrow {
  font-size: 36rpx;
  color: #ccc;
}

/* 常用工具 */
.tools-card {
  background: #fff;
  margin: 24rpx 32rpx 0;
  border-radius: 20rpx;
  padding: 32rpx 28rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.06);
}

.tools-title {
  display: block;
  font-size: 30rpx;
  font-weight: bold;
  color: #222;
  margin-bottom: 32rpx;
}

.tools-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 40rpx 0;
}

.tool-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12rpx;
}

.tool-svg {
  width: 52rpx;
  height: 52rpx;
}

.tool-label {
  font-size: 22rpx;
  color: #666;
}

/* 退出登录 */
.logout-wrap {
  margin: 24rpx 32rpx 0;
}

.logout-btn {
  background: #fff;
  border-radius: 20rpx;
  padding: 32rpx;
  text-align: center;
  font-size: 30rpx;
  font-weight: bold;
  color: #f5222d;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.06);
}
</style>
