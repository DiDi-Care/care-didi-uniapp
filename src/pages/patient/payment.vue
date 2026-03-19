<template>
  <view class="container" v-if="order">
    <!-- 订单摘要 -->
    <view class="order-summary">
      <text class="summary-title">{{ order.serviceName }}</text>
      <text class="summary-hospital">{{ order.hospitalName }}</text>
    </view>

    <!-- 费用 -->
    <view class="price-card">
      <text class="price-label">应付金额</text>
      <text class="price-amount">¥{{ order.totalPrice }}</text>
    </view>

    <!-- 支付方式 -->
    <view class="pay-methods">
      <text class="section-title">选择支付方式</text>
      <view
        v-for="method in payMethods"
        :key="method.key"
        class="pay-method"
        :class="{ active: selectedMethod === method.key }"
        @click="selectedMethod = method.key"
      >
        <text class="method-icon">{{ method.icon }}</text>
        <text class="method-name">{{ method.name }}</text>
        <view class="method-check" v-if="selectedMethod === method.key">✓</view>
      </view>
    </view>

    <!-- 支付按钮 -->
    <view class="bottom-bar">
      <view class="btn-pay" @click="confirmPay" :class="{ loading: paying }">
        {{ paying ? '支付中...' : `确认支付 ¥${order.totalPrice}` }}
      </view>
    </view>
  </view>

  <view v-else class="loading-page">
    <text class="loading-text">{{ loadError || '加载中...' }}</text>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { get, post } from '../../utils/request.js'

const order = ref(null)
const loadError = ref('')
const selectedMethod = ref('wechat')
const paying = ref(false)
let orderId = null

const payMethods = [
  { key: 'wechat', icon: '💚', name: '微信支付' },
  { key: 'alipay', icon: '💙', name: '支付宝' }
]

onLoad((options) => {
  orderId = options.orderId
  if (orderId) loadOrder()
  else loadError.value = '参数错误'
})

const loadOrder = async () => {
  try {
    const res = await get(`/api/care/orders/${orderId}`, {}, { showLoading: true })
    order.value = res?.data || res
  } catch (e) {
    loadError.value = '加载失败，请返回重试'
  }
}

const confirmPay = async () => {
  if (paying.value) return
  paying.value = true
  try {
    await post(`/api/care/orders/${orderId}/pay`, { payMethod: selectedMethod.value })
    uni.showToast({ title: '支付成功', icon: 'success' })
    setTimeout(() => {
      uni.navigateBack()
    }, 1500)
  } catch (e) {
    uni.showToast({ title: '支付失败，请重试', icon: 'none' })
  } finally {
    paying.value = false
  }
}
</script>

<style scoped>
.container {
  min-height: 100vh;
  background: #f5f7fa;
  padding-bottom: 160rpx;
}

.order-summary {
  background: linear-gradient(135deg, #FF6B35, #e85d2a);
  padding: 48rpx 32rpx;
}

.summary-title {
  display: block;
  font-size: 40rpx;
  font-weight: bold;
  color: #fff;
  margin-bottom: 12rpx;
}

.summary-hospital {
  display: block;
  font-size: 28rpx;
  color: rgba(255, 255, 255, 0.8);
}

.price-card {
  background: #fff;
  margin: 16rpx 24rpx;
  border-radius: 16rpx;
  padding: 40rpx 28rpx;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.05);
}

.price-label {
  font-size: 30rpx;
  color: #333;
}

.price-amount {
  font-size: 56rpx;
  font-weight: bold;
  color: #f5222d;
}

.pay-methods {
  background: #fff;
  margin: 0 24rpx;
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

.pay-method {
  display: flex;
  align-items: center;
  padding: 24rpx 0;
  border-bottom: 2rpx solid #f5f5f5;
}

.pay-method:last-child { border-bottom: none; }

.pay-method.active {
  background: #f8f9ff;
  margin: 0 -28rpx;
  padding: 24rpx 28rpx;
  border-radius: 8rpx;
}

.method-icon {
  font-size: 44rpx;
  margin-right: 20rpx;
}

.method-name {
  flex: 1;
  font-size: 30rpx;
  color: #333;
}

.method-check {
  font-size: 32rpx;
  color: #FF6B35;
  font-weight: bold;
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

.btn-pay {
  background: linear-gradient(135deg, #FF6B35, #e85d2a);
  color: #fff;
  text-align: center;
  padding: 28rpx;
  border-radius: 50rpx;
  font-size: 32rpx;
  font-weight: bold;
}

.btn-pay.loading {
  opacity: 0.7;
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
