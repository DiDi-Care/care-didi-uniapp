<template>
  <view class="page">
    <view class="card">
      <view class="title">异常上报</view>
      <picker :range="types" @change="onTypeChange">
        <view class="input">异常类型：{{ form.type || '请选择' }}</view>
      </picker>
      <input class="input" v-model="form.patientName" placeholder="涉及患者姓名" />
      <textarea class="textarea" v-model="form.desc" placeholder="请描述异常详情..." />
      <button class="btn" @click="submit">立即上报</button>
    </view>

    <view class="card">
      <view class="title">历史记录（演示）</view>
      <view v-for="h in history" :key="h.id" class="line-item">
        <text class="n">{{ h.type }} · {{ h.patient }}</text>
        <text class="d">{{ h.date }}</text>
      </view>
    </view>
  </view>
  <NurseTabbar active="mine" />
</template>

<script setup>
import { reactive, ref } from 'vue'
import NurseTabbar from './components/NurseTabbar.vue'

const types = ['跌倒/坠床', '压疮', '走失', '误吸', '突发疾病', '其他']
const form = reactive({ type: '', patientName: '', desc: '' })

const history = ref([
  { id: 'e1', type: '跌倒', patient: '王五', date: '03-15 14:20' },
  { id: 'e2', type: '皮肤异常', patient: '李四', date: '03-10 09:00' }
])

function onTypeChange(e) {
  form.type = types[e.detail.value]
}

function submit() {
  if (!form.type || !form.patientName || !form.desc) {
    uni.showToast({ title: '请完整填写信息', icon: 'none' })
    return
  }
  uni.showToast({ title: '上报成功', icon: 'success' })
  history.value.unshift({
    id: `e${Date.now()}`,
    type: form.type,
    patient: form.patientName,
    date: '刚刚'
  })
  form.type = ''
  form.patientName = ''
  form.desc = ''
}
</script>

<style scoped>
.page { min-height: 100vh; background: #f4f6fb; padding: 24rpx; padding-bottom: 150rpx; }
.card { background: #fff; border-radius: 24rpx; padding: 24rpx; margin-bottom: 18rpx; box-shadow: 0 8rpx 24rpx rgba(31, 41, 55, 0.06); }
.title { font-size: 30rpx; font-weight: 700; color: #111827; margin-bottom: 14rpx; }
.input { height: 82rpx; line-height: 82rpx; background: #f9fafb; border-radius: 16rpx; padding: 0 18rpx; font-size: 24rpx; margin-bottom: 12rpx; }
.textarea { width: 100%; height: 180rpx; background: #f9fafb; border-radius: 16rpx; padding: 14rpx; box-sizing: border-box; font-size: 24rpx; }
.btn { margin-top: 14rpx; background: linear-gradient(135deg, #ef4444, #f97316); color: #fff; border-radius: 16rpx; height: 78rpx; line-height: 78rpx; font-size: 26rpx; }
.line-item { padding: 12rpx 0; border-bottom: 1rpx solid #f3f4f6; }
.line-item:last-child { border-bottom: none; }
.n { display: block; font-size: 24rpx; color: #111827; }
.d { display: block; margin-top: 6rpx; font-size: 20rpx; color: #9ca3af; }
</style>
