<template>
  <view class="page">
    <view class="card title">培训学习</view>
    <view v-for="c in courses" :key="c.id" class="card course">
      <view>
        <text class="name">{{ c.title }}</text>
        <text class="meta">{{ c.category }} · {{ c.duration }}</text>
      </view>
      <view class="right">
        <text class="progress">{{ c.progress }}%</text>
        <text class="status" :class="c.progress === 100 ? 'ok' : ''">{{ c.progress === 100 ? '已完成' : '学习中' }}</text>
      </view>
    </view>
  </view>
  <NurseTabbar active="mine" />
</template>

<script setup>
import { ref } from 'vue'
import NurseTabbar from './components/NurseTabbar.vue'

const courses = ref([
  { id: 'c1', title: '老年人跌倒预防与护理', category: '必修', duration: '45分钟', progress: 100 },
  { id: 'c2', title: '心肺复苏 CPR 急救技能', category: '必修', duration: '60分钟', progress: 45 },
  { id: 'c3', title: '卧床病人压疮护理规范', category: '技能提升', duration: '30分钟', progress: 0 }
])
</script>

<style scoped>
.page { min-height: 100vh; background: #f4f6fb; padding: 24rpx; padding-bottom: 150rpx; }
.card { background: #fff; border-radius: 24rpx; padding: 24rpx; margin-bottom: 18rpx; box-shadow: 0 8rpx 24rpx rgba(31, 41, 55, 0.06); }
.title { font-size: 30rpx; font-weight: 700; color: #111827; }
.course { display: flex; justify-content: space-between; align-items: center; }
.name { display: block; font-size: 26rpx; color: #111827; font-weight: 700; }
.meta { display: block; margin-top: 8rpx; font-size: 21rpx; color: #6b7280; }
.right { text-align: right; }
.progress { display: block; color: #f59e0b; font-size: 28rpx; font-weight: 700; }
.status { display: block; margin-top: 8rpx; font-size: 20rpx; color: #f59e0b; }
.status.ok { color: #16a34a; }
</style>
