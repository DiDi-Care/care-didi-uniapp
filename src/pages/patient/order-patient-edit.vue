<template>
  <view class="page" v-if="loaded">
    <view class="order-card" v-if="order">
      <text class="order-card-title">订单信息</text>
      <view class="order-item">
        <text class="order-key">订单编号</text>
        <text class="order-val">{{ order.orderNo || order.id }}</text>
      </view>
      <view class="order-item">
        <text class="order-key">服务项目</text>
        <text class="order-val">{{ order.serviceName || '-' }}</text>
      </view>
      <view class="order-item">
        <text class="order-key">所在医院</text>
        <text class="order-val">{{ order.hospitalName || '-' }}</text>
      </view>
    </view>

    <view class="form-card">
      <text class="section-title">被照护人详情</text>
      <view class="form-item">
        <text class="form-label required-label">姓名</text>
        <view class="input-wrap">
          <input
            :value="form.patientName"
            @input="form.patientName = $event.detail.value"
            placeholder="请输入被照护人姓名"
            placeholder-class="ph"
          />
        </view>
      </view>

      <view class="form-item">
        <text class="form-label">与本人关系</text>
        <view class="option-group">
          <view
            v-for="r in relations"
            :key="r"
            class="option-chip"
            :class="{ active: form.relation === r }"
            @click="form.relation = r"
          >{{ r }}</view>
        </view>
      </view>

      <view class="form-item">
        <text class="form-label">性别</text>
        <view class="option-group">
          <view class="option-chip" :class="{ active: form.patientGender === '男' }" @click="form.patientGender = '男'">男</view>
          <view class="option-chip" :class="{ active: form.patientGender === '女' }" @click="form.patientGender = '女'">女</view>
        </view>
      </view>

      <view class="form-item">
        <text class="form-label">年龄</text>
        <view class="input-wrap">
          <input
            :value="form.patientAge"
            @input="form.patientAge = $event.detail.value"
            type="number"
            maxlength="3"
            placeholder="请输入年龄"
            placeholder-class="ph"
          />
        </view>
      </view>

      <view class="form-item">
        <text class="form-label">身份证号</text>
        <view class="input-wrap">
          <input
            :value="form.idCard"
            @input="form.idCard = $event.detail.value"
            maxlength="18"
            placeholder="请输入身份证号（选填）"
            placeholder-class="ph"
          />
        </view>
      </view>

      <view class="form-item">
        <text class="form-label">联系电话</text>
        <view class="input-wrap" :class="{ 'input-error': phoneError }">
          <input
            :value="form.phone"
            @input="onPhoneInput"
            placeholder="请输入11位手机号"
            placeholder-class="ph"
            type="number"
            maxlength="11"
          />
        </view>
        <text class="error-tip" v-if="phoneError">请输入正确的11位手机号</text>
      </view>

      <view class="form-item no-border">
        <text class="form-label">病情说明</text>
        <view class="input-wrap textarea-wrap">
          <textarea
            :value="form.patientCondition"
            @input="form.patientCondition = $event.detail.value"
            placeholder="可填写病情或特殊护理需求（选填）"
            placeholder-class="ph"
          />
        </view>
      </view>
    </view>

    <view class="bottom-bar">
      <view class="btn-back" @click="goBack">返回</view>
      <view class="btn-save" :class="{ disabled: saving }" @click="onSave">{{ saving ? '保存中...' : '保存' }}</view>
    </view>
  </view>
  <view v-else class="loading-page">
    <text class="loading-text">{{ loadError || '加载中...' }}</text>
  </view>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { get, put } from '../../utils/request.js'

const relations = ['本人', '父母', '配偶', '子女', '兄弟姐妹', '其他']
const orderId = ref('')
const loaded = ref(false)
const loadError = ref('')
const saving = ref(false)
const phoneError = ref(false)
const order = ref(null)
const familyMemberId = ref('')

const form = reactive({
  patientName: '',
  relation: '',
  patientGender: '',
  patientAge: '',
  idCard: '',
  phone: '',
  patientCondition: ''
})

const getUserId = () => {
  try {
    const info = JSON.parse(uni.getStorageSync('userInfo') || '{}')
    return info.id || info.patientId || ''
  } catch {
    return ''
  }
}

