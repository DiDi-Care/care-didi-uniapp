<template>
  <view class="container" v-if="nurse">
    <!-- 护工基本信息 -->
    <view class="profile-card">
      <view class="avatar-wrap">
        <text class="avatar-text">{{ nurse.name ? nurse.name[0] : '护' }}</text>
      </view>
      <view class="profile-info">
        <view class="name-row">
          <text class="nurse-name">{{ nurse.name }}</text>
          <view class="tags">
            <text v-if="nurse.isVerified" class="tag verified">实名认证</text>
            <text v-if="nurse.type && nurse.type.includes('金牌')" class="tag gold">金牌</text>
          </view>
        </view>
        <text class="nurse-type">{{ nurse.type || '普通护工' }}</text>
        <view class="stats-row">
          <text class="rating">⭐ {{ nurse.rating || '5.0' }}</text>
          <text class="orders-count">{{ nurse.completedOrders || 0 }}单</text>
          <view class="status-badge" :class="nurse.status">{{ getStatusText(nurse.status) }}</view>
        </view>
      </view>
    </view>

    <!-- 详细信息 -->
    <view class="detail-section">
      <text class="section-title">基本信息</text>
      <view class="detail-item">
        <text class="detail-label">年龄</text>
        <text class="detail-value">{{ nurse.age ? nurse.age + '岁' : '未知' }}</text>
      </view>
      <view class="detail-item">
        <text class="detail-label">工作年限</text>
        <text class="detail-value">{{ nurse.workYears ? nurse.workYears + '年' : '未知' }}</text>
      </view>
      <view class="detail-item">
        <text class="detail-label">服务医院</text>
        <text class="detail-value">{{ nurse.hospitalName || '多家医院' }}</text>
      </view>
    </view>

    <!-- 技能标签 -->
    <view class="detail-section" v-if="nurse.skills && nurse.skills.length">
      <text class="section-title">专业技能</text>
      <view class="skills-wrap">
        <text v-for="(skill, i) in nurse.skills" :key="i" class="skill-tag">{{ skill }}</text>
      </view>
    </view>

    <!-- 个人简介 -->
    <view class="detail-section" v-if="nurse.bio">
      <text class="section-title">个人简介</text>
      <text class="bio-text">{{ nurse.bio }}</text>
    </view>

    <!-- 底部预约按钮 -->
    <view class="bottom-bar">
      <view class="btn-book" @click="bookNurse">立即预约</view>
    </view>
  </view>

  <view v-else class="loading-page">
    <text class="loading-text">{{ loadError || '加载中...' }}</text>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { get } from '../../utils/request.js'

const nurse = ref(null)
const loadError = ref('')
let nurseId = null

onLoad((options) => {
  nurseId = options.id
  if (nurseId) loadNurse()
  else loadError.value = '参数错误'
})

const loadNurse = async () => {
  try {
    const res = await get(`/api/care/nurses/${nurseId}`, {}, { showLoading: true })
    nurse.value = res?.data || res
  } catch (e) {
    console.error('加载护工详情失败:', e)
    loadError.value = '加载失败，请返回重试'
  }
}

const bookNurse = () => {
  uni.showToast({ title: '请在首页选择医院和套餐后预约', icon: 'none', duration: 2500 })
}

const getStatusText = (status) => {
  const map = { IDLE: '空闲', BUSY: '忙碌', OFF: '休息', LEAVE: '请假' }
  return map[status] || '空闲'
}
</script>

<style scoped>
.container {
  min-height: 100vh;
  background: #f5f7fa;
  padding-bottom: 160rpx;
}

.profile-card {
  background: linear-gradient(135deg, #FF6B35 0%, #e85d2a 100%);
  padding: 40rpx 32rpx;
  display: flex;
  align-items: center;
  gap: 24rpx;
}

.avatar-wrap {
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.25);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.avatar-text {
  font-size: 52rpx;
  font-weight: bold;
  color: #fff;
}

.profile-info {
  flex: 1;
}

.name-row {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin-bottom: 8rpx;
}

.nurse-name {
  font-size: 40rpx;
  font-weight: bold;
  color: #fff;
}

.tags {
  display: flex;
  gap: 8rpx;
}

.tag {
  padding: 4rpx 12rpx;
  border-radius: 4rpx;
  font-size: 20rpx;
}

.tag.verified { background: rgba(24, 144, 255, 0.3); color: #fff; }
.tag.gold { background: rgba(250, 140, 22, 0.3); color: #fff; }

.nurse-type {
  display: block;
  font-size: 26rpx;
  color: rgba(255, 255, 255, 0.8);
  margin-bottom: 12rpx;
}

.stats-row {
  display: flex;
  align-items: center;
  gap: 20rpx;
}

.rating {
  font-size: 26rpx;
  color: #ffe58f;
}

.orders-count {
  font-size: 26rpx;
  color: rgba(255, 255, 255, 0.8);
}

.status-badge {
  padding: 6rpx 16rpx;
  border-radius: 6rpx;
  font-size: 22rpx;
}

.status-badge.IDLE { background: rgba(82, 196, 26, 0.2); color: #b7eb8f; }
.status-badge.BUSY { background: rgba(245, 34, 45, 0.2); color: #ffa39e; }
.status-badge.OFF,
.status-badge.LEAVE { background: rgba(255, 255, 255, 0.15); color: rgba(255, 255, 255, 0.7); }

.detail-section {
  background: #fff;
  margin: 16rpx 24rpx;
  border-radius: 16rpx;
  padding: 28rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.05);
}

.section-title {
  display: block;
  font-size: 30rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 20rpx;
}

.detail-item {
  display: flex;
  padding: 14rpx 0;
  border-bottom: 2rpx solid #f5f5f5;
}

.detail-item:last-child {
  border-bottom: none;
}

.detail-label {
  font-size: 28rpx;
  color: #999;
  width: 140rpx;
}

.detail-value {
  font-size: 28rpx;
  color: #333;
  flex: 1;
}

.skills-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.skill-tag {
  padding: 8rpx 20rpx;
  background: #f0f2ff;
  color: #FF6B35;
  border-radius: 6rpx;
  font-size: 26rpx;
}

.bio-text {
  font-size: 28rpx;
  color: #555;
  line-height: 1.7;
}

.bottom-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 20rpx 32rpx;
  background: #fff;
  box-shadow: 0 -2rpx 12rpx rgba(0, 0, 0, 0.08);
}

.btn-book {
  background: linear-gradient(135deg, #FF6B35, #e85d2a);
  color: #fff;
  text-align: center;
  padding: 28rpx;
  border-radius: 50rpx;
  font-size: 32rpx;
  font-weight: bold;
}

.loading-page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
}

.loading-text {
  font-size: 28rpx;
  color: #999;
}
</style>
