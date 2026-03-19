<template>
  <view class="page">
    <!-- 顶部医院图片区 -->
    <view class="hospital-hero">
      <image class="hero-bg" :src="selectedHospital.coverImage || '/static/hospital-default.jpg'" mode="aspectFill" />
      <view class="hero-overlay"></view>
      <!-- 定位信息 -->
      <view class="location-bar">
        <text class="location-icon">📍</text>
        <text class="location-name">{{ selectedHospital.name }}（{{ selectedHospital.distance || '最近' }}）</text>
      </view>
    </view>

    <!-- 主操作卡片 -->
    <view class="main-card">
      <!-- 医院选择行 -->
      <view class="card-row hospital-row" @click="showHospitalPicker = true">
        <text class="row-title">{{ selectedHospital.name }}</text>
        <text class="row-arrow">›</text>
      </view>

      <view class="divider"></view>

      <!-- 病区/科室 -->
      <view class="card-row" @click="showDeptPicker = true">
        <text class="row-label">病区/科室</text>
        <view class="row-right">
          <text class="row-placeholder" v-if="!selectedDept">请选择病区/科室</text>
          <text class="row-value" v-else>{{ selectedDept }}</text>
          <text class="row-arrow">›</text>
        </view>
      </view>

      <view class="divider"></view>

      <!-- 床位号 -->
      <view class="card-row">
        <text class="row-label">床位号</text>
        <view class="bed-input-wrap">
          <input
            :value="bedNo"
            @input="bedNo = $event.detail.value"
            placeholder="请输入床位号"
            placeholder-class="input-placeholder"
            type="text"
          />
        </view>
      </view>

      <!-- 立即下单按钮 -->
      <view class="btn-order" @click="handleOrder">立即下单</view>
    </view>

    <!-- 更多服务 -->
    <view class="more-services">
      <text class="services-title">更多服务</text>
      <view class="services-grid">
        <view class="service-item" @click="showComingSoon('补缴费用')">
          <view class="service-icon-wrap blue">
            <text class="service-icon">💳</text>
          </view>
          <view class="service-text">
            <text class="service-name">补缴费用</text>
            <text class="service-desc">补缴剩余费用</text>
          </view>
        </view>
        <view class="service-item" @click="showComingSoon('费用代付')">
          <view class="service-icon-wrap green">
            <text class="service-icon">💰</text>
          </view>
          <view class="service-text">
            <text class="service-name">费用代付</text>
            <text class="service-desc">帮家人付款</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 医院选择弹窗 -->
    <view class="picker-mask" v-if="showHospitalPicker" @click="showHospitalPicker = false"></view>
    <view class="picker-sheet" v-if="showHospitalPicker">
      <view class="picker-header">
        <text class="picker-title">选择医院</text>
        <text class="picker-close" @click="showHospitalPicker = false">✕</text>
      </view>
      <scroll-view scroll-y class="picker-list">
        <view
          v-for="h in hospitals"
          :key="h.id"
          class="picker-item"
          :class="{ active: selectedHospital.id === h.id }"
          @click="pickHospital(h)"
        >
          <view class="picker-item-info">
            <text class="picker-item-name">{{ h.name }}</text>
            <text class="picker-item-sub">{{ h.level || '综合医院' }} · {{ h.distance || '附近' }}</text>
          </view>
          <text class="picker-check" v-if="selectedHospital.id === h.id">✓</text>
        </view>
        <view v-if="hospitals.length === 0" class="picker-empty">
          <text>{{ loadingHospitals ? '加载中...' : '暂无医院数据' }}</text>
        </view>
      </scroll-view>
    </view>

    <!-- 病区选择弹窗 -->
    <view class="picker-mask" v-if="showDeptPicker" @click="showDeptPicker = false"></view>
    <view class="picker-sheet" v-if="showDeptPicker">
      <view class="picker-header">
        <text class="picker-title">选择病区/科室</text>
        <text class="picker-close" @click="showDeptPicker = false">✕</text>
      </view>
      <scroll-view scroll-y class="picker-list">
        <view
          v-for="dept in depts"
          :key="dept"
          class="picker-item"
          :class="{ active: selectedDept === dept }"
          @click="pickDept(dept)"
        >
          <text class="picker-item-name">{{ dept }}</text>
          <text class="picker-check" v-if="selectedDept === dept">✓</text>
        </view>
      </scroll-view>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { get } from '../../utils/request.js'