const fillFormFromOrder = (item) => {
  form.patientName = item?.patientName || ''
  form.relation = item?.patientRelation || ''
  form.patientGender = item?.patientGender || ''
  form.patientAge = item?.patientAge != null ? String(item.patientAge) : ''
  form.idCard = item?.patientIdCard || ''
  form.phone = item?.contactPhone || ''
  form.patientCondition = item?.patientCondition || ''
}

const fillFormFromMember = (member) => {
  if (!member) return
  familyMemberId.value = member.id || ''
  if (!form.relation) form.relation = member.relation || ''
  if (!form.idCard) form.idCard = member.idCard || ''
  if (!form.phone) form.phone = member.phone || ''
}

const pickBestFamilyMember = (members, currentOrder) => {
  if (!Array.isArray(members) || members.length === 0) return null
  let best = null
  let bestScore = -1
  members.forEach((item) => {
    let score = 0
    if ((item.name || '') === (currentOrder?.patientName || '')) score += 4
    if ((item.gender || '') === (currentOrder?.patientGender || '')) score += 1
    if (item.age != null && currentOrder?.patientAge != null && Number(item.age) === Number(currentOrder.patientAge)) score += 2
    if (item.phone && currentOrder?.contactPhone && item.phone === currentOrder.contactPhone) score += 2
    if (item.isDefault || item.is_default) score += 1
    if (score > bestScore) {
      bestScore = score
      best = item
    }
  })
  if (bestScore > 0) return best
  if (members.length === 1) return members[0]
  return members.find(item => item.isDefault || item.is_default) || null
}

const loadFamilyMember = async (currentOrder) => {
  const userId = getUserId()
  if (!userId) return
  try {
    const res = await get('/api/care/family-members', { userId }, { showLoading: false, showError: false })
    const members = Array.isArray(res) ? res : (res?.data || [])
    const matched = pickBestFamilyMember(members, currentOrder)
    fillFormFromMember(matched)
  } catch {
    familyMemberId.value = ''
  }
}

const onPhoneInput = (e) => {
  form.phone = e.detail.value
  phoneError.value = false
}

const validatePhone = (phone) => {
  if (!phone) return true
  return /^1[3-9]\d{9}$/.test(phone)
}

const loadOrder = async () => {
  try {
    const res = await get(`/api/care/orders/${orderId.value}`, {}, { showLoading: true })
    const data = res?.id ? res : (res?.data || null)
    order.value = data
    if (!data) {
      loadError.value = '订单不存在'
      return
    }
    fillFormFromOrder(data)
    await loadFamilyMember(data)
  } catch (e) {
    loadError.value = '加载失败，请稍后重试'
  } finally {
    loaded.value = true
  }
}

onLoad((options) => {
  orderId.value = options.orderId || ''
  if (!orderId.value) {
    loaded.value = true
    loadError.value = '缺少订单参数'
    return
  }
  loadOrder()
})

const validate = () => {
  const name = form.patientName.trim()
  if (!name) {
    uni.showToast({ title: '请填写被照护人姓名', icon: 'none' })
    return false
  }
  if (form.phone && !validatePhone(form.phone)) {
    phoneError.value = true
    uni.showToast({ title: '请输入正确的手机号', icon: 'none' })
    return false
  }
  const ageText = String(form.patientAge || '').trim()
  if (ageText && !/^\d{1,3}$/.test(ageText)) {
    uni.showToast({ title: '年龄格式不正确', icon: 'none' })
    return false
  }
  const ageNum = ageText ? Number(ageText) : null
  if (ageNum != null && (ageNum < 0 || ageNum > 150)) {
    uni.showToast({ title: '年龄范围请填写 0-150', icon: 'none' })
    return false
  }
  return true
}

const submitSave = async (scope) => {
  if (!validate()) return

  saving.value = true
  try {
    const payload = {
      patientName: form.patientName.trim(),
      patientGender: form.patientGender || '',
      patientAge: form.patientAge ? Number(String(form.patientAge).trim()) : null,
      relation: form.relation || '',
      idCard: (form.idCard || '').trim(),
      contactPhone: (form.phone || '').trim(),
      patientCondition: (form.patientCondition || '').trim(),
      familyMemberId: familyMemberId.value || '',
      userId: getUserId(),
      scope
    }
    const res = await put(`/api/care/orders/${orderId.value}/patient-info`, payload)
    const globalUpdated = !!(res?.globalUpdated || res?.data?.globalUpdated)
    const backendMsg = res?.message || res?.data?.message

    if (scope === 'ORDER_AND_GLOBAL' && !globalUpdated && backendMsg) {
      uni.showToast({ title: backendMsg, icon: 'none', duration: 2200 })
    } else {
      uni.showToast({ title: '保存成功', icon: 'success' })
    }
    setTimeout(() => {
      uni.navigateBack()
    }, 900)
  } catch (e) {
    uni.showToast({ title: '保存失败，请稍后重试', icon: 'none' })
  } finally {
    saving.value = false
  }
}

