<template>
  <view class="page">
    <view class="header">
      <view class="back-btn" @click="goBack">
        <text class="back-arrow">←</text>
      </view>
      <text class="header-title">待确认订单</text>
    </view>

    <view class="content">
      <!-- 空状态 -->
      <view v-if="!loading && orders.length === 0" class="empty">
        <text class="empty-icon">📋</text>
        <text class="empty-text">暂无待确认订单</text>
      </view>

      <!-- 订单列表 -->
      <view v-for="order in orders" :key="order.id" class="order-card">
        <view class="order-header">
          <text class="order-no">订单号: {{ order.orderNo || order.id?.slice(-8) }}</text>
          <text class="order-status pending">待确认</text>
        </view>

        <view class="order-body">
          <view class="info-row">
            <text class="info-label">患者姓名</text>
            <text class="info-value">{{ order.patientName || '-' }}</text>
          </view>
          <view class="info-row">
            <text class="info-label">服务项目</text>
            <text class="info-value">{{ order.serviceName || '护理服务' }}</text>
          </view>
          <view class="info-row">
            <text class="info-label">服务地点</text>
            <text class="info-value">{{ order.hospitalName || '-' }} · {{ order.departmentName || '-' }}</text>
          </view>
          <view class="info-row">
            <text class="info-label">床位号</text>
            <text class="info-value">{{ order.bedNumber || '-' }}床</text>
          </view>
          <view class="info-row">
            <text class="info-label">服务时间</text>
            <text class="info-value">{{ formatDate(order.startDate) }} ~ {{ formatDate(order.endDate) }}</text>
          </view>
          <view class="info-row">
            <text class="info-label">订单金额</text>
            <text class="info-value price">¥{{ order.totalPrice || 0 }}</text>
          </view>
          <view class="info-row" v-if="order.notes">
            <text class="info-label">备注</text>
            <text class="info-value">{{ order.notes }}</text>
          </view>
        </view>

        <view class="order-actions">
          <view class="btn btn-reject" @click="rejectOrder(order)">
            <text class="btn-text">拒绝</text>
          </view>
          <view class="btn btn-accept" @click="acceptOrder(order)">
            <text class="btn-text">确认接单</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 拒绝原因弹窗 -->
    <view class="modal-mask" v-if="showRejectModal" @click="showRejectModal = false">
      <view class="modal-box" @click.stop>
        <view class="modal-header">
          <text class="modal-title">拒绝接单</text>
          <text class="modal-close" @click="showRejectModal = false">✕</text>
        </view>
        <view class="modal-body">
          <text class="modal-label">请填写拒绝原因：</text>
          <textarea 
            class="reason-input" 
            v-model="rejectReason" 
            placeholder="如：人手不足、服务区域不匹配等"
            :maxlength="200"
          />
        </view>
        <view class="modal-footer">
          <view class="btn btn-cancel" @click="showRejectModal = false">
            <text class="btn-text">取消</text>
          </view>
          <view class="btn btn-confirm" @click="confirmReject">
            <text class="btn-text">确认拒绝</text>
          </view>
        </view>
      </view>
    </view>

    <!-- Loading -->
    <view v-if="loading" class="loading-mask">
      <text class="loading-text">加载中...</text>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { get, post } from '../../utils/request.js'

const orders = ref([])
const loading = ref(false)
const teamId = ref('')
const nurseId = ref('')
const nurseName = ref('')

const showRejectModal = ref(false)
const rejectReason = ref('')
const currentRejectOrder = ref(null)

onLoad((options) => {
  teamId.value = options?.teamId || ''
})

onShow(() => {
  loadUserInfo()
  if (teamId.value) {
    loadOrders()
  }
})

const loadUserInfo = () => {
  try {
    const userInfo = JSON.parse(uni.getStorageSync('userInfo') || '{}')
    nurseId.value = userInfo.nurseId || userInfo.id || ''
    nurseName.value = userInfo.name || userInfo.nurseName || ''
    if (!teamId.value && userInfo.teamId) {
      teamId.value = userInfo.teamId
    }
  } catch {}
}

const loadOrders = async () => {
  if (!teamId.value) return
  loading.value = true
  try {
    const res = await get('/api/care/dispatch/team-pending-orders', { teamId: teamId.value }, { showLoading: false })
    orders.value = Array.isArray(res) ? res : []
  } catch (e) {
    orders.value = []
  } finally {
    loading.value = false
  }
}

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