const userInfo = ref({})
const hospitals = ref([])
const loadingHospitals = ref(false)
const showHospitalPicker = ref(false)
const showDeptPicker = ref(false)

const selectedHospital = ref({ id: null, name: '请选择医院', distance: '最近', coverImage: '/static/images/hospital-default.jpg' })
const selectedDept = ref('')
const bedNo = ref('')

// 常见科室列表（后续可从接口获取）
const depts = ref([
  '普外科', '骨科', '神经内科', '神经外科', '心内科', '呼吸内科',
  'ICU重症监护', '肿瘤科', '老年科', '康复科', '妇产科', '儿科'
])

onShow(() => {
  const stored = uni.getStorageSync('userInfo')
  if (stored) {
    try { userInfo.value = JSON.parse(stored) } catch (e) {}
  }
})

onMounted(() => {
  loadHospitals()
})

const loadHospitals = async () => {
  loadingHospitals.value = true
  try {
    const res = await get('/api/care/hospitals', {}, { showLoading: false })
    const list = Array.isArray(res) ? res : (res?.data || [])
    hospitals.value = list
    if (list.length > 0 && !selectedHospital.value.id) {
      selectedHospital.value = { ...list[0], coverImage: list[0].coverImage || '/static/images/hospital-default.jpg' }
    }
  } catch (e) {
    hospitals.value = []
  } finally {
    loadingHospitals.value = false
  }
}

const pickHospital = (h) => {
  selectedHospital.value = { ...h, coverImage: h.coverImage || '/static/images/hospital-default.jpg' }
  selectedDept.value = ''
  showHospitalPicker.value = false
}

const pickDept = (dept) => {
  selectedDept.value = dept
  showDeptPicker.value = false
}

const handleOrder = () => {
  if (!selectedHospital.value.id) {
    uni.showToast({ title: '请先选择医院', icon: 'none' })
    return
  }
  if (!selectedDept.value) {
    uni.showToast({ title: '请选择病区/科室', icon: 'none' })
    return
  }
  if (!bedNo.value.trim()) {
    uni.showToast({ title: '请输入床位号', icon: 'none' })
    return
  }
  // 跳转到服务项目选择列表
  uni.navigateTo({
    url: `/pages/patient/service-list?hospitalId=${selectedHospital.value.id}&hospitalName=${encodeURIComponent(selectedHospital.value.name)}&dept=${encodeURIComponent(selectedDept.value)}&bedNo=${encodeURIComponent(bedNo.value)}`
  })
}

const showComingSoon = (label) => {
  uni.showToast({ title: `${label} 功能开发中`, icon: 'none' })
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: #f7f7f7;
  padding-bottom: 120rpx;
}

/* 顶部医院图片 */
.hospital-hero {
  position: relative;
  height: 420rpx;
  overflow: hidden;
}

.hero-bg {
  width: 100%;
  height: 100%;
}

.hero-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(to bottom, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.45) 100%);
}

.location-bar {
  position: absolute;
  bottom: 32rpx;
  left: 28rpx;
  display: flex;
  align-items: center;
  gap: 8rpx;
}

.location-icon {
  font-size: 28rpx;
}

.location-name {
  font-size: 30rpx;
  color: #fff;
  font-weight: 500;
  text-shadow: 0 1rpx 4rpx rgba(0,0,0,0.4);
}

/* 主操作卡片 */
.main-card {
  background: #fff;
  margin: -40rpx 24rpx 0;
  border-radius: 20rpx;
  padding: 0 28rpx 28rpx;
  box-shadow: 0 4rpx 24rpx rgba(0,0,0,0.10);
  position: relative;
  z-index: 10;
}

