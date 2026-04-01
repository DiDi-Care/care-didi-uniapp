<template>
  <view class="page">
    <!-- 月份选择 -->
    <view class="card month-nav">
      <view class="month-btn" @click="changeMonth(-1)"><text class="month-btn-text">‹</text></view>
      <text class="month-label">{{ currentMonth }}</text>
      <view class="month-btn" @click="changeMonth(1)"><text class="month-btn-text">›</text></view>
    </view>

    <!-- 汇总卡片 -->
    <view class="card summary-card">
      <view class="summary-row">
        <view class="summary-item">
          <text class="summary-num">¥{{ formatMoney(summary.totalRevenue) }}</text>
          <text class="summary-label">总收入</text>
        </view>
        <view class="summary-item">
          <text class="summary-num orange">¥{{ formatMoney(summary.platformFee) }}</text>
          <text class="summary-label">平台抽成</text>
        </view>
        <view class="summary-item">
          <text class="summary-num green">¥{{ formatMoney(summary.netRevenue) }}</text>
          <text class="summary-label">班组净收入</text>
        </view>
      </view>
      <view class="summary-sub-row">
        <text class="summary-sub">共 {{ settlements.length }} 个班组</text>
        <text class="summary-sub">已结算 {{ settledCount }} / 待结算 {{ pendingCount }}</text>
      </view>
    </view>

    <!-- 筛选 -->
    <view class="card filter-card">
      <view :class="['filter-tab', statusFilter === 'ALL' ? 'filter-active' : '']" @click="statusFilter = 'ALL'">
        <text class="filter-text">全部</text>
      </view>
      <view :class="['filter-tab', statusFilter === 'PENDING' ? 'filter-active' : '']" @click="statusFilter = 'PENDING'">
        <text class="filter-text">待结算</text>
      </view>
      <view :class="['filter-tab', statusFilter === 'SETTLED' ? 'filter-active' : '']" @click="statusFilter = 'SETTLED'">
        <text class="filter-text">已结算</text>
      </view>
    </view>

    <!-- 班组结算列表 -->
    <view v-if="loading" class="card empty"><text class="empty-tip">加载中...</text></view>
    <view v-else-if="filteredList.length === 0" class="card empty"><text class="empty-tip">暂无结算数据</text></view>
    <view v-else v-for="s in filteredList" :key="s.id" class="card settlement-card" @click="toggleExpand(s.id)">
      <view class="settle-header">
        <view class="settle-header-left">
          <text class="settle-team-name">{{ s.teamName || '班组' }}</text>
          <text class="settle-hospital">{{ s.hospitalName }} · {{ s.departmentName }}</text>
        </view>
        <text :class="['settle-status', s.status === 'SETTLED' ? 'status-settled' : 'status-pending']">
          {{ s.status === 'SETTLED' ? '已结算' : '待结算' }}
        </text>
      </view>

      <view class="settle-amounts">
        <view class="amount-item">
          <text class="amount-val">¥{{ formatMoney(s.totalRevenue) }}</text>
          <text class="amount-label">总收入</text>
        </view>
        <view class="amount-item">
          <text class="amount-val">¥{{ formatMoney(s.platformFee) }}</text>
          <text class="amount-label">平台({{ ((s.platformFeeRate || 0.2) * 100).toFixed(0) }}%)</text>
        </view>
        <view class="amount-item">
          <text class="amount-val">¥{{ formatMoney(s.leaderBonus) }}</text>
          <text class="amount-label">组长({{ ((s.leaderBonusRate || 0.1) * 100).toFixed(0) }}%)</text>
        </view>
        <view class="amount-item">
          <text class="amount-val green-text">¥{{ formatMoney(s.teamNetRevenue) }}</text>
          <text class="amount-label">净收入</text>
        </view>
      </view>

      <view class="settle-meta">
        <text class="settle-meta-text">订单 {{ s.totalOrders || 0 }} 单 · 完成 {{ s.completedOrders || 0 }} 单 · {{ s.totalServiceDays || 0 }} 天</text>
      </view>

      <!-- 展开成员明细 -->
      <view v-if="expandedId === s.id" class="members-detail">
        <view class="members-header">
          <text class="members-title">成员分配明细</text>
        </view>
        <view v-if="!s.memberSettlements || s.memberSettlements.length === 0" class="members-empty">
          <text class="members-empty-text">暂无明细</text>
        </view>
        <view v-else v-for="m in s.memberSettlements" :key="m.nurseId" class="member-row">
          <view class="member-info">
            <text class="member-name">{{ m.nurseName }} <text v-if="m.nurseRole === 'LEADER'" class="member-leader-tag">组长</text></text>
            <text class="member-meta">工作{{ m.workDays || 0 }}天 · 白{{ m.dayShiftCount || 0 }}次 · 夜{{ m.nightShiftCount || 0 }}次</text>
          </view>
          <view class="member-salary">
            <text class="member-total">¥{{ formatMoney(m.totalAmount) }}</text>
            <text class="member-detail">基本¥{{ formatMoney(m.baseSalary) }} + 绩效¥{{ formatMoney(m.performanceBonus) }}</text>
          </view>
        </view>

        <!-- 执行结算按钮 -->
        <view v-if="s.status === 'PENDING'" class="settle-action">
          <view class="btn-settle" :class="{ disabled: settling }" @click.stop="executeSettle(s)">
            <text class="btn-settle-text">{{ settling ? '结算中...' : '执行结算' }}</text>
          </view>
        </view>
      </view>

      <text v-if="expandedId !== s.id" class="expand-hint">点击展开明细 ▾</text>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { get, post } from '../../utils/request'

