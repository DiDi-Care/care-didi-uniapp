<template>
  <view class="page" v-if="!loadError">
    <!-- 顶部金额展示 -->
    <view class="amount-hero">
      <text class="amount-label">应付金额</text>
      <view class="amount-row">
        <text class="amount-symbol">¥</text>
        <text class="amount-value">{{ displayPrice }}</text>
      </view>
      <text class="amount-service">{{ displayService }}</text>
    </view>

    <!-- 订单信息 -->
    <view class="section-card" v-if="order">
      <view class="section-title">订单信息</view>
      <view class="info-row">
        <text class="info-key">订单编号</text>
        <text class="info-val order-no">{{ order.orderNo }}</text>
      </view>
      <view class="info-row">
        <text class="info-key">就诊医院</text>
        <text class="info-val">{{ order.hospitalName }}</text>
      </view>
      <view class="info-row">
        <text class="info-key">病区/科室</text>
        <text class="info-val">{{ order.departmentName }}</text>
      </view>
      <view class="info-row">
        <text class="info-key">床位号</text>
        <text class="info-val">{{ order.bedNumber }}</text>
      </view>
      <view class="info-row">
        <text class="info-key">患者姓名</text>
        <text class="info-val">{{ order.patientName }}</text>
      </view>
      <view class="info-row" v-if="order.startDate">
        <text class="info-key">开始时间</text>
        <text class="info-val">{{ order.startDate }}</text>
      </view>
      <view class="info-row" v-if="order.endDate">
        <text class="info-key">结束时间</text>
        <text class="info-val">{{ order.endDate }}</text>
      </view>
      <view class="info-row" v-if="order.days">
        <text class="info-key">服务天数</text>
        <text class="info-val">{{ order.days }} 天</text>
      </view>
    </view>

    <!-- 支付方式 -->
    <view class="section-card">
      <view class="section-title">支付方式</view>
      <view
        v-for="method in payMethods"
        :key="method.key"
        class="pay-method"
        :class="{ active: selectedMethod === method.key }"
        @click="selectedMethod = method.key"
      >
        <!-- 微信图标 -->
        <view v-if="method.key === 'wechat'" class="method-icon-wrap wechat-icon">
          <!-- <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"></path>
          </svg> -->
		  <image style="width: 50rpx; height: 50rpx;" src="/src/static/images/wechat.png"></image>
        </view>
        <!-- 支付宝图标 -->
        <view v-if="method.key === 'alipay'" class="method-icon-wrap alipay-icon">
          <text class="alipay-text">支</text>
        </view>
        <text class="method-name">{{ method.name }}</text>
        <view class="method-radio" :class="{ checked: selectedMethod === method.key }">
          <view class="radio-dot" v-if="selectedMethod === method.key"></view>
        </view>
      </view>
    </view>

    <!-- 支付说明 -->
    <view class="notice-card">
      <text class="notice-text">支付成功后，订单将进入待派单状态，项目经理将为您安排专业护理员</text>
    </view>

    <!-- 底部支付按钮 -->
    <view class="bottom-bar">
      <view class="btn-pay" @click="confirmPay" :class="{ loading: paying }">
        {{ paying ? '支付中...' : `立即支付 ¥${displayPrice}` }}
      </view>
    </view>
  </view>

  <view v-else class="error-page">
    <text class="error-icon">⚠️</text>
    <text class="error-text">{{ loadError }}</text>
    <view class="btn-back" @click="uni.navigateBack()">返回</view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { get, patch, post } from '../../utils/request.js'

const order = ref(null)
const loadError = ref('')
const selectedMethod = ref('wechat')
const paying = ref(false)
let orderId = null

// 从路由参数或订单对象取展示数据
const displayPrice = ref('')
const displayService = ref('')

const payMethods = [
  { key: 'wechat', icon: '💚', name: '微信支付' },
  // { key: 'alipay', icon: '💙', name: '支付宝' }
]

onLoad(async (options) => {
  const pages = getCurrentPages()
  if (pages.length <= 1) { uni.reLaunch({ url: '/pages/patient/index' }); return }
  orderId = options.orderId
  // 先用路由参数快速展示，再加载完整订单
  displayPrice.value = options.totalPrice || ''
  displayService.value = decodeURIComponent(options.serviceName || '')
  if (orderId) {
    await loadOrder()
  } else {
    loadError.value = '参数错误，请返回重试'
  }
})

const loadOrder = async () => {
  try {
    const res = await get(`/api/care/orders/${orderId}`, {}, { showLoading: false })
    const o = res?.id ? res : (res?.data || null)
    if (!o) {
      loadError.value = '订单数据异常，请返回重试'
      return
    }
    // 格式化时间字段：去掉秒，把 T 替换为空格
    const fmtDate = (v) => {
      if (!v) return v
      return String(v).replace('T', ' ').substring(0, 16)
    }
    o.startDate = fmtDate(o.startDate)
    o.endDate = fmtDate(o.endDate)
    order.value = o
    // 用订单数据覆盖展示值
    if (o.totalPrice) displayPrice.value = String(o.totalPrice)
    if (o.serviceName) displayService.value = o.serviceName
  } catch (e) {
    loadError.value = '加载订单失败，请返回重试'
  }
}