const acceptOrder = async (order) => {
  uni.showModal({
    title: '确认接单',
    content: `确定接受订单「${order.patientName || '患者'}」的服务吗？`,
    success: async (res) => {
      if (res.confirm) {
        try {
          await post('/api/care/dispatch/team-accept', {
            orderId: order.id,
            acceptedBy: nurseId.value,
            acceptedByName: nurseName.value
          })
          uni.showToast({ title: '接单成功', icon: 'success' })
          loadOrders()
        } catch (e) {
          uni.showToast({ title: e?.message || '接单失败', icon: 'none' })
        }
      }
    }
  })
}

const rejectOrder = (order) => {
  currentRejectOrder.value = order
  rejectReason.value = ''
  showRejectModal.value = true
}

const confirmReject = async () => {
  if (!rejectReason.value.trim()) {
    uni.showToast({ title: '请填写拒绝原因', icon: 'none' })
    return
  }
  try {
    await post('/api/care/dispatch/team-reject', {
      orderId: currentRejectOrder.value.id,
      rejectedBy: nurseId.value,
      rejectedByName: nurseName.value,
      reason: rejectReason.value
    })
    uni.showToast({ title: '已拒绝', icon: 'success' })
    showRejectModal.value = false
    loadOrders()
  } catch (e) {
    uni.showToast({ title: e?.message || '操作失败', icon: 'none' })
  }
}

const goBack = () => {
  uni.navigateBack()
}
</script>

<style scoped>
.page { min-height: 100vh; background: #f4f6fb; }
.header { position: sticky; top: 0; z-index: 100; display: flex; align-items: center; height: 88rpx; background: #fff; padding: 0 24rpx; box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.05); }
.back-btn { width: 60rpx; height: 60rpx; display: flex; align-items: center; justify-content: center; }
.back-arrow { font-size: 36rpx; color: #374151; }
.header-title { flex: 1; font-size: 32rpx; font-weight: 600; color: #1f2937; text-align: center; margin-right: 60rpx; }

.content { padding: 24rpx; }

.empty { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 120rpx 0; }
.empty-icon { font-size: 80rpx; margin-bottom: 20rpx; }
.empty-text { font-size: 28rpx; color: #9ca3af; }

.order-card { background: #fff; border-radius: 20rpx; padding: 28rpx; margin-bottom: 24rpx; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.06); }
.order-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20rpx; padding-bottom: 16rpx; border-bottom: 1rpx solid #f3f4f6; }
.order-no { font-size: 24rpx; color: #6b7280; }
.order-status { font-size: 24rpx; padding: 6rpx 16rpx; border-radius: 20rpx; }
.order-status.pending { background: #fef3c7; color: #d97706; }

.order-body { margin-bottom: 20rpx; }
.info-row { display: flex; justify-content: space-between; align-items: center; padding: 10rpx 0; }
.info-label { font-size: 26rpx; color: #9ca3af; }
.info-value { font-size: 26rpx; color: #374151; font-weight: 500; }
.info-value.price { color: #ef4444; font-weight: 600; }

.order-actions { display: flex; gap: 20rpx; padding-top: 20rpx; border-top: 1rpx solid #f3f4f6; }
.btn { flex: 1; height: 80rpx; border-radius: 16rpx; display: flex; align-items: center; justify-content: center; }
.btn-text { font-size: 28rpx; font-weight: 500; }
.btn-reject { background: #fee2e2; }
.btn-reject .btn-text { color: #dc2626; }
.btn-accept { background: linear-gradient(135deg, #4f46e5, #6366f1); }
.btn-accept .btn-text { color: #fff; }

/* 弹窗 */
.modal-mask { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; }
.modal-box { width: 80%; background: #fff; border-radius: 20rpx; overflow: hidden; }
.modal-header { display: flex; justify-content: space-between; align-items: center; padding: 24rpx; border-bottom: 1rpx solid #f3f4f6; }
.modal-title { font-size: 32rpx; font-weight: 600; color: #1f2937; }
.modal-close { font-size: 32rpx; color: #9ca3af; padding: 10rpx; }
.modal-body { padding: 24rpx; }
.modal-label { font-size: 26rpx; color: #6b7280; margin-bottom: 16rpx; display: block; }
.reason-input { width: 100%; height: 200rpx; background: #f9fafb; border: 2rpx solid #e5e7eb; border-radius: 12rpx; padding: 16rpx; font-size: 26rpx; color: #374151; }
.modal-footer { display: flex; gap: 20rpx; padding: 24rpx; border-top: 1rpx solid #f3f4f6; }
.btn-cancel { background: #f3f4f6; }
.btn-cancel .btn-text { color: #6b7280; }
.btn-confirm { background: #dc2626; }
.btn-confirm .btn-text { color: #fff; }

.loading-mask { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(255,255,255,0.8); display: flex; align-items: center; justify-content: center; z-index: 999; }
.loading-text { font-size: 28rpx; color: #6b7280; }
</style>
