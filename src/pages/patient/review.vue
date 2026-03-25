<template>
  <view class="container">
    <!-- 护工信息 -->
    <view class="nurse-card" v-if="order">
      <view class="nurse-avatar">
        <text class="nurse-avatar-text">{{ order.nurseName ? order.nurseName[0] : '护' }}</text>
      </view>
      <view class="nurse-info">
        <text class="nurse-name">{{ order.nurseName || '护工' }}</text>
        <text class="service-name">{{ order.serviceName }}</text>
      </view>
    </view>

    <!-- 已有评价展示（追评模式下显示） -->
    <view class="existing-review" v-if="isAppend && initialReview">
      <text class="existing-title">我的评价</text>
      <view class="existing-stars">
        <text v-for="i in 5" :key="i" class="star-small" :class="{ active: i <= (initialReview.rating || 5) }">★</text>
        <text class="existing-rating-text">{{ ratingLabels[(initialReview.rating || 5) - 1] }}</text>
      </view>
      <text class="existing-comment" v-if="initialReview.comment">{{ initialReview.comment }}</text>
      <view class="existing-tags" v-if="initialReview.tags && initialReview.tags.length">
        <text v-for="tag in initialReview.tags" :key="tag" class="existing-tag">{{ tag }}</text>
      </view>
    </view>

    <!-- 评分（支持半星） -->
    <view class="rating-section">
      <text class="section-title">{{ isAppend ? '追评评分' : '服务评分' }}</text>
      <view class="stars">
        <view v-for="i in 5" :key="i" class="star-wrap">
          <view class="star-half star-half-left" @click="rating = i - 0.5">
            <text class="star-char" :class="{ active: rating >= i - 0.5 }">★</text>
          </view>
          <view class="star-half star-half-right" @click="rating = i">
            <text class="star-char" :class="{ active: rating >= i }">★</text>
          </view>
        </view>
      </view>
      <text class="rating-label">{{ getRatingLabel(rating) }}</text>
    </view>

    <!-- 评价内容 -->
    <view class="comment-section">
      <text class="section-title">{{ isAppend ? '追评内容' : '评价内容' }}</text>
      <textarea
        v-model="comment"
        class="comment-input"
        :placeholder="isAppend ? '请补充您对本次服务的追加评价...' : '请分享您对本次服务的感受...'"
        maxlength="200"
      />
      <text class="word-count">{{ comment.length }}/200</text>
    </view>

    <!-- 快捷标签 -->
    <view class="tags-section">
      <text class="section-title">快捷评价</text>
      <view class="quick-tags">
        <view
          v-for="tag in quickTags"
          :key="tag"
          class="quick-tag"
          :class="{ active: selectedTags.includes(tag) }"
          @click="toggleTag(tag)"
        >{{ tag }}</view>
      </view>
    </view>

    <!-- 提交按钮 -->
    <view class="bottom-bar">
      <view class="btn-submit" @click="submitReview" :class="{ loading: submitting }">
        {{ submitting ? '提交中...' : (isAppend ? '提交追评' : '提交评价') }}
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { get, post } from '../../utils/request.js'

const order = ref(null)
const rating = ref(5)
const comment = ref('')
const selectedTags = ref([])
const submitting = ref(false)
const isAppend = ref(false)
const initialReview = ref(null)
let orderId = null

const ratingLabels = ['非常差', '较差', '一般', '满意', '非常满意']
const getRatingLabel = (r) => {
  if (r <= 1) return '非常差'
  if (r <= 1.5) return '差'
  if (r <= 2) return '较差'
  if (r <= 2.5) return '不太满意'
  if (r <= 3) return '一般'
  if (r <= 3.5) return '还行'
  if (r <= 4) return '满意'
  if (r <= 4.5) return '很满意'
  return '非常满意'
}
const quickTags = ['服务专业', '态度好', '耐心细致', '技术娴熟', '准时到达', '沟通顺畅']

onLoad((options) => {
  orderId = options.orderId
  if (options.type === 'APPEND') isAppend.value = true
  if (orderId) {
    loadOrder()
    loadExistingReviews()
  }
})

const loadOrder = async () => {
  try {
    const res = await get(`/api/care/orders/${orderId}`, {}, { showLoading: false })
    order.value = res?.data || res
  } catch (e) {}
}

const loadExistingReviews = async () => {
  try {
    const res = await get(`/api/care/reviews/order/${orderId}`, {}, { showLoading: false, showError: false })
    const reviews = Array.isArray(res) ? res : []
    const initial = reviews.find(r => r.type === 'INITIAL' || !r.type)
    if (initial) {
      initialReview.value = initial
      if (!isAppend.value) {
        const hasAppend = reviews.some(r => r.type === 'APPEND')
        if (hasAppend) {
          uni.showModal({
            title: '提示',
            content: '该订单已完成评价和追评',
            showCancel: false,
            success: () => uni.navigateBack()
          })
        } else {
          isAppend.value = true
          uni.setNavigationBarTitle({ title: '追加评价' })
        }
      } else {
        uni.setNavigationBarTitle({ title: '追加评价' })
      }
    }
  } catch (e) {}
}

