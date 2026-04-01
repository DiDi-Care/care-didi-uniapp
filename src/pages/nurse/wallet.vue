<template>
  <view class="page">
    <view class="wallet card">
      <text class="label">可提现余额</text>
      <text class="value">¥{{ balance.toFixed(2) }}</text>
      <text class="sub">今日收益 ¥{{ todayIncome }} ｜ 本月累计 ¥{{ monthIncome }}</text>
    </view>

    <view class="card">
      <input class="input" v-model="amount" type="digit" placeholder="请输入提现金额" />
      <button class="btn" @click="withdraw">立即提现</button>
    </view>

    <view class="card">
      <text class="t">近期明细</text>
      <view v-if="loading" class="skeleton">
        <view class="sk-line w80"></view>
        <view class="sk-line w95"></view>
        <view class="sk-line w60"></view>
      </view>
      <view v-else-if="txs.length === 0" class="empty">
        <text class="empty-tip">暂无数据</text>
        <text class="empty-sub">完成服务后会自动入账</text>
      </view>
      <view v-else v-for="t in txs" :key="t.id" class="tx card-press">
        <view>
          <text class="tx-title">{{ t.title || t.type }}</text>
          <text class="tx-date">{{ formatDate(t.createdAt) }}</text>
        </view>
        <text class="tx-amount" :class="t.type === 'withdraw' ? 'minus' : 'plus'">
          {{ t.type === 'withdraw' ? '-' : '+' }}¥{{ Number(t.amount || 0).toFixed(2) }}
        </text>
      </view>
    </view>
  </view>
  <NurseTabbar active="mine" />
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { get, post } from '../../utils/request'
import NurseTabbar from './components/NurseTabbar.vue'

const phone = ref('默认账户')
const amount = ref('')
const txs = ref([])
const loading = ref(true)

const balance = ref(0)
const todayIncome = ref('0.00')
const monthIncome = ref('0.00')

onMounted(async () => {
  const raw = uni.getStorageSync('userInfo')
  if (raw) {
    try {
      const u = JSON.parse(raw)
      phone.value = u.phone || '默认账户'
    } catch (e) {}
  }
  await loadTx()
})

async function loadTx() {
  loading.value = true
  const res = await get('/api/care/nurse/transactions', {}, { showLoading: false })
  txs.value = Array.isArray(res) ? res : []

  const income = txs.value.filter(i => i.type === 'income' || i.type === 'recharge').reduce((s, i) => s + Number(i.amount || 0), 0)
  const out = txs.value.filter(i => i.type === 'withdraw').reduce((s, i) => s + Number(i.amount || 0), 0)
  balance.value = Math.max(0, income - out)

  const now = new Date()
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  let day = 0
  let month = 0
  txs.value.forEach((i) => {
    if (!(i.type === 'income' || i.type === 'recharge')) return
    const d = new Date(i.createdAt)
    if (Number.isNaN(d.getTime())) return
    if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate()) {
      day += Number(i.amount || 0)
    }
    const curYm = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    if (curYm === ym) month += Number(i.amount || 0)
  })
  todayIncome.value = day.toFixed(2)
  monthIncome.value = month.toFixed(2)
  loading.value = false
}

async function withdraw() {
  const val = Number(amount.value)
  if (!val || val <= 0) {
    uni.showToast({ title: '请输入有效金额', icon: 'none' })
    return
  }
  await post('/api/care/withdraw', {
    amount: val,
    method: 'wechat',
    account: phone.value
  })
  uni.showToast({ title: '提现申请已提交', icon: 'success' })
  amount.value = ''
  loadTx()
}

function formatDate(v) {
  if (!v) return '-'
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return String(v)
  return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
</script>

<style scoped>
.page { min-height: 100vh; background: #f4f6fb; padding: 24rpx; padding-bottom: 150rpx; }
.card { background: #fff; border-radius: 24rpx; padding: 24rpx; margin-bottom: 18rpx; box-shadow: 0 8rpx 24rpx rgba(31, 41, 55, 0.06); }
.wallet { background: linear-gradient(135deg, #f59e0b, #ea580c); color: #fff; border-radius: 28rpx; box-shadow: 0 10rpx 28rpx rgba(234, 88, 12, 0.24); }
.label { display: block; font-size: 22rpx; opacity: 0.9; }
.value { display: block; margin-top: 10rpx; font-size: 46rpx; font-weight: 700; }
.sub { display: block; margin-top: 12rpx; font-size: 22rpx; }
.input { height: 82rpx; background: #f9fafb; border-radius: 16rpx; padding: 0 18rpx; font-size: 26rpx; }
.btn { margin-top: 14rpx; background: linear-gradient(135deg, #f59e0b, #ea580c); color: #fff; border-radius: 16rpx; height: 78rpx; line-height: 78rpx; font-size: 26rpx; transition: transform 0.16s ease, filter 0.16s ease; }
.btn:active { transform: scale(0.97); filter: brightness(0.96); }
.t { display: block; margin-bottom: 10rpx; font-size: 28rpx; font-weight: 700; color: #111827; }
.tx { display: flex; justify-content: space-between; align-items: center; padding: 16rpx 0; border-bottom: 1rpx solid #f3f4f6; }
.tx:last-child { border-bottom: none; }
.tx-title { display: block; font-size: 24rpx; color: #111827; }
.tx-date { display: block; margin-top: 6rpx; font-size: 20rpx; color: #9ca3af; }
.tx-amount { font-size: 24rpx; font-weight: 700; }
.plus { color: #16a34a; }
.minus { color: #ef4444; }
.card-press { transition: transform 0.16s ease, background-color 0.16s ease; }
.card-press:active { transform: scale(0.985); background: #fafafa; }
.skeleton { animation: pulse 1.3s ease-in-out infinite; padding: 16rpx 0; }
.sk-line { height: 20rpx; border-radius: 999rpx; background: linear-gradient(90deg, #f3f4f6, #e5e7eb, #f3f4f6); margin-bottom: 14rpx; }
.sk-line:last-child { margin-bottom: 0; }
.w80 { width: 80%; }
.w95 { width: 95%; }
.w60 { width: 60%; }
.empty { text-align: center; color: #9ca3af; font-size: 24rpx; padding: 26rpx 0; }
.empty-tip { display: block; color: #6b7280; font-size: 26rpx; font-weight: 600; }
.empty-sub { display: block; margin-top: 10rpx; font-size: 22rpx; color: #9ca3af; }
@keyframes pulse {
  0% { opacity: 0.8; }
  50% { opacity: 0.45; }
  100% { opacity: 0.8; }
}
</style>