.card-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 36rpx 0;
}

.hospital-row {
  padding: 36rpx 0 28rpx;
}

.row-title {
  font-size: 34rpx;
  font-weight: bold;
  color: #222;
  flex: 1;
}

.row-label {
  font-size: 30rpx;
  font-weight: 500;
  color: #222;
  width: 160rpx;
  flex-shrink: 0;
}

.row-right {
  display: flex;
  align-items: center;
  gap: 8rpx;
  flex: 1;
  justify-content: flex-end;
}

.row-placeholder {
  font-size: 28rpx;
  color: #bbb;
}

.row-value {
  font-size: 28rpx;
  color: #333;
}

.row-arrow {
  font-size: 32rpx;
  color: #ccc;
  margin-left: 4rpx;
}

.bed-input-wrap {
  flex: 1;
  text-align: right;
}

.bed-input-wrap input {
  width: 100%;
  text-align: right;
  font-size: 28rpx;
  color: #333;
  background: transparent;
}

.input-placeholder {
  color: #bbb;
  font-size: 28rpx;
}

.divider {
  height: 2rpx;
  background: #f5f5f5;
}

.btn-order {
  margin-top: 32rpx;
  background: #FF6B35;
  color: #fff;
  text-align: center;
  padding: 30rpx;
  border-radius: 12rpx;
  font-size: 34rpx;
  font-weight: bold;
  letter-spacing: 4rpx;
}

/* 更多服务 */
.more-services {
  margin: 32rpx 24rpx 0;
}

.services-title {
  display: block;
  font-size: 30rpx;
  font-weight: bold;
  color: #222;
  margin-bottom: 20rpx;
}

.services-grid {
  display: flex;
  gap: 20rpx;
}

.service-item {
  flex: 1;
  background: #fff;
  border-radius: 16rpx;
  padding: 28rpx 24rpx;
  display: flex;
  align-items: center;
  gap: 20rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.05);
}

.service-icon-wrap {
  width: 72rpx;
  height: 72rpx;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.service-icon-wrap.blue { background: #e8f0fe; }
.service-icon-wrap.green { background: #e8f8f0; }

.service-icon {
  font-size: 36rpx;
}

.service-text {
  display: flex;
  flex-direction: column;
  gap: 6rpx;
}

.service-name {
  font-size: 28rpx;
  font-weight: bold;
  color: #222;
}

.service-desc {
  font-size: 22rpx;
  color: #999;
}

/* 弹窗 */
.picker-mask {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.45);
  z-index: 100;
}

.picker-sheet {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: #fff;
  border-radius: 24rpx 24rpx 0 0;
  z-index: 101;
  max-height: 70vh;
  display: flex;
  flex-direction: column;
  /* 底部留出 tabBar 高度，避免列表内容被遮挡 */
  padding-bottom: calc(100rpx + env(safe-area-inset-bottom));
}

.picker-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 32rpx 32rpx 20rpx;
  border-bottom: 2rpx solid #f5f5f5;
}

.picker-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #222;
}

.picker-close {
  font-size: 36rpx;
  color: #999;
  padding: 8rpx;
}

.picker-list {
  flex: 1;
  overflow: hidden;
  max-height: 60vh;
}

.picker-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 28rpx 32rpx;
  border-bottom: 2rpx solid #f9f9f9;
}

.picker-item.active {
  background: #fff8f5;
}

.picker-item-info {
  display: flex;
  flex-direction: column;
  gap: 6rpx;
}

.picker-item-name {
  font-size: 30rpx;
  color: #222;
}

.picker-item-sub {
  font-size: 24rpx;
  color: #999;
}

.picker-check {
  font-size: 32rpx;
  color: #FF6B35;
  font-weight: bold;
}

.picker-empty {
  padding: 60rpx;
  text-align: center;
  color: #bbb;
  font-size: 28rpx;
}
</style>
