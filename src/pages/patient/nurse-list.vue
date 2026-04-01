<template>
  <view class="container">
    <!-- 搜索栏 -->
    <view class="search-bar">
      <view class="search-wrap">
        <image class="search-icon-img" src="/static/images/icon-search.png" mode="aspectFit" />
        <input
          v-model="searchKeyword"
          placeholder="搜索护工姓名或技能"
          class="search-input"
        />
      </view>
    </view>

    <!-- 筛选标签 -->
    <scroll-view scroll-x class="filter-scroll">
      <view
        v-for="tag in filterTags"
        :key="tag.key"
        class="filter-tag"
        :class="{ active: selectedTag === tag.key }"
        @click="selectedTag = tag.key"
      >
        {{ tag.label }}
      </view>
    </scroll-view>

    <!-- 护工列表 -->
    <view class="nurse-list">
      <view v-if="loading" class="loading-state">
        <text class="loading-text">加载中...</text>
      </view>
      <view v-else-if="filteredNurses.length === 0" class="empty-state">
        <text class="empty-icon">👩‍⚕️</text>
        <text class="empty-text">暂无符合条件的护工</text>
      </view>
      <view v-else>
        <view
          v-for="nurse in filteredNurses"
          :key="nurse.id"
          class="nurse-card"
          @click="viewDetail(nurse.id)"
        >
          <view class="nurse-avatar-wrap">
            <text class="nurse-avatar-text">{{ nurse.name ? nurse.name[0] : '护' }}</text>
          </view>
          <view class="nurse-info">
            <view class="nurse-header-row">
              <text class="nurse-name">{{ nurse.name }}</text>
              <view class="nurse-tags">
                <text v-if="nurse.isVerified" class="tag verified">实名认证</text>
                <text v-if="nurse.type && nurse.type.includes('金牌')" class="tag gold">金牌</text>
              </view>
            </view>
            <view class="nurse-stats">
              <text class="rating">⭐ {{ nurse.rating || '5.0' }}</text>
              <text class="orders-count">{{ nurse.completedOrders || 0 }}单</text>
              <text class="age">{{ nurse.age || '' }}{{ nurse.age ? '岁' : '' }}</text>
            </view>
            <view class="nurse-skills" v-if="nurse.skills && nurse.skills.length">
              <text
                v-for="(skill, index) in nurse.skills.slice(0, 3)"
                :key="index"
                class="skill-tag"
              >{{ skill }}</text>
            </view>
            <view class="nurse-footer-row">
              <view class="nurse-status" :class="nurse.status">{{ getStatusText(nurse.status) }}</view>
              <text class="nurse-type">{{ nurse.type || '普通护工' }}</text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <view style="height: 40rpx;"></view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { get } from '../../utils/request.js'

const searchKeyword = ref('')
const selectedTag = ref('all')
const nurses = ref([])
const loading = ref(false)

const filterTags = [
  { key: 'all', label: '全部' },
  { key: 'IDLE', label: '空闲' },
  { key: 'gold', label: '金牌护工' },
  { key: 'verified', label: '实名认证' },
  { key: 'senior', label: '高级护工' }
]

onMounted(() => {
  loadNurses()
})

const loadNurses = async () => {
  loading.value = true
  try {
    const res = await get('/api/care/nurses', {}, { showLoading: false })
    nurses.value = Array.isArray(res) ? res : (res?.data || [])
  } catch (e) {
    console.error('加载护工失败:', e)
    nurses.value = []
  } finally {
    loading.value = false
  }
}

const filteredNurses = computed(() => {
  let result = nurses.value

  if (selectedTag.value !== 'all') {
    if (selectedTag.value === 'gold') {
      result = result.filter(n => n.type && n.type.includes('金牌'))
    } else if (selectedTag.value === 'verified') {
      result = result.filter(n => n.isVerified)
    } else if (selectedTag.value === 'senior') {
      result = result.filter(n => n.type && n.type.includes('高级'))
    } else {
      result = result.filter(n => n.status === selectedTag.value)
    }
  }

  if (searchKeyword.value) {
    const kw = searchKeyword.value.toLowerCase()
    result = result.filter(n =>
      n.name.toLowerCase().includes(kw) ||
      (n.skills && n.skills.some(s => s.toLowerCase().includes(kw)))
    )
  }

  return result
})

