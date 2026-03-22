<template>
  <view class="page">
    <view class="header">
      <view class="header-deco"></view>
      <view class="header-main">
        <view class="header-top">
          <view>
            <text class="name">{{ nurseName }}，{{ greeting }}！</text>
            <view class="score-chip">
              <text class="score-star">★</text>
              <text class="score-text">{{ nurseScore.toFixed(0) }} 分</text>
            </view>
          </view>
          <view class="balance-box" @click="go('/pages/nurse/wallet')">
            <text class="balance-label">当前余额</text>
            <text class="balance-value">¥{{ balance }}</text>
          </view>
        </view>

        <view class="header-stats">
          <view class="header-stat-item">
            <text class="header-stat-label">服务时长</text>
            <text class="header-stat-value">{{ serviceHours }}h</text>
          </view>
          <view class="header-stat-item">
            <text class="header-stat-label">今日收益</text>
            <text class="header-stat-value">¥{{ todayIncome }}</text>
          </view>
          <view class="header-stat-item">
            <text class="header-stat-label">本月累计</text>
            <text class="header-stat-value">¥{{ monthIncome }}</text>
          </view>
          <view class="header-stat-item no-border">
            <text class="header-stat-label">护工积分</text>
            <text class="header-stat-value">{{ nursePoints }}</text>
          </view>
        </view>
      </view>
    </view>

    <view class="card menu">
      <view class="menu-item" @click="go('/pages/nurse/wallet')"><text>我的钱包</text><text>›</text></view>
      <view class="menu-item" @click="go('/pages/nurse/service-log')"><text>护理日志</text><text>›</text></view>
      <view class="menu-item" @click="go('/pages/nurse/training')"><text>培训中心</text><text>›</text></view>
      <view class="menu-item" @click="go('/pages/nurse/report')"><text>异常上报</text><text>›</text></view>
    </view>

    <button class="logout" @click="logout">退出登录</button>

  </view>
  <NurseTabbar active="mine" />
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { get } from '../../utils/request'
import NurseTabbar from './components/NurseTabbar.vue'

const nurseName = ref('李阿姨')
const nurseScore = ref(5)
const balance = ref('0.00')
const serviceHours = ref(0)
const todayIncome = ref('0')
const monthIncome = ref('0')
const nursePoints = ref('0.00')

const greeting = computed(() => {
  const h = new Date().getHours()
  if (h < 11) return '上午好'
  if (h < 18) return '下午好'
  return '晚上好'
})

onMounted(async () => {
  const raw = uni.getStorageSync('userInfo')
  if (raw) {
    try {
      const u = JSON.parse(raw)
      nurseName.value = u.nurseName || u.name || '李阿姨'
      nurseScore.value = Number(u.nurseRating || u.score || 5)
      if (u.balance != null) balance.value = Number(u.balance).toFixed(2)
      if (u.serviceHours != null) serviceHours.value = Number(u.serviceHours || 0)
      if (u.points != null) nursePoints.value = Number(u.points || 0).toFixed(2)
    } catch (e) {}
  }

  const txs = await get('/api/care/nurse/transactions', {}, { showLoading: false })
  const list = Array.isArray(txs) ? txs : []
  const now = new Date()
  let today = 0
  let month = 0

  list.forEach((i) => {
    if (i.type !== 'income') return
    const d = new Date(i.createdAt)
    if (Number.isNaN(d.getTime())) return
    const amount = Number(i.amount || 0)
    if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()) {
      month += amount
      if (d.getDate() === now.getDate()) today += amount
    }
  })

  todayIncome.value = today.toFixed(0)
  monthIncome.value = month.toFixed(0)
})

function go(url) {
  uni.navigateTo({ url })
}

function logout() {
  uni.showModal({
    title: '提示',
    content: '确定退出登录吗？',
    success: (res) => {
      if (!res.confirm) return
      uni.removeStorageSync('token')
      uni.removeStorageSync('userInfo')
      uni.reLaunch({ url: '/pages/login/login' })
    }
  })
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: #f4f6fb;
  padding: 24rpx;
  padding-bottom: 150rpx;
}

.header {
  position: relative;
  overflow: hidden;
  background: linear-gradient(135deg, #f59e0b 0%, #ea580c 100%);
  border-radius: 32rpx;
  padding: 30rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 14rpx 36rpx rgba(234, 88, 12, 0.28);
}

.header-deco {
  position: absolute;
  right: -44rpx;
  top: -50rpx;
  width: 190rpx;
  height: 190rpx;
  border-radius: 999rpx;
  background: rgba(255, 255, 255, 0.14);
}

.header-main {
  position: relative;
  z-index: 1;
}

.header-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.name {
  display: block;
  color: #fff;
  font-size: 36rpx;
  font-weight: 700;
}

.score-chip {
  margin-top: 12rpx;
  display: inline-flex;
  align-items: center;
  border-radius: 16rpx;
  padding: 6rpx 14rpx;
  background: rgba(0, 0, 0, 0.12);
}

.score-star {
  margin-right: 8rpx;
  color: #fff7d6;
  font-size: 22rpx;
}

.score-text {
  color: #fff;
  font-size: 22rpx;
  font-weight: 700;
}

.balance-box {
  text-align: right;
}

.balance-label {
  display: block;
  color: rgba(255, 255, 255, 0.88);
  font-size: 20rpx;
}

.balance-value {
  margin-top: 8rpx;
  display: block;
  color: #fff;
  font-size: 34rpx;
  font-weight: 700;
  line-height: 1.1;
}

.header-stats {
  margin-top: 24rpx;
  padding-top: 20rpx;
  border-top: 1rpx solid rgba(255, 255, 255, 0.22);
  display: flex;
}

.header-stat-item {
  flex: 1;
  text-align: center;
  border-right: 1rpx solid rgba(255, 255, 255, 0.2);
}

.header-stat-item.no-border {
  border-right: none;
}

.header-stat-label {
  display: block;
  color: rgba(255, 255, 255, 0.88);
  font-size: 20rpx;
}

.header-stat-value {
  margin-top: 8rpx;
  display: block;
  color: #fff;
  font-size: 28rpx;
  font-weight: 700;
}

.card {
  background: #fff;
  border-radius: 24rpx;
  padding: 24rpx;
  margin-bottom: 18rpx;
  box-shadow: 0 8rpx 24rpx rgba(31, 41, 55, 0.06);
}

.menu-item {
  display: flex;
  justify-content: space-between;
  padding: 18rpx 0;
  border-bottom: 1rpx solid #f3f4f6;
  font-size: 25rpx;
  color: #111827;
}

.menu-item:last-child {
  border-bottom: none;
}

.logout {
  background: #fff;
  color: #ef4444;
  border-radius: 18rpx;
  height: 82rpx;
  line-height: 82rpx;
  font-size: 27rpx;
}
</style>