const confirmPay = async () => {
  if (paying.value) return
  paying.value = true
  try {
    const result = await post(`/api/care/pay/order/${orderId}`, {
      paymentMethod: selectedMethod.value
    })
							
	uni.getProvider({
		service: 'payment',
		success: function (res) {
			uni.requestPayment({
				"provider": "wxpay",  //固定值为"wxpay"
				"timeStamp": result.timeStamp,
				"nonceStr": result.nonceStr,
				"package": result.packageValue,
				"signType": 'MD5',
				"paySign": result.paySign,
				success: function (res) {
					uni.showToast({ title: '支付成功', icon: 'success' })
					setTimeout(() => {
						// 跳转到订单详情页
						uni.redirectTo({ url: `/pages/patient/order-detail?id=${orderId}` })
					}, 1500)
				},
				fail: function (err) {
					console.log(err);
					uni.showToast({ title: '支付未完成', icon: 'none' })
				}
			});
		}
	});

  } catch (e) {
    uni.showToast({ title: '支付失败，请重试', icon: 'none' })
  } finally {
    paying.value = false
  }
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: #f5f7fa;
  padding-bottom: 160rpx;
}

/* 顶部金额 */
.amount-hero {
  background: #fff;
  padding: 60rpx 32rpx 48rpx;
  text-align: center;
}

.amount-label {
  display: block;
  font-size: 28rpx;
  color: #888;
  margin-bottom: 16rpx;
}

.amount-row {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 4rpx;
  margin-bottom: 16rpx;
}

.amount-symbol {
  font-size: 36rpx;
  color: #222;
  font-weight: bold;
  padding-bottom: 8rpx;
}

.amount-value {
  font-size: 88rpx;
  color: #222;
  font-weight: bold;
  line-height: 1;
}

.amount-service {
  font-size: 26rpx;
  color: #999;
}

/* 卡片 */
.section-card {
  background: #fff;
  margin: 20rpx 24rpx 0;
  border-radius: 20rpx;
  padding: 28rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.05);
}

.section-title {
  font-size: 30rpx;
  font-weight: bold;
  color: #222;
  margin-bottom: 20rpx;
  padding-bottom: 16rpx;
  border-bottom: 2rpx solid #f5f5f5;
}

/* 信息行 */
.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16rpx 0;
  border-bottom: 2rpx solid #f9f9f9;
}

.info-row:last-child { border-bottom: none; }

.info-key {
  font-size: 28rpx;
  color: #666;
  width: 160rpx;
  flex-shrink: 0;
}

.info-val {
  font-size: 28rpx;
  color: #222;
  text-align: right;
  flex: 1;
}

.order-no {
  font-size: 24rpx;
  color: #999;
}

/* 支付方式 */
.pay-method {
  display: flex;
  align-items: center;
  padding: 24rpx 0;
  border-bottom: 2rpx solid #f9f9f9;
}

.pay-method:last-child { border-bottom: none; }

.method-icon-wrap {
  width: 72rpx;
  height: 72rpx;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 20rpx;
  flex-shrink: 0;
}

.wechat-icon {
  background: #07C160;
}

.alipay-icon {
  background: #fff;
  border: 2rpx solid #1677FF;
}

.alipay-text {
  font-size: 28rpx;
  font-weight: bold;
  color: #1677FF;
  line-height: 1;
}

.method-name {
  flex: 1;
  font-size: 30rpx;
  color: #333;
}

.method-radio {
  width: 40rpx;
  height: 40rpx;
  border-radius: 50%;
  border: 3rpx solid #ddd;
  display: flex;
  align-items: center;
  justify-content: center;
}

.method-radio.checked {
  border-color: #FF6B35;
}

.radio-dot {
  width: 22rpx;
  height: 22rpx;
  border-radius: 50%;
  background: #FF6B35;
}

/* 说明 */
.notice-card {
  margin: 20rpx 24rpx 0;
  background: #fffbf8;
  border-radius: 16rpx;
  padding: 20rpx 24rpx;
  border: 2rpx solid #ffe8d8;
}

.notice-text {
  font-size: 24rpx;
  color: #999;
  line-height: 1.7;
}

/* 底部 */
.bottom-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: #fff;
  padding: 20rpx 32rpx;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  box-shadow: 0 -4rpx 20rpx rgba(0,0,0,0.08);
}

.btn-pay {
  background: linear-gradient(135deg, #FF6B35, #e85d2a);
  color: #fff;
  text-align: center;
  padding: 30rpx;
  border-radius: 12rpx;
  font-size: 34rpx;
  font-weight: bold;
  letter-spacing: 2rpx;
}

.btn-pay.loading {
  opacity: 0.7;
}

/* 错误页 */
.error-page {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  gap: 24rpx;
}

.error-icon { font-size: 80rpx; }

.error-text {
  font-size: 28rpx;
  color: #666;
}

.btn-back {
  margin-top: 16rpx;
  padding: 20rpx 60rpx;
  background: #FF6B35;
  color: #fff;
  border-radius: 50rpx;
  font-size: 28rpx;
}
</style>
