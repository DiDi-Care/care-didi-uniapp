<template>
  <view class="page">
    <!-- 订单信息摘要 -->
    <view class="order-summary">
      <text class="summary-icon">🏥</text>
      <text class="summary-text">{{ hospitalName }}</text>
      <text class="summary-divider">·</text>
      <text class="summary-icon">🏢</text>
      <text class="summary-text">{{ dept }}</text>
      <text class="summary-divider">·</text>
      <text class="summary-text">床位 {{ bedNo }}</text>
    </view>

    <!-- 标题 -->
    <view class="section-header">
      <text class="section-title">选择服务套餐</text>
      <text class="section-sub">请根据患者需求选择合适的护理套餐</text>
    </view>

    <!-- 加载中 -->
    <view class="loading-wrap" v-if="loading">
      <text class="loading-text">加载中...</text>
    </view>

    <!-- 套餐列表 -->
    <view class="package-list" v-else>
      <view
        v-for="pkg in packages"
        :key="pkg.id"
        class="package-card"
        :class="{ selected: selectedPkg?.id === pkg.id }"
        @click="selectPackage(pkg)"
      >
        <!-- 选中标记 -->
        <view class="check-badge" v-if="selectedPkg?.id === pkg.id">
          <text class="check-icon">✓</text>
        </view>

        <!-- 套餐头部 -->
        <view class="pkg-header">
          <view class="pkg-name-wrap">
            <text class="pkg-name">{{ pkg.name }}</text>
            <text class="pkg-tag" v-if="pkg.sortOrder === 1">推荐</text>
            <text class="pkg-tag pkg-tag-team" v-if="pkg.careMode === 'TEAM'">免陪照护</text>
          </view>
          <view class="pkg-price-wrap">
            <text class="price-symbol">¥</text>
            <text class="price-value">{{ pkg.price }}</text>
            <text class="price-unit">/{{ pkg.unit || '天' }}</text>
          </view>
        </view>

        <!-- 套餐描述 -->
        <text class="pkg-desc">{{ pkg.description }}</text>

        <!-- 服务特性标签 -->
        <view class="pkg-features" v-if="pkg.features && pkg.features.length">
          <text
            v-for="(f, i) in pkg.features"
            :key="i"
            class="feature-tag"
          >{{ f }}</text>
        </view>

        <!-- 服务时长 -->
        <view class="pkg-meta" v-if="pkg.durationHours">
          <text class="meta-icon">⏱</text>
          <text class="meta-text">每日服务 {{ pkg.durationHours }} 小时</text>
        </view>
      </view>

      <!-- 空状态 -->
      <view class="empty-wrap" v-if="packages.length === 0">
        <text class="empty-icon">📋</text>
        <text class="empty-text">暂无可用套餐</text>
      </view>
    </view>

    <!-- 底部确认栏 -->
    <view class="bottom-bar" v-if="selectedPkg">
      <view class="selected-info">
        <text class="selected-name">{{ selectedPkg.name }}</text>
        <view class="selected-price-row">
          <text class="selected-price">¥{{ selectedPkg.price }}</text>
          <text class="selected-unit">/{{ selectedPkg.unit || '天' }}</text>
        </view>
      </view>
      <view class="btn-confirm" @click="goToPayment">立即预约</view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { get } from '../../utils/request.js'

// 路由参数
const hospitalId = ref('')
const hospitalName = ref('')
const dept = ref('')
const bedNo = ref('')

const packages = ref([])
const loading = ref(false)
const selectedPkg = ref(null)

onLoad((options) => {
  const pages = getCurrentPages()
  if (pages.length <= 1) { uni.reLaunch({ url: '/pages/patient/index' }); return }
  hospitalId.value = options.hospitalId || ''
  hospitalName.value = decodeURIComponent(options.hospitalName || '')
  dept.value = decodeURIComponent(options.dept || '')
  bedNo.value = decodeURIComponent(options.bedNo || '')
  loadPackages()
})