const onSave = () => {
  uni.showActionSheet({
    itemList: ['仅修改本次订单信息', '同步更新到我的被照护人'],
    success: ({ tapIndex }) => {
      const scope = tapIndex === 1 ? 'ORDER_AND_GLOBAL' : 'ORDER_ONLY'
      submitSave(scope)
    }
  })
}

const goBack = () => {
  uni.navigateBack()
}

</script>

<style scoped>
.page {
  min-height: 100vh;
  background: #f5f7fa;
  padding: 20rpx 24rpx 160rpx;
}

.order-card,
.form-card {
  background: #fff;
  border-radius: 20rpx;
  padding: 8rpx 28rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.05);
}

.order-card-title,
.section-title {
  display: block;
  font-size: 30rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 8rpx;
  padding-top: 24rpx;
}

.order-item {
  display: flex;
  padding: 24rpx 0;
  border-bottom: 2rpx solid #f5f5f5;
}

.order-item:last-child {
  border-bottom: none;
}

.order-key {
  font-size: 26rpx;
  color: #9ca3af;
  width: 150rpx;
  flex-shrink: 0;
}

.order-val {
  flex: 1;
  text-align: right;
  font-size: 26rpx;
  color: #374151;
}

.form-item {
  padding: 28rpx 0;
  border-bottom: 2rpx solid #f5f5f5;
}

.form-item.no-border {
  border-bottom: none;
}

.form-label {
  display: block;
  font-size: 28rpx;
  color: #333;
  font-weight: 500;
  margin-bottom: 16rpx;
}

.required-label::before {
  content: '* ';
  color: #f5222d;
}

.input-wrap {
  width: 100%;
  padding: 20rpx 24rpx;
  background: #f7f8fa;
  border-radius: 12rpx;
  box-sizing: border-box;
  border: 2rpx solid #eee;
  font-size: 30rpx;
  color: #222;
}

.input-wrap.input-error {
  border-color: #f5222d;
  background: #fff5f5;
}

.input-wrap input,
.input-wrap textarea {
  width: 100%;
  font-size: 30rpx;
  color: #222;
  background: transparent;
}

.textarea-wrap {
  min-height: 140rpx;
}

.textarea-wrap textarea {
  min-height: 100rpx;
  line-height: 1.6;
}

.error-tip {
  display: block;
  font-size: 22rpx;
  color: #f5222d;
  margin-top: 8rpx;
}

.ph {
  color: #bbb;
}

.option-group {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.option-chip {
  padding: 14rpx 32rpx;
  border-radius: 30rpx;
  font-size: 28rpx;
  background: #f5f5f5;
  color: #555;
  border: 2rpx solid transparent;
}

.option-chip.active {
  background: #fff0eb;
  color: #FF6B35;
  border-color: #FF6B35;
}

.bottom-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: #fff;
  padding: 20rpx 32rpx;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  box-shadow: 0 -4rpx 20rpx rgba(0,0,0,0.08);
  display: flex;
  gap: 16rpx;
}

.btn-back {
  flex: 1;
  background: #f5f5f5;
  color: #333;
  text-align: center;
  padding: 30rpx;
  border-radius: 50rpx;
  font-size: 32rpx;
  font-weight: 500;
}

.btn-save {
  flex: 1;
  background: linear-gradient(135deg, #FF6B35, #e85d2a);
  color: #fff;
  text-align: center;
  padding: 30rpx;
  border-radius: 50rpx;
  font-size: 32rpx;
  font-weight: bold;
}

.btn-save.disabled {
  opacity: 0.6;
}

.loading-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f7fa;
}

.loading-text {
  color: #9ca3af;
  font-size: 28rpx;
}
</style>