const toggleTag = (tag) => {
  const idx = selectedTags.value.indexOf(tag)
  if (idx >= 0) {
    selectedTags.value.splice(idx, 1)
  } else {
    selectedTags.value.push(tag)
  }
}

const submitReview = async () => {
  if (submitting.value) return
  submitting.value = true
  try {
    const body = {
      orderId,
      rating: rating.value,
      comment: comment.value,
      tags: selectedTags.value,
      type: isAppend.value ? 'APPEND' : 'INITIAL'
    }
    if (order.value?.nurseId) body.nurseId = order.value.nurseId
    if (order.value?.nurseName) body.nurseName = order.value.nurseName
    if (order.value?.patientId) body.patientId = order.value.patientId
    if (order.value?.patientName) body.patientName = order.value.patientName

    await post('/api/care/reviews', body)
    uni.showToast({ title: isAppend.value ? '追评成功' : '评价成功', icon: 'success' })
    setTimeout(() => uni.navigateBack(), 1500)
  } catch (e) {
    const msg = e?.data?.error || '提交失败，请重试'
    uni.showToast({ title: msg, icon: 'none' })
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.container {
  min-height: 100vh;
  background: #f5f7fa;
  padding-bottom: 160rpx;
}

.nurse-card {
  background: linear-gradient(135deg, #FF6B35, #e85d2a);
  padding: 40rpx 32rpx;
  display: flex;
  align-items: center;
  gap: 24rpx;
}

.nurse-avatar {
  width: 100rpx;
  height: 100rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.25);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.nurse-avatar-text {
  font-size: 44rpx;
  color: #fff;
  font-weight: bold;
}

.nurse-info {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.nurse-name {
  font-size: 36rpx;
  font-weight: bold;
  color: #fff;
}

.service-name {
  font-size: 26rpx;
  color: rgba(255, 255, 255, 0.8);
}

/* 已有评价 */
.existing-review {
  background: #fff;
  margin: 16rpx 24rpx;
  border-radius: 16rpx;
  padding: 28rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.05);
  border-left: 6rpx solid #FF6B35;
}

.existing-title {
  display: block;
  font-size: 26rpx;
  font-weight: bold;
  color: #999;
  margin-bottom: 12rpx;
}

.existing-stars {
  display: flex;
  align-items: center;
  gap: 4rpx;
  margin-bottom: 12rpx;
}

.star-small {
  font-size: 32rpx;
  color: #e0e0e0;
}

.star-small.active {
  color: #faad14;
}

.existing-rating-text {
  font-size: 24rpx;
  color: #FF6B35;
  font-weight: 500;
  margin-left: 12rpx;
}

.existing-comment {
  display: block;
  font-size: 26rpx;
  color: #555;
  line-height: 1.6;
  margin-bottom: 12rpx;
}

.existing-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8rpx;
}

.existing-tag {
  font-size: 22rpx;
  padding: 6rpx 16rpx;
  background: #fff7ed;
  color: #ea580c;
  border-radius: 6rpx;
}

.rating-section,
.comment-section,
.tags-section {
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

.stars {
  display: flex;
  gap: 16rpx;
  margin-bottom: 16rpx;
}

.star-wrap {
  position: relative;
  width: 64rpx;
  height: 64rpx;
}

.star-half {
  position: absolute;
  top: 0;
  height: 100%;
  overflow: hidden;
}

.star-half-left {
  left: 0;
  width: 50%;
}

.star-half-right {
  right: 0;
  width: 50%;
}

.star-half-right .star-char {
  margin-left: -100%;
}

.star-char {
  font-size: 64rpx;
  color: #e0e0e0;
  display: block;
  width: 64rpx;
  line-height: 1;
}

.star-char.active {
  color: #faad14;
}

.rating-label {
  font-size: 28rpx;
  color: #FF6B35;
  font-weight: bold;
}

.comment-input {
  width: 100%;
  min-height: 180rpx;
  background: #f8f9ff;
  border-radius: 12rpx;
  padding: 20rpx;
  font-size: 28rpx;
  color: #333;
  box-sizing: border-box;
  border: 2rpx solid #e8eaf6;
}

.word-count {
  display: block;
  text-align: right;
  font-size: 22rpx;
  color: #bbb;
  margin-top: 8rpx;
}

.quick-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.quick-tag {
  padding: 12rpx 24rpx;
  background: #f5f5f5;
  border-radius: 40rpx;
  font-size: 26rpx;
  color: #666;
  border: 2rpx solid transparent;
}

.quick-tag.active {
  background: #f0f2ff;
  color: #FF6B35;
  border-color: #FF6B35;
}

.bottom-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 20rpx 32rpx;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  background: #fff;
  box-shadow: 0 -2rpx 12rpx rgba(0, 0, 0, 0.08);
}

.btn-submit {
  background: linear-gradient(135deg, #FF6B35, #e85d2a);
  color: #fff;
  text-align: center;
  padding: 26rpx;
  border-radius: 14rpx;
  font-size: 30rpx;
  font-weight: bold;
}

.btn-submit.loading {
  opacity: 0.7;
}
</style>
