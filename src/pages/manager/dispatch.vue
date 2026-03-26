<template>
  <view class="dispatch-page">
    <!-- 订单信息 -->
    <view class="order-section">
      <text class="section-title">订单信息</text>
      <view class="order-card" v-if="order">
        <view class="info-row">
          <text class="info-label">订单号</text>
          <text class="info-value">{{ order.orderNo || '---' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">患者</text>
          <text class="info-value">{{ order.patientName || '未知' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">医院</text>
          <text class="info-value">{{ order.hospitalName || '未知' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">科室</text>
          <text class="info-value">{{ order.departmentName || '' }} {{ order.bedNumber ? order.bedNumber + '床' : '' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">服务</text>
          <text class="info-value">{{ order.serviceName || '陪护服务' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">金额</text>
          <text class="info-value price">¥{{ order.totalPrice || 0 }}</text>
        </view>
        <view class="info-row" v-if="order.notes">
          <text class="info-label">备注</text>
          <text class="info-value">{{ order.notes }}</text>
        </view>
      </view>
      <view v-else class="loading-card">
        <text class="loading-text">加载订单信息中...</text>
      </view>
    </view>

    <!-- 班组选择（免陪照护模式） -->
    <view v-if="isTeamMode" class="nurse-section">
      <view class="section-header">
        <text class="section-title">选择班组</text>
        <text class="nurse-count">共 {{ teams.length }} 个班组</text>
      </view>
      <view v-if="teams.length === 0" class="empty-state"><text class="empty-text">暂无可用班组</text></view>
      <view v-else class="nurse-list">
        <view v-for="t in teams" :key="t.id"
          class="nurse-card" :class="{ selected: selectedTeamId === t.id }"
          @click="selectedTeamId = selectedTeamId === t.id ? '' : t.id">
          <view class="nurse-avatar team-avatar"><text class="avatar-char">组</text></view>
          <view class="nurse-info">
            <view class="nurse-name-row">
              <text class="nurse-name">{{ t.teamName }}</text>
              <text class="team-capacity-badge">{{ t.currentPatientCount }}/{{ t.maxPatients }}</text>
            </view>
            <view class="nurse-meta">
              <text class="meta-item">组长：{{ t.teamLeaderName || '-' }}</text>
              <text class="meta-item">成员：{{ t.memberCount }}人</text>
              <text class="meta-item">剩余：{{ t.availableSlots }}位</text>
            </view>
            <view class="nurse-meta">
              <text class="meta-item">{{ t.hospitalName }} · {{ t.departmentName }}</text>
            </view>
          </view>
          <view class="check-circle" v-if="selectedTeamId === t.id"><text class="check-mark">✓</text></view>
        </view>
      </view>
    </view>

    <!-- 选择护工（普通模式） -->
    <view v-else class="nurse-section">
      <view class="section-header">
        <text class="section-title">选择护工</text>
        <text class="nurse-count">共 {{ nurses.length }} 人</text>
      </view>

      <!-- 搜索/筛选 -->
      <view class="filter-bar">
        <view class="search-wrap">
          <image class="search-icon-img" src="/static/images/icon-search.png" mode="aspectFit" />
          <input class="filter-input" v-model="searchKey" placeholder="搜索护工姓名" @input="filterNurses" />
        </view>
        <view class="status-tabs">
          <text :class="['tab', statusFilter === '' && 'active']" @click="setStatusFilter('')">全部</text>
          <text :class="['tab', statusFilter === 'IDLE' && 'active']" @click="setStatusFilter('IDLE')">空闲</text>
          <text :class="['tab', statusFilter === 'BUSY' && 'active']" @click="setStatusFilter('BUSY')">忙碌</text>
        </view>
      </view>

      <!-- 护工列表 -->
      <view v-if="filteredNurses.length === 0" class="empty-state">
        <text class="empty-text">暂无可用护工</text>
      </view>
      <view v-else class="nurse-list">
        <view
          class="nurse-card"
          v-for="nurse in filteredNurses"
          :key="nurse.id"
          :class="{ selected: selectedNurseId === nurse.id }"
          @click="selectNurse(nurse)"
        >
          <view class="nurse-avatar">
            <text class="avatar-char">{{ nurse.name ? nurse.name[0] : '护' }}</text>
          </view>
          <view class="nurse-info">
            <view class="nurse-name-row">
              <text class="nurse-name">{{ nurse.name }}</text>
              <text :class="['nurse-status', nurse.status === 'IDLE' ? 'idle' : 'busy']">
                {{ nurse.status === 'IDLE' ? '空闲' : '忙碌' }}
              </text>
            </view>
            <view class="nurse-meta">
              <text class="meta-item">评分: {{ nurse.rating || 5.0 }}</text>
              <text class="meta-item">完成: {{ nurse.completedOrders || 0 }}单</text>
              <text class="meta-item" v-if="nurse.currentWorkload">负荷: {{ nurse.currentWorkload }}</text>
            </view>
            <view class="nurse-skills" v-if="nurse.skills">
              <text class="skill-tag" v-for="(skill, idx) in parseSkills(nurse.skills)" :key="idx">{{ skill }}</text>
            </view>
          </view>
          <view class="check-circle" v-if="selectedNurseId === nurse.id">
            <text class="check-mark">✓</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 底部派单按钮 -->
    <view class="bottom-bar">
      <view class="selected-info" v-if="isTeamMode && selectedTeam">
        <text class="selected-label">已选择班组：</text>
        <text class="selected-name">{{ selectedTeam.teamName }}</text>
      </view>
      <view class="selected-info" v-else-if="!isTeamMode && selectedNurse">
        <text class="selected-label">已选择：</text>
        <text class="selected-name">{{ selectedNurse.name }}</text>
      </view>
      <view class="selected-info" v-else>
        <text class="selected-label">{{ isTeamMode ? '请选择一个班组' : '请选择一名护工' }}</text>
      </view>
      <view
        :class="['submit-btn', { disabled: (!isTeamMode && !selectedNurseId) || (isTeamMode && !selectedTeamId) || submitting }]"
        @click="doAssign"
      >
        <text class="submit-text">{{ submitting ? '派单中...' : '确认派单' }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { get, post } from '../../utils/request.js'

const orderId = ref('')
const order = ref(null)
const nurses = ref([])
const teams = ref([])
const searchKey = ref('')
const statusFilter = ref('IDLE')
const selectedNurseId = ref('')
const selectedTeamId = ref('')
const submitting = ref(false)
const isTeamMode = ref(false)

const selectedNurse = computed(() => {
  return nurses.value.find(n => n.id === selectedNurseId.value) || null
})
const selectedTeam = computed(() => {
  return teams.value.find(t => t.id === selectedTeamId.value) || null
})

const filteredNurses = computed(() => {
  let list = nurses.value
  if (statusFilter.value) {
    list = list.filter(n => n.status === statusFilter.value)
  }
  if (searchKey.value) {
    const key = searchKey.value.toLowerCase()
    list = list.filter(n => (n.name || '').toLowerCase().includes(key))
  }
  return list
})

onMounted(() => {
  const pages = getCurrentPages()
  const page = pages[pages.length - 1]
  orderId.value = page?.options?.orderId || ''

  if (orderId.value) {
    loadOrder()
  }

  const careMode = page?.options?.careMode || ''
  if (careMode === 'TEAM') {
    isTeamMode.value = true
    loadTeams()
  } else {
    loadNurses()
  }
})

const loadOrder = async () => {
  try {
    const res = await get(`/api/care/orders/${orderId.value}`, null, { showLoading: false, showError: false })
    if (res && res.id) {
      order.value = res
      if (res.careMode === 'TEAM') {
        isTeamMode.value = true
        loadTeams()
      }
    }
  } catch (e) {
    // ignore
  }
}

const loadTeams = async () => {
  try {
    const params = {}
    if (order.value?.hospitalId) params.hospitalId = order.value.hospitalId
    if (order.value?.departmentName) params.departmentName = order.value.departmentName
    const res = await get('/api/care/dispatch/available-teams', params, { showLoading: false, showError: false })
    if (Array.isArray(res)) teams.value = res
  } catch (e) {
    // ignore
  }
}

const loadNurses = async () => {
  try {
    const params = {}
    if (statusFilter.value) params.status = statusFilter.value
    if (searchKey.value) params.q = searchKey.value
    const res = await get('/api/care/dispatch/available-nurses', params, { showLoading: false, showError: false })
    if (Array.isArray(res)) nurses.value = res
  } catch (e) {
    console.error('加载护工列表失败:', e)
  }
}

const setStatusFilter = (status) => {
  statusFilter.value = status
  loadNurses()
}

const filterNurses = () => {
  // computed 自动过滤
}

const selectNurse = (nurse) => {
  selectedNurseId.value = selectedNurseId.value === nurse.id ? '' : nurse.id
}

const parseSkills = (skills) => {
  if (Array.isArray(skills)) return skills.slice(0, 3)
  if (typeof skills === 'string') return skills.split(',').slice(0, 3)
  return []
}

const doAssign = async () => {
  if (isTeamMode.value) {
    if (!selectedTeamId.value || submitting.value) return
    submitting.value = true
    try {
      const res = await post('/api/care/dispatch/assign-team', {
        orderId: orderId.value,
        teamId: selectedTeamId.value
      })
      if (res && res.id) {
        uni.showToast({ title: '班组派单成功', icon: 'success' })
        uni.$emit('dispatch-success')
        setTimeout(() => { uni.navigateBack() }, 1000)
      } else {
        uni.showToast({ title: '派单失败', icon: 'none' })
      }
    } catch (e) {
      uni.showToast({ title: e?.message || '派单失败', icon: 'none' })
    } finally {
      submitting.value = false
    }
  } else {
    if (!selectedNurseId.value || submitting.value) return
    submitting.value = true
    try {
      const res = await post('/api/care/dispatch/assign', {
        orderId: orderId.value,
        nurseId: selectedNurseId.value
      })
      if (res && res.id) {
        uni.showToast({ title: '派单成功', icon: 'success' })
        uni.$emit('dispatch-success')
        setTimeout(() => { uni.navigateBack() }, 1000)
      } else {
        uni.showToast({ title: '派单失败', icon: 'none' })
      }
    } catch (e) {
      uni.showToast({ title: '派单失败，请重试', icon: 'none' })
    } finally {
      submitting.value = false
    }
  }
}
</script>

<style scoped>
.dispatch-page {
  min-height: 100vh;
  background: #f5f7fa;
  padding-bottom: 140rpx;
}

/* Section */
.order-section, .nurse-section { padding: 20rpx 30rpx; }
.section-header {
  display: flex; justify-content: space-between; align-items: center;
}
.section-title { font-size: 30rpx; font-weight: 600; color: #333; margin-bottom: 16rpx; }
.nurse-count { font-size: 24rpx; color: #999; margin-bottom: 16rpx; }

/* Order Card */
.order-card {
  background: #fff; border-radius: 16rpx; padding: 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.04);
}
.loading-card {
  background: #fff; border-radius: 16rpx; padding: 40rpx;
  text-align: center;
}
.loading-text { font-size: 28rpx; color: #999; }
.info-row { display: flex; align-items: center; margin-bottom: 14rpx; }
.info-label { font-size: 24rpx; color: #999; width: 80rpx; flex-shrink: 0; }
.info-value { font-size: 26rpx; color: #333; flex: 1; }
.info-value.price { color: #11998e; font-weight: bold; }

/* Filter */
.filter-bar { margin-bottom: 20rpx; }
.search-wrap {
  display: flex; align-items: center; gap: 12rpx;
  background: #fff; border-radius: 40rpx;
  padding: 14rpx 24rpx; margin-bottom: 16rpx;
}
.search-icon-img { width: 32rpx; height: 32rpx; flex-shrink: 0; opacity: 0.45; }
.filter-input { flex: 1; font-size: 26rpx; }
.status-tabs { display: flex; gap: 16rpx; }
.tab {
  font-size: 24rpx; padding: 8rpx 24rpx;
  border-radius: 30rpx; background: #fff;
  color: #666; border: 2rpx solid #e8e8e8;
}
.tab.active {
  background: #11998e; color: #fff; border-color: #11998e;
}

/* Nurse List */
.nurse-list { display: flex; flex-direction: column; gap: 16rpx; }
.nurse-card {
  display: flex; align-items: center; gap: 20rpx;
  background: #fff; border-radius: 16rpx; padding: 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.04);
  border: 2rpx solid transparent;
  transition: all 0.2s;
}
.nurse-card.selected {
  border-color: #11998e;
  background: #f0faf9;
}
.nurse-avatar {
  width: 80rpx; height: 80rpx; border-radius: 50%;
  background: linear-gradient(135deg, #11998e, #38ef7d);
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}
.avatar-char { font-size: 32rpx; color: #fff; font-weight: bold; }
.nurse-info { flex: 1; }
.nurse-name-row { display: flex; align-items: center; gap: 12rpx; margin-bottom: 8rpx; }
.nurse-name { font-size: 28rpx; color: #333; font-weight: 500; }
.nurse-status {
  font-size: 20rpx; padding: 2rpx 12rpx;
  border-radius: 20rpx;
}
.nurse-status.idle { background: #f6ffed; color: #52c41a; }
.nurse-status.busy { background: #fff7e6; color: #fa8c16; }
.nurse-meta { display: flex; gap: 20rpx; margin-bottom: 8rpx; }
.meta-item { font-size: 22rpx; color: #999; }
.nurse-skills { display: flex; gap: 8rpx; flex-wrap: wrap; }
.skill-tag {
  font-size: 20rpx; color: #666; background: #f5f5f5;
  padding: 2rpx 12rpx; border-radius: 8rpx;
}
.check-circle {
  width: 48rpx; height: 48rpx; border-radius: 50%;
  background: #11998e; display: flex;
  align-items: center; justify-content: center; flex-shrink: 0;
}
.check-mark { color: #fff; font-size: 28rpx; font-weight: bold; }

/* Empty */
.empty-state { text-align: center; padding: 80rpx 40rpx; }
.empty-text { font-size: 28rpx; color: #999; }

/* Bottom Bar */
.bottom-bar {
  position: fixed; bottom: 0; left: 0; right: 0;
  background: #fff; padding: 20rpx 30rpx;
  box-shadow: 0 -4rpx 20rpx rgba(0,0,0,0.06);
  display: flex; align-items: center; justify-content: space-between;
  z-index: 100;
}
.selected-info { flex: 1; }
.selected-label { font-size: 24rpx; color: #999; }
.selected-name { font-size: 28rpx; color: #11998e; font-weight: 500; }
.submit-btn {
  background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%);
  padding: 20rpx 60rpx; border-radius: 40rpx;
}
.submit-btn.disabled { opacity: 0.5; }
.submit-text { font-size: 28rpx; color: #fff; font-weight: 600; }
.team-avatar { background: linear-gradient(135deg, #7c3aed, #a855f7) !important; }
.team-capacity-badge { font-size: 20rpx; padding: 2rpx 12rpx; border-radius: 20rpx; background: #ede9fe; color: #7c3aed; }
</style>