const settlements = ref([])
const loading = ref(true)
const statusFilter = ref('ALL')
const expandedId = ref('')
const settling = ref(false)
const monthOffset = ref(0)

const currentMonth = computed(() => {
  const now = new Date()
  const d = new Date(now.getFullYear(), now.getMonth() + monthOffset.value, 1)
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`
})

const filteredList = computed(() => {
  if (statusFilter.value === 'ALL') return settlements.value
  return settlements.value.filter(s => s.status === statusFilter.value)
})

const summary = computed(() => {
  let total = 0, fee = 0, net = 0
  settlements.value.forEach(s => {
    total += s.totalRevenue || 0
    fee += s.platformFee || 0
    net += s.teamNetRevenue || 0
  })
  return { totalRevenue: total, platformFee: fee, netRevenue: net }
})

const settledCount = computed(() => settlements.value.filter(s => s.status === 'SETTLED').length)
const pendingCount = computed(() => settlements.value.filter(s => s.status !== 'SETTLED').length)

onShow(() => { loadData() })

async function loadData() {
  loading.value = true
  try {
    const res = await get('/api/care/team-settlements', { month: currentMonth.value }, { showLoading: false })
    settlements.value = Array.isArray(res) ? res : (Array.isArray(res?.records) ? res.records : [])
  } catch {
    settlements.value = []
  } finally {
    loading.value = false
  }
}

function changeMonth(dir) {
  monthOffset.value += dir
  loadData()
}

function toggleExpand(id) {
  expandedId.value = expandedId.value === id ? '' : id
}

async function executeSettle(s) {
  if (settling.value) return
  const confirmRes = await new Promise(resolve => {
    uni.showModal({
      title: '执行结算',
      content: `确认对「${s.teamName}」执行${currentMonth.value}月结算？结算后不可撤销。`,
      confirmText: '确认结算',
      success: resolve,
      fail: () => resolve({ confirm: false })
    })
  })
  if (!confirmRes?.confirm) return

  settling.value = true
  try {
    await post(`/api/care/team-settlements/${s.id}/settle`)
    uni.showToast({ title: '结算成功', icon: 'success' })
    s.status = 'SETTLED'
    s.settledAt = new Date().toISOString()
  } catch (e) {
    uni.showToast({ title: e?.message || '结算失败', icon: 'none' })
  } finally {
    settling.value = false
  }
}

function formatMoney(v) {
  const n = Number(v || 0)
  return n.toFixed(2)
}
</script>

<style scoped>
.page { min-height: 100vh; background: #f4f6fb; padding: 24rpx; padding-bottom: 40rpx; }
.card { background: #fff; border-radius: 24rpx; padding: 24rpx; margin-bottom: 18rpx; box-shadow: 0 8rpx 24rpx rgba(31,41,55,0.06); }
.empty { text-align: center; padding: 60rpx 0; }
.empty-tip { font-size: 26rpx; color: #9ca3af; }

.month-nav { display: flex; align-items: center; justify-content: space-between; }
.month-btn { width: 56rpx; height: 56rpx; border-radius: 50%; background: #f3f4f6; display: flex; align-items: center; justify-content: center; }
.month-btn:active { background: #e5e7eb; }
.month-btn-text { font-size: 36rpx; color: #6b7280; font-weight: 700; }
.month-label { font-size: 30rpx; font-weight: 700; color: #1f2937; }

.summary-card { background: linear-gradient(135deg, #1e293b, #334155); color: #fff; }
.summary-row { display: flex; gap: 8rpx; }
.summary-item { flex: 1; text-align: center; }
.summary-num { display: block; font-size: 32rpx; font-weight: 700; }
.summary-num.orange { color: #fbbf24; }
.summary-num.green { color: #4ade80; }
.summary-label { display: block; font-size: 20rpx; opacity: 0.7; margin-top: 6rpx; }
.summary-sub-row { display: flex; justify-content: space-between; margin-top: 20rpx; padding-top: 16rpx; border-top: 1rpx solid rgba(255,255,255,0.15); }
.summary-sub { font-size: 22rpx; opacity: 0.6; }

.filter-card { display: flex; background: #f3f4f6; border-radius: 16rpx; padding: 6rpx; }
.filter-tab { flex: 1; text-align: center; padding: 14rpx 0; border-radius: 12rpx; transition: all 0.2s; }
.filter-active { background: linear-gradient(135deg, #f59e0b, #ea580c); }
.filter-text { font-size: 26rpx; font-weight: 600; color: #6b7280; }
.filter-active .filter-text { color: #fff; }

.settlement-card { transition: all 0.2s; }
.settle-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16rpx; }
.settle-header-left {}
.settle-team-name { display: block; font-size: 30rpx; font-weight: 700; color: #1f2937; }
.settle-hospital { display: block; font-size: 22rpx; color: #9ca3af; margin-top: 4rpx; }
.settle-status { font-size: 22rpx; padding: 6rpx 16rpx; border-radius: 20rpx; font-weight: 600; }
.status-settled { background: #dcfce7; color: #16a34a; }
.status-pending { background: #fef3c7; color: #d97706; }

.settle-amounts { display: flex; gap: 8rpx; margin-bottom: 12rpx; }
.amount-item { flex: 1; background: #f9fafb; border-radius: 12rpx; padding: 12rpx 8rpx; text-align: center; }
.amount-val { display: block; font-size: 24rpx; font-weight: 700; color: #374151; }
.green-text { color: #16a34a; }
.amount-label { display: block; font-size: 18rpx; color: #9ca3af; margin-top: 4rpx; }

.settle-meta { padding-top: 12rpx; border-top: 1rpx solid #f3f4f6; }
.settle-meta-text { font-size: 22rpx; color: #9ca3af; }

.expand-hint { display: block; text-align: center; font-size: 22rpx; color: #d1d5db; margin-top: 12rpx; }

/* 成员明细 */
.members-detail { margin-top: 16rpx; padding-top: 16rpx; border-top: 2rpx solid #f3f4f6; }
.members-header { margin-bottom: 12rpx; }
.members-title { font-size: 26rpx; font-weight: 600; color: #374151; }
.members-empty { padding: 20rpx 0; text-align: center; }
.members-empty-text { font-size: 24rpx; color: #d1d5db; }

.member-row { display: flex; justify-content: space-between; align-items: center; padding: 16rpx; margin-bottom: 8rpx; background: #f9fafb; border-radius: 12rpx; }
.member-info {}
.member-name { display: block; font-size: 26rpx; font-weight: 600; color: #1f2937; }
.member-leader-tag { font-size: 18rpx; background: #ede9fe; color: #7c3aed; padding: 2rpx 10rpx; border-radius: 8rpx; font-weight: 600; }
.member-meta { display: block; font-size: 20rpx; color: #9ca3af; margin-top: 4rpx; }
.member-salary { text-align: right; }
.member-total { display: block; font-size: 28rpx; font-weight: 700; color: #ea580c; }
.member-detail { display: block; font-size: 18rpx; color: #9ca3af; margin-top: 2rpx; }

.settle-action { margin-top: 16rpx; }
.btn-settle { height: 80rpx; border-radius: 16rpx; background: linear-gradient(135deg, #f59e0b, #ea580c); display: flex; align-items: center; justify-content: center; box-shadow: 0 8rpx 24rpx rgba(234,88,12,0.3); }
.btn-settle:active { transform: scale(0.97); }
.btn-settle.disabled { opacity: 0.6; pointer-events: none; }
.btn-settle-text { color: #fff; font-size: 28rpx; font-weight: 700; }
</style>