const loadPackages = async () => {
  loading.value = true
  try {
    const res = await get('/api/care/packages', {}, { showLoading: false })
    const list = Array.isArray(res) ? res : (res?.data || [])
    // 解析 features 字段（可能是 JSON 字符串）
    packages.value = list.map(p => ({
      ...p,
      features: parseFeatures(p.features)
    }))
  } catch (e) {
    packages.value = []
    uni.showToast({ title: '加载套餐失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

const parseFeatures = (features) => {
  if (!features) return []
  if (Array.isArray(features)) return features
  try { return JSON.parse(features) } catch { return [] }
}

const selectPackage = (pkg) => {
  selectedPkg.value = pkg
}

const goToPayment = () => {
  if (!selectedPkg.value) return
  const pkg = selectedPkg.value
  uni.navigateTo({
    url: `/pages/patient/order-confirm?hospitalId=${hospitalId.value}&hospitalName=${encodeURIComponent(hospitalName.value)}&dept=${encodeURIComponent(dept.value)}&bedNo=${encodeURIComponent(bedNo.value)}&packageId=${pkg.id}&packageName=${encodeURIComponent(pkg.name)}&price=${pkg.price}&unit=${encodeURIComponent(pkg.unit || '天')}&pkgDesc=${encodeURIComponent(pkg.description || '')}&features=${encodeURIComponent(JSON.stringify(pkg.features || []))}&careMode=${pkg.careMode || ''}`
  })
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: #f7f7f7;
  padding-bottom: 160rpx;
}

/* 订单摘要 */
.order-summary {
  background: #fff;
  padding: 20rpx 32rpx;
  display: flex;
  flex-direction: row;
  align-items: center;
  flex-wrap: wrap;
  gap: 8rpx;
  border-bottom: 2rpx solid #f5f5f5;
}

.summary-divider {
  font-size: 24rpx;
  color: #ccc;
}

.summary-text {
  font-size: 28rpx;
  color: #333;
  font-weight: 500;
}

/* 标题区 */
.section-header {
  padding: 32rpx 32rpx 16rpx;
}

.section-title {
  display: block;
  font-size: 36rpx;
  font-weight: bold;
  color: #222;
  margin-bottom: 8rpx;
}

.section-sub {
  font-size: 26rpx;
  color: #999;
}

/* 加载 */
.loading-wrap {
  padding: 80rpx;
  text-align: center;
}

.loading-text {
  font-size: 28rpx;
  color: #bbb;
}

/* 套餐列表 */
.package-list {
  padding: 0 24rpx;
}

.package-card {
  background: #fff;
  border-radius: 20rpx;
  padding: 32rpx;
  margin-bottom: 20rpx;
  border: 3rpx solid transparent;
  position: relative;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.06);
  transition: border-color 0.2s;
}

.package-card.selected {
  border-color: #FF6B35;
  background: #fff8f5;
}

/* 选中角标 */
.check-badge {
  position: absolute;
  top: 0;
  right: 0;
  width: 56rpx;
  height: 56rpx;
  background: #FF6B35;
  border-radius: 0 20rpx 0 20rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

.check-icon {
  font-size: 28rpx;
  color: #fff;
  font-weight: bold;
}

/* 套餐头部 */
.pkg-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16rpx;
}

.pkg-name-wrap {
  display: flex;
  align-items: center;
  gap: 12rpx;
  flex: 1;
}

.pkg-name {
  font-size: 34rpx;
  font-weight: bold;
  color: #222;
}

.pkg-tag {
  background: #FF6B35;
  color: #fff;
  font-size: 20rpx;
  padding: 4rpx 12rpx;
  border-radius: 20rpx;
}
.pkg-tag-team {
  background: #7c3aed;
}

.pkg-price-wrap {
  display: flex;
  align-items: baseline;
  gap: 2rpx;
}

.price-symbol {
  font-size: 26rpx;
  color: #FF6B35;
  font-weight: bold;
}

.price-value {
  font-size: 48rpx;
  color: #FF6B35;
  font-weight: bold;
  line-height: 1;
}

.price-unit {
  font-size: 24rpx;
  color: #999;
}

/* 描述 */
.pkg-desc {
  display: block;
  font-size: 28rpx;
  color: #666;
  line-height: 1.6;
  margin-bottom: 20rpx;
}

/* 特性标签 */
.pkg-features {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-bottom: 16rpx;
}

.feature-tag {
  background: #fff0eb;
  color: #FF6B35;
  font-size: 24rpx;
  padding: 6rpx 16rpx;
  border-radius: 8rpx;
}

/* 元信息 */
.pkg-meta {
  display: flex;
  align-items: center;
  gap: 8rpx;
}

.meta-icon {
  font-size: 24rpx;
}

.meta-text {
  font-size: 24rpx;
  color: #999;
}

/* 空状态 */
.empty-wrap {
  padding: 120rpx 0;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20rpx;
}

.empty-icon {
  font-size: 80rpx;
}

.empty-text {
  font-size: 28rpx;
  color: #bbb;
}

/* 底部确认栏 */
.bottom-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: #fff;
  padding: 24rpx 32rpx;
  padding-bottom: calc(24rpx + env(safe-area-inset-bottom));
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: 0 -4rpx 20rpx rgba(0,0,0,0.08);
}

.selected-info {
  flex: 1;
}

.selected-name {
  display: block;
  font-size: 28rpx;
  color: #333;
  font-weight: 500;
  margin-bottom: 4rpx;
}

.selected-price-row {
  display: flex;
  align-items: baseline;
  gap: 4rpx;
}

.selected-price {
  font-size: 40rpx;
  color: #FF6B35;
  font-weight: bold;
}

.selected-unit {
  font-size: 24rpx;
  color: #999;
}

.btn-confirm {
  background: #FF6B35;
  color: #fff;
  font-size: 32rpx;
  font-weight: bold;
  padding: 24rpx 56rpx;
  border-radius: 12rpx;
  letter-spacing: 2rpx;
}
</style>
