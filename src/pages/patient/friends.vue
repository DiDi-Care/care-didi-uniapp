<template>
  <view class="page">
    <view class="loading-wrap" v-if="loading">
      <text class="loading-text">加载中...</text>
    </view>

    <view v-else>
      <view
        v-for="m in members"
        :key="m.id"
        class="member-card"
      >
        <view class="default-badge" v-if="m.isDefault">默认</view>

        <view class="card-main">
          <view class="avatar-circle">
            <text class="avatar-text">{{ m.name ? m.name[0] : '?' }}</text>
          </view>
          <view class="card-info">
            <view class="name-row">
              <text class="member-name">{{ m.name }}</text>
              <text class="relation-tag" v-if="m.relation">{{ m.relation }}</text>
            </view>
            <text class="member-phone" v-if="m.phone">{{ m.phone }}</text>
            <text class="member-notes" v-if="m.medicalNotes">{{ m.medicalNotes }}</text>
          </view>
        </view>

        <view class="card-actions">
          <view class="action-btn set-default" v-if="!m.isDefault" @click="setDefault(m)">设为默认</view>
          <view class="action-btn edit" @click="goEdit(m)">编辑</view>
          <view class="action-btn delete" @click="confirmDelete(m)">删除</view>
        </view>
      </view>

      <view class="empty-wrap" v-if="members.length === 0">
        <text class="empty-icon">👥</text>
        <text class="empty-text">还没有添加亲友</text>
        <text class="empty-sub">添加后可在下单时快速选择被照护人</text>
      </view>
    </view>

    <!-- 添加按钮 -->
    <view class="fab" @click="goAdd">
      <text class="fab-icon">＋</text>
        <text class="fab-text">添加被照护人</text>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { get, patch, del } from '../../utils/request.js'

const members = ref([])
const loading = ref(false)

const getUserId = () => {
  try { return JSON.parse(uni.getStorageSync('userInfo') || '{}').id || '' } catch { return '' }
}

// onShow 保证从编辑页返回后自动刷新
onShow(() => loadMembers())

const loadMembers = async () => {
  loading.value = true
  try {
    const userId = getUserId()
    if (!userId) { loading.value = false; return }
    const res = await get('/api/care/family-members', { userId }, { showLoading: false })
    members.value = Array.isArray(res) ? res : (res?.data || [])
    // 兼容后端返回 is_default（下划线）或 isDefault（驼峰）
    members.value = members.value.map(m => ({
      ...m,
      isDefault: !!(m.isDefault || m.is_default)
    }))
  } catch { members.value = [] }
  finally { loading.value = false }
}

const goAdd = () => {
  uni.navigateTo({ url: '/pages/patient/friends-edit' })
}

const goEdit = (m) => {
  uni.navigateTo({
    url: `/pages/patient/friends-edit?id=${m.id}&data=${encodeURIComponent(JSON.stringify(m))}`
  })
}

const setDefault = async (m) => {
  try {
    await patch(`/api/care/family-members/${m.id}/set-default`, {})
    await loadMembers()
    uni.showToast({ title: `已将 ${m.name} 设为默认`, icon: 'success' })
  } catch { uni.showToast({ title: '操作失败', icon: 'none' }) }
}

const confirmDelete = (m) => {
  uni.showModal({
    title: '确认删除',
    content: `确定删除 ${m.name} 吗？`,
    success: async (res) => {
      if (res.confirm) {
        try {
          await del(`/api/care/family-members/${m.id}`)
          await loadMembers()
          uni.showToast({ title: '已删除', icon: 'success' })
        } catch { uni.showToast({ title: '删除失败', icon: 'none' }) }
      }
    }
  })
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: #f5f7fa;
  padding: 20rpx 24rpx 160rpx;
}

.member-card {
  background: #fff;
  border-radius: 20rpx;
  padding: 28rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.05);
  position: relative;
  overflow: hidden;
}

.default-badge {
  position: absolute;
  top: 0; right: 0;
  background: #FF6B35;
  color: #fff;
  font-size: 20rpx;
  padding: 6rpx 18rpx;
  border-radius: 0 20rpx 0 16rpx;
}

.card-main {
  display: flex;
  align-items: flex-start;
  gap: 20rpx;
  margin-bottom: 20rpx;
}

.avatar-circle {
  width: 80rpx; height: 80rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #FF6B35, #ff8c5a);
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}

.avatar-text { font-size: 32rpx; color: #fff; font-weight: bold; }
.card-info { flex: 1; }

.name-row { display: flex; align-items: center; gap: 12rpx; margin-bottom: 8rpx; }
.member-name { font-size: 32rpx; font-weight: bold; color: #222; }

.relation-tag {
  background: #fff0eb; color: #FF6B35;
  font-size: 22rpx; padding: 4rpx 12rpx; border-radius: 8rpx;
}

.member-phone { display: block; font-size: 26rpx; color: #666; margin-bottom: 6rpx; }
.member-notes { display: block; font-size: 24rpx; color: #999; line-height: 1.5; }

.card-actions {
  display: flex; gap: 16rpx;
  border-top: 2rpx solid #f5f5f5; padding-top: 20rpx;
}

.action-btn { padding: 12rpx 24rpx; border-radius: 30rpx; font-size: 24rpx; text-align: center; }
.set-default { background: #fff0eb; color: #FF6B35; border: 2rpx solid #FF6B35; }
.edit { background: #f5f5f5; color: #555; }
.delete { background: #fff5f5; color: #f5222d; }

.empty-wrap {
  padding: 100rpx 0; text-align: center;
  display: flex; flex-direction: column; align-items: center; gap: 16rpx;
}
.empty-icon { font-size: 80rpx; }
.empty-text { font-size: 30rpx; color: #666; font-weight: 500; }
.empty-sub { font-size: 24rpx; color: #bbb; }

.fab {
  position: fixed;
  bottom: calc(40rpx + env(safe-area-inset-bottom));
  left: 50%; transform: translateX(-50%);
  background: linear-gradient(135deg, #FF6B35, #e85d2a);
  color: #fff;
  display: flex; align-items: center; gap: 10rpx;
  padding: 24rpx 56rpx; border-radius: 12rpx;
  box-shadow: 0 8rpx 24rpx rgba(255,107,53,0.4);
}

.fab-icon { font-size: 32rpx; font-weight: bold; }
.fab-text { font-size: 30rpx; font-weight: bold; }

.loading-wrap { padding: 80rpx; text-align: center; }
.loading-text { font-size: 28rpx; color: #bbb; }
</style>