const viewDetail = (id) => {
  uni.navigateTo({ url: `/pages/patient/nurse-detail?id=${id}` })
}

const getStatusText = (status) => {
  const map = { IDLE: '空闲', BUSY: '忙碌', OFF: '休息', LEAVE: '请假' }
  return map[status] || '空闲'
}
</script>

<style scoped>
.container {
  min-height: 100vh;
  background: #f5f7fa;
}

.search-bar {
  padding: 20rpx 24rpx;
  background: #fff;
}

.search-wrap {
  display: flex;
  align-items: center;
  background: #f5f5f5;
  border-radius: 40rpx;
  padding: 0 24rpx;
  height: 72rpx;
}

.search-icon-img {
  width: 32rpx;
  height: 32rpx;
  flex-shrink: 0;
  opacity: 0.45;
  margin-right: 12rpx;
}

.search-input {
  flex: 1;
  font-size: 28rpx;
  color: #333;
  background: transparent;
}

.filter-scroll {
  background: #fff;
  padding: 16rpx 24rpx;
  white-space: nowrap;
  border-bottom: 2rpx solid #f0f0f0;
}

.filter-tag {
  display: inline-block;
  padding: 12rpx 28rpx;
  margin-right: 16rpx;
  background: #f5f5f5;
  border-radius: 40rpx;
  font-size: 26rpx;
  color: #666;
}

.filter-tag.active {
  background: #FF6B35;
  color: #fff;
}

.nurse-list {
  padding: 16rpx 24rpx;
}

.loading-state {
  padding: 120rpx 0;
  text-align: center;
}

.loading-text {
  font-size: 28rpx;
  color: #bbb;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 120rpx 0;
}

.empty-icon {
  font-size: 100rpx;
  margin-bottom: 24rpx;
}

.empty-text {
  font-size: 28rpx;
  color: #999;
}

.nurse-card {
  display: flex;
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 16rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.05);
}

.nurse-avatar-wrap {
  width: 100rpx;
  height: 100rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #FF6B35, #e85d2a);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 20rpx;
  flex-shrink: 0;
}

.nurse-avatar-text {
  font-size: 44rpx;
  color: #fff;
  font-weight: bold;
}

.nurse-info {
  flex: 1;
}

.nurse-header-row {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin-bottom: 10rpx;
}

.nurse-name {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
}

.nurse-tags {
  display: flex;
  gap: 8rpx;
}

.tag {
  padding: 4rpx 12rpx;
  border-radius: 4rpx;
  font-size: 20rpx;
}

.tag.verified { background: #e6f7ff; color: #1890ff; }
.tag.gold { background: #fff7e6; color: #fa8c16; }

.nurse-stats {
  display: flex;
  gap: 20rpx;
  font-size: 24rpx;
  color: #666;
  margin-bottom: 12rpx;
}

.rating { color: #faad14; }

.nurse-skills {
  display: flex;
  flex-wrap: wrap;
  gap: 8rpx;
  margin-bottom: 12rpx;
}

.skill-tag {
  padding: 4rpx 14rpx;
  background: #f0f2ff;
  color: #FF6B35;
  border-radius: 4rpx;
  font-size: 22rpx;
}

.nurse-footer-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.nurse-status {
  padding: 6rpx 16rpx;
  border-radius: 6rpx;
  font-size: 22rpx;
}

.nurse-status.IDLE { background: #f6ffed; color: #52c41a; }
.nurse-status.BUSY { background: #fff1f0; color: #f5222d; }
.nurse-status.OFF,
.nurse-status.LEAVE { background: #f5f5f5; color: #999; }

.nurse-type {
  font-size: 24rpx;
  color: #999;
}
</style>
