<template>
  <view class="tabbar-safe">
    <view class="tabbar">
      <view class="tab-item" :class="{ active: active === item.key }" v-for="item in items" :key="item.key" @click="go(item)">
        <image class="tab-icon" :src="active === item.key ? item.activeIcon : item.icon" mode="aspectFit" />
        <text class="tab-text" :class="{ active: active === item.key }">{{ item.label }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
const props = defineProps({
  active: {
    type: String,
    default: 'home'
  }
})

const items = [
  { key: 'home', label: '首页', url: '/pages/nurse/index', icon: '/static/nurse/home-gray.svg', activeIcon: '/static/nurse/home-active.svg' },
  { key: 'orders', label: '订单', url: '/pages/nurse/orders', icon: '/static/nurse/orders-gray.svg', activeIcon: '/static/nurse/orders-active.svg' },
  { key: 'grab', label: '抢单', url: '/pages/nurse/pool', icon: '/static/nurse/grab-gray.svg', activeIcon: '/static/nurse/grab-active.svg' },
  { key: 'schedule', label: '日程', url: '/pages/nurse/schedule', icon: '/static/nurse/schedule-gray.svg', activeIcon: '/static/nurse/schedule-active.svg' },
  { key: 'mine', label: '我的', url: '/pages/nurse/mine', icon: '/static/nurse/mine-gray.svg', activeIcon: '/static/nurse/mine-active.svg' }
]

const go = (item) => {
  if (item.key === props.active) return
  uni.redirectTo({ url: item.url })
}
</script>

<style scoped>
.tabbar-safe {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 30;
  background: #fff;
  padding-bottom: env(safe-area-inset-bottom);
  box-shadow: 0 -6rpx 24rpx rgba(17, 24, 39, 0.08);
}

.tabbar {
  height: 112rpx;
  border-top: 1rpx solid #eceff3;
  display: flex;
}

.tab-item {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  transition: transform 0.18s ease;
}

.tab-item:active {
  transform: scale(0.96);
}

.tab-item::after {
  content: '';
  position: absolute;
  top: 8rpx;
  width: 44rpx;
  height: 6rpx;
  border-radius: 999rpx;
  background: transparent;
  transition: background-color 0.2s ease;
}

.tab-item.active::after {
  background: #f59e0b;
}

.tab-icon {
  width: 42rpx;
  height: 42rpx;
  transition: transform 0.2s ease;
}

.tab-item.active .tab-icon {
  transform: translateY(-2rpx);
}

.tab-text {
  margin-top: 6rpx;
  font-size: 20rpx;
  color: #9ca3af;
  transition: color 0.2s ease;
}

.tab-text.active {
  color: #f59e0b;
  font-weight: 600;
}
</style>
