<template>
  <view class="container" v-if="nurse">
    <!-- 资料卡 — 参考项目经理端护工详情 -->
    <view class="profile-card">
      <view class="profile-banner"></view>
      <view class="profile-body">
        <view class="profile-avatar-lg">
          <text class="profile-avatar-char">{{ nurse.name ? nurse.name[0] : '护' }}</text>
        </view>
        <text class="profile-name">{{ nurse.name }}</text>
        <text class="profile-id">{{ nurse.phone || '' }}{{ nurse.type ? ' | ' + nurse.type : '' }}</text>
        <view class="profile-stats-row">
          <view class="profile-stat-item">
            <text class="profile-stat-num">{{ nurse.rating || '5.0' }}</text>
            <text class="profile-stat-label">评分</text>
          </view>
          <view class="profile-stat-item">
            <text class="profile-stat-num">{{ nurse.ordersCompleted || nurse.completedOrders || 0 }}</text>
            <text class="profile-stat-label">服务单</text>
          </view>
          <view class="profile-stat-item">
            <text :class="['profile-stat-num', nurse.status === 'IDLE' ? 'green' : 'red']">{{ getStatusText(nurse.status) }}</text>
            <text class="profile-stat-label">状态</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 基本信息 -->
    <view class="section-box">
      <text class="section-label">基本信息</text>
      <view class="info-card">
        <view class="info-item" v-if="nurse.age">
          <text class="info-key">年龄</text>
          <text class="info-val">{{ nurse.age }}岁</text>
        </view>
        <view class="info-item" v-if="nurse.workYears">
          <text class="info-key">工作年限</text>
          <text class="info-val">{{ nurse.workYears }}年</text>
        </view>
        <view class="info-item">
          <text class="info-key">服务医院</text>
          <text class="info-val">{{ nurse.hospitalName || '多家医院' }}</text>
        </view>
      </view>
    </view>

    <!-- 技能标签 -->
    <view class="section-box" v-if="parsedSkills.length > 0">
      <text class="section-label">专业技能</text>
      <view class="skills-wrap">
        <text class="skill-chip" v-for="(skill, i) in parsedSkills" :key="i">{{ skill }}</text>
      </view>
    </view>

    <!-- 个人简介 -->
    <view class="section-box section-box-bio" v-if="nurse.bio">
      <text class="section-label">个人简介</text>
      <text class="bio-text">{{ nurse.bio }}</text>
    </view>

    <!-- 底部操作栏：返回 + 拨打电话 -->
    <view class="bottom-bar">
      <view class="btn-back" @click="goBack">返回</view>
      <view v-if="nurse.phone" class="btn-call" @click="callNurse">拨打电话</view>
    </view>
  </view>

  <view v-else class="loading-page">
    <text class="loading-text">{{ loadError || '加载中...' }}</text>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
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
    loadError.value = '加载失败，请返回重试'
  }
}

const parsedSkills = computed(() => {
  const s = nurse.value?.skills
  if (!s) return []
  if (Array.isArray(s)) return s
  return String(s).split(/[、,，]/).map(i => i.trim()).filter(Boolean)
})

const callNurse = () => {
  if (nurse.value?.phone) {
    uni.makePhoneCall({ phoneNumber: nurse.value.phone })
  }
}

const goBack = () => {
  uni.navigateBack()
}

const getStatusText = (status) => {
  const map = { IDLE: '空闲', BUSY: '服务中', OFF: '休息', LEAVE: '请假' }
  return map[status] || '空闲'
}
</script>

<style scoped>
.container {
  min-height: 100vh;
  background: #f4f6fb;
  padding-bottom: 140rpx;
}

/* 资料卡 — 参考项目经理端 */
.profile-card {
  background: #fff;
  border-radius: 20rpx;
  margin: 24rpx 28rpx;
  overflow: hidden;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06);
}

.profile-banner {
  height: 140rpx;
  background: linear-gradient(135deg, #FF6B35, #e85d2a);
}

.profile-body {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0 28rpx 28rpx;
  margin-top: -70rpx;
}

.profile-avatar-lg {
  width: 140rpx;
  height: 140rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #FF6B35, #e85d2a);
  border: 8rpx solid #fff;
  display: flex;
  align-items: center;
  justify-content: center;
}

.profile-avatar-char {
  font-size: 56rpx;
  color: #fff;
  font-weight: bold;
}

.profile-name {
  font-size: 38rpx;
  font-weight: bold;
  color: #1f2937;
  margin-top: 16rpx;
}

.profile-id {
  font-size: 22rpx;
  color: #6b7280;
  margin-top: 4rpx;
}

.profile-stats-row {
  display: flex;
  width: 100%;
  justify-content: space-around;
  margin-top: 24rpx;
  padding-top: 24rpx;
  border-top: 2rpx solid #f3f4f6;
}

.profile-stat-item {
  text-align: center;
}

.profile-stat-num {
  font-size: 34rpx;
  font-weight: bold;
  color: #1f2937;
  display: block;
}

.profile-stat-num.green { color: #22c55e; }
.profile-stat-num.red { color: #ef4444; }

.profile-stat-label {
  font-size: 22rpx;
  color: #9ca3af;
}

/* 信息区块 */
.section-box {
  padding: 0 28rpx 24rpx;
}

.section-label {
  font-size: 26rpx;
  font-weight: bold;
  color: #1f2937;
  display: block;
  margin-bottom: 16rpx;
}

.info-card {
  background: #fff;
  border-radius: 16rpx;
  padding: 16rpx 24rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04);
}

.info-item {
  display: flex;
  justify-content: space-between;
  padding: 14rpx 0;
  border-bottom: 2rpx solid #f3f4f6;
}

.info-item:last-child { border-bottom: none; }

.info-key {
  font-size: 26rpx;
  color: #9ca3af;
}

.info-val {
  font-size: 26rpx;
  color: #374151;
  font-weight: 500;
}

/* 技能标签 */
.skills-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
}

.skill-chip {
  font-size: 22rpx;
  background: #fff7ed;
  color: #ea580c;
  padding: 8rpx 20rpx;
  border-radius: 8rpx;
}

/* 简介 */
.section-box-bio {
  margin-top: 8rpx;
  padding-bottom: 32rpx;
}

.bio-text {
  font-size: 26rpx;
  color: #4b5563;
  line-height: 1.8;
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx 28rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04);
}

/* 底部操作栏 */
.bottom-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 20rpx 32rpx;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  background: #fff;
  box-shadow: 0 -2rpx 12rpx rgba(0, 0, 0, 0.08);
  display: flex;
  gap: 16rpx;
  align-items: center;
}

.btn-back {
  flex: 1;
  background: #f3f4f6;
  color: #374151;
  text-align: center;
  padding: 24rpx;
  border-radius: 14rpx;
  font-size: 30rpx;
  font-weight: 600;
}

.btn-call {
  flex: 1;
  background: linear-gradient(135deg, #FF6B35, #e85d2a);
  color: #fff;
  text-align: center;
  padding: 24rpx;
  border-radius: 14rpx;
  font-size: 30rpx;
  font-weight: 600;
  box-shadow: 0 6rpx 16rpx rgba(255, 107, 53, 0.25);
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
