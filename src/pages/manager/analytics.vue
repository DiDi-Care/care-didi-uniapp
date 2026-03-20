<template>
  <view class="analytics-page">
    <!-- 概览卡片 -->
    <view class="overview-cards">
      <view class="overview-card blue">
        <text class="card-num">{{ metrics.totalOrders || 0 }}</text>
        <text class="card-label">总订单</text>
      </view>
      <view class="overview-card green">
        <text class="card-num">¥{{ formatNum(metrics.totalRevenue) }}</text>
        <text class="card-label">总营收</text>
      </view>
      <view class="overview-card orange">
        <text class="card-num">{{ metrics.totalNurses || 0 }}</text>
        <text class="card-label">护工数</text>
      </view>
      <view class="overview-card purple">
        <text class="card-num">{{ metrics.totalPatients || 0 }}</text>
        <text class="card-label">患者数</text>
      </view>
    </view>

    <!-- 订单状态分布 -->
    <view class="section">
      <text class="section-title">订单状态分布</text>
      <view class="status-chart">
        <view class="bar-item" v-for="item in statusDistribution" :key="item.name">
          <text class="bar-label">{{ statusNameMap[item.name] || item.name }}</text>
          <view class="bar-track">
            <view class="bar-fill" :style="{ width: getBarWidth(item.value) + '%', background: getBarColor(item.name) }"></view>
          </view>
          <text class="bar-value">{{ item.value }}</text>
        </view>
      </view>
    </view>

    <!-- 护工排行榜 -->
    <view class="section">
      <text class="section-title">护工业绩排行</text>
      <view class="ranking-list">
        <view class="ranking-header">
          <text class="rank-col">排名</text>
          <text class="name-col">姓名</text>
          <text class="orders-col">完成单</text>
          <text class="rating-col">评分</text>
        </view>
        <view class="ranking-item" v-for="nurse in nurseRankings" :key="nurse.rank">
          <view class="rank-col">
            <text :class="['rank-badge', nurse.rank <= 3 ? 'top' + nurse.rank : '']">{{ nurse.rank }}</text>
          </view>
          <text class="name-col">{{ nurse.name }}</text>
          <text class="orders-col">{{ nurse.orders }}单</text>
          <text class="rating-col">{{ (nurse.rating || 5.0).toFixed(1) }}</text>
        </view>
      </view>
    </view>

    <!-- 近7天订单趋势 -->
    <view class="section">
      <text class="section-title">近7天订单趋势</text>
      <view class="trend-chart">
        <view class="trend-bars">
          <view class="trend-col" v-for="(item, idx) in orderTrends.slice(-7)" :key="idx">
            <view class="trend-bar-wrap">
              <view class="trend-bar" :style="{ height: getTrendHeight(item.orders) + 'rpx' }"></view>
            </view>
            <text class="trend-label">{{ item.date }}</text>
            <text class="trend-value">{{ item.orders }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 科室分布 -->
    <view class="section">
      <text class="section-title">科室订单分布</text>
      <view class="dept-list">
        <view class="dept-item" v-for="(dept, idx) in deptDistribution" :key="idx">
          <view class="dept-info">
            <text class="dept-name">{{ dept.name }}</text>
            <text class="dept-count">{{ dept.value }}单</text>
          </view>
          <view class="dept-bar-track">
            <view class="dept-bar-fill" :style="{ width: getDeptWidth(dept.value) + '%' }"></view>
          </view>
        </view>
      </view>
    </view>

    <view style="height: 40rpx;"></view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { get } from '../../utils/request.js'

const metrics = ref({})
const statusDistribution = ref([])
const nurseRankings = ref([])
const orderTrends = ref([])
const deptDistribution = ref([])

const statusNameMap = {
  'PENDING_PAY': '待支付',
  'PENDING_ASSIGN': '待派单',
  'ASSIGNED': '已派单',
  'IN_SERVICE': '服务中',
  'COMPLETED': '已完成',
  'CANCELLED': '已取消',
  'REFUNDED': '已退款'
}

onMounted(() => {
  loadAllData()
})

const loadAllData = async () => {
  try {
    const [metricsRes, statusRes, rankRes, trendRes, deptRes] = await Promise.all([
      get('/api/care/dashboard/metrics', null, { showLoading: false, showError: false }).catch(() => ({})),
      get('/api/care/stats/order-status-distribution', null, { showLoading: false, showError: false }).catch(() => []),
      get('/api/care/stats/nurse-ranking', null, { showLoading: false, showError: false }).catch(() => []),
      get('/api/care/stats/order-trends', { days: 7 }, { showLoading: false, showError: false }).catch(() => []),
      get('/api/care/stats/department-distribution', null, { showLoading: false, showError: false }).catch(() => [])
    ])

    if (metricsRes) metrics.value = metricsRes
    if (Array.isArray(statusRes)) statusDistribution.value = statusRes
    if (Array.isArray(rankRes)) nurseRankings.value = rankRes
    if (Array.isArray(trendRes)) orderTrends.value = trendRes
    if (Array.isArray(deptRes)) deptDistribution.value = deptRes.sort((a, b) => b.value - a.value)
  } catch (e) {
    console.error('加载分析数据失败:', e)
  }
}

const formatNum = (num) => {
  if (!num) return '0'
  if (num >= 10000) return (num / 10000).toFixed(1) + '万'
  return Number(num).toLocaleString()
}

const getBarWidth = (value) => {
  const max = Math.max(...statusDistribution.value.map(s => s.value), 1)
  return Math.round((value / max) * 100)
}

const getBarColor = (status) => {
  const colors = {
    'PENDING_PAY': '#faad14',
    'PENDING_ASSIGN': '#fa8c16',
    'ASSIGNED': '#1890ff',
    'IN_SERVICE': '#52c41a',
    'COMPLETED': '#11998e',
    'CANCELLED': '#ff4d4f',
    'REFUNDED': '#999'
  }
  return colors[status] || '#1890ff'
}

const getTrendHeight = (orders) => {
  const max = Math.max(...orderTrends.value.map(t => t.orders), 1)
  return Math.round((orders / max) * 200)
}

const getDeptWidth = (value) => {
  const max = Math.max(...deptDistribution.value.map(d => d.value), 1)
  return Math.round((value / max) * 100)
}
</script>

<style scoped>
.analytics-page {
  min-height: 100vh;
  background: #f5f7fa;
}

/* Overview Cards */
.overview-cards {
  display: flex; flex-wrap: wrap; gap: 16rpx;
  padding: 20rpx 30rpx;
}
.overview-card {
  width: calc(50% - 8rpx); border-radius: 16rpx;
  padding: 24rpx; color: #fff;
}
.overview-card.blue { background: linear-gradient(135deg, #1890ff, #36cfc9); }
.overview-card.green { background: linear-gradient(135deg, #11998e, #38ef7d); }
.overview-card.orange { background: linear-gradient(135deg, #fa8c16, #fadb14); }
.overview-card.purple { background: linear-gradient(135deg, #722ed1, #b37feb); }
.card-num { font-size: 40rpx; font-weight: bold; display: block; }
.card-label { font-size: 24rpx; opacity: 0.9; display: block; margin-top: 4rpx; }

/* Section */
.section { padding: 20rpx 30rpx; }
.section-title { font-size: 30rpx; font-weight: 600; color: #333; margin-bottom: 20rpx; display: block; }

/* Status Chart */
.status-chart {
  background: #fff; border-radius: 16rpx; padding: 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.04);
}
.bar-item {
  display: flex; align-items: center; gap: 16rpx;
  margin-bottom: 16rpx;
}
.bar-item:last-child { margin-bottom: 0; }
.bar-label { font-size: 24rpx; color: #666; width: 100rpx; flex-shrink: 0; }
.bar-track {
  flex: 1; height: 24rpx; background: #f5f5f5;
  border-radius: 12rpx; overflow: hidden;
}
.bar-fill {
  height: 100%; border-radius: 12rpx;
  transition: width 0.5s;
}
.bar-value { font-size: 24rpx; color: #333; font-weight: 500; width: 60rpx; text-align: right; }

/* Ranking */
.ranking-list {
  background: #fff; border-radius: 16rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.04);
  overflow: hidden;
}
.ranking-header {
  display: flex; align-items: center;
  padding: 16rpx 24rpx;
  background: #f9f9f9; border-bottom: 2rpx solid #f0f0f0;
}
.ranking-header text { font-size: 22rpx; color: #999; font-weight: 500; }
.ranking-item {
  display: flex; align-items: center;
  padding: 18rpx 24rpx;
  border-bottom: 2rpx solid #f9f9f9;
}
.ranking-item:last-child { border-bottom: none; }
.rank-col { width: 80rpx; text-align: center; }
.name-col { flex: 1; font-size: 26rpx; color: #333; }
.orders-col { width: 120rpx; text-align: center; font-size: 24rpx; color: #666; }
.rating-col { width: 80rpx; text-align: center; font-size: 24rpx; color: #fa8c16; }
.rank-badge {
  display: inline-block; width: 40rpx; height: 40rpx;
  line-height: 40rpx; border-radius: 50%;
  font-size: 22rpx; text-align: center;
  background: #f0f0f0; color: #999;
}
.rank-badge.top1 { background: #ffd700; color: #fff; }
.rank-badge.top2 { background: #c0c0c0; color: #fff; }
.rank-badge.top3 { background: #cd7f32; color: #fff; }

/* Trend Chart */
.trend-chart {
  background: #fff; border-radius: 16rpx; padding: 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.04);
}
.trend-bars { display: flex; justify-content: space-around; align-items: flex-end; }
.trend-col { text-align: center; flex: 1; }
.trend-bar-wrap {
  height: 220rpx; display: flex; align-items: flex-end;
  justify-content: center; margin-bottom: 8rpx;
}
.trend-bar {
  width: 40rpx; border-radius: 8rpx 8rpx 0 0;
  background: linear-gradient(180deg, #11998e, #38ef7d);
  min-height: 8rpx;
}
.trend-label { font-size: 20rpx; color: #999; display: block; }
.trend-value { font-size: 20rpx; color: #11998e; font-weight: 500; display: block; }

/* Dept Distribution */
.dept-list {
  background: #fff; border-radius: 16rpx; padding: 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.04);
}
.dept-item { margin-bottom: 20rpx; }
.dept-item:last-child { margin-bottom: 0; }
.dept-info {
  display: flex; justify-content: space-between;
  margin-bottom: 8rpx;
}
.dept-name { font-size: 24rpx; color: #333; }
.dept-count { font-size: 24rpx; color: #999; }
.dept-bar-track {
  height: 16rpx; background: #f5f5f5;
  border-radius: 8rpx; overflow: hidden;
}
.dept-bar-fill {
  height: 100%; border-radius: 8rpx;
  background: linear-gradient(90deg, #11998e, #38ef7d);
  transition: width 0.5s;
}
</style>
