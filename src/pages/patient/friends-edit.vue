<template>
  <view class="page">
    <view class="form-card">
      <!-- 姓名 -->
      <view class="form-item">
        <text class="form-label required-label">姓名</text>
        <view class="input-wrap">
          <input
            :value="form.name"
            @input="form.name = $event.detail.value"
            placeholder="请输入姓名"
            placeholder-class="ph"
          />
        </view>
      </view>

      <!-- 与本人关系 -->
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

      <!-- 性别 -->
      <view class="form-item">
        <text class="form-label">性别</text>
        <view class="option-group">
          <view class="option-chip" :class="{ active: form.gender === '男' }" @click="form.gender = '男'">男</view>
          <view class="option-chip" :class="{ active: form.gender === '女' }" @click="form.gender = '女'">女</view>
        </view>
      </view>

      <!-- 年龄 -->
      <view class="form-item">
        <text class="form-label">年龄</text>
        <view class="input-wrap">
          <input
            :value="form.age"
            @input="form.age = $event.detail.value"
            placeholder="请输入年龄"
            placeholder-class="ph"
            type="number"
          />
        </view>
      </view>

      <!-- 身份证号 -->
      <view class="form-item">
        <text class="form-label">身份证号</text>
        <view class="input-wrap">
          <input
            :value="form.idCard"
            @input="form.idCard = $event.detail.value"
            placeholder="请输入身份证号（选填）"
            placeholder-class="ph"
            maxlength="18"
          />
        </view>
      </view>

      <!-- 联系电话 -->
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

      <!-- 病情说明 -->
      <view class="form-item">
        <text class="form-label">病情说明</text>
        <view class="input-wrap textarea-wrap">
          <textarea
            :value="form.medicalNotes"
            @input="form.medicalNotes = $event.detail.value"
            placeholder="可填写病情或特殊护理需求（选填）"
            placeholder-class="ph"
          />
        </view>
      </view>

      <!-- 设为默认 -->
      <view class="form-item">
        <view class="default-row" @click="form.isDefault = !form.isDefault">
          <view>
            <text class="form-label" style="margin-bottom:0">设为默认被照护人</text>
            <text class="form-hint">下次下单时自动选择此人</text>
          </view>
          <view class="toggle" :class="{ on: form.isDefault }">
            <view class="toggle-dot"></view>
          </view>
        </view>
      </view>
    </view>

    <!-- 底部保存按钮 -->
    <view class="bottom-bar">
      <view class="btn-save" @click="save" :class="{ disabled: saving }">
        {{ saving ? '保存中...' : '保存' }}
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { post, put } from '../../utils/request.js'

const relations = ['本人', '父母', '配偶', '子女', '兄弟姐妹', '其他']

const editingId = ref(null)
const saving = ref(false)
const phoneError = ref(false)

const form = reactive({
  name: '', phone: '', relation: '', gender: '', age: '',
  idCard: '', medicalNotes: '', isDefault: false
})

onLoad((options) => {
  if (options.id) {
    editingId.value = options.id
    try {
      const data = JSON.parse(decodeURIComponent(options.data || '{}'))
      form.name = data.name || ''
      form.phone = data.phone || ''
      form.relation = data.relation || ''
      form.gender = data.gender || ''
      form.age = data.age != null ? String(data.age) : ''
      form.idCard = data.idCard || ''
      form.medicalNotes = data.medicalNotes || ''
      form.isDefault = !!(data.isDefault || data.is_default)
    } catch {}
  }
  uni.setNavigationBarTitle({ title: editingId.value ? '编辑被照护人' : '添加被照护人' })
})

const getUserId = () => {
  try { return JSON.parse(uni.getStorageSync('userInfo') || '{}').id || '' } catch { return '' }
}

const onPhoneInput = (e) => {
  form.phone = e.detail.value
  phoneError.value = false
}

const validatePhone = (phone) => {
  if (!phone) return true // 选填
  return /^1[3-9]\d{9}$/.test(phone)
}

const save = async () => {
  if (!form.name.trim()) {
    uni.showToast({ title: '请填写姓名', icon: 'none' }); return
  }
  if (form.phone && !validatePhone(form.phone)) {
    phoneError.value = true
    uni.showToast({ title: '请输入正确的手机号', icon: 'none' }); return
  }
  saving.value = true
  try {
    const userId = getUserId()
    // 显式构造 payload，避免 reactive spread 可能的问题
    const payload = {
      name: form.name,
      phone: form.phone,
      relation: form.relation,
      gender: form.gender,
      age: form.age ? Number(form.age) : null,
      idCard: form.idCard,
      medicalNotes: form.medicalNotes,
      isDefault: form.isDefault === true,
      userId
    }
    if (editingId.value) {
      await put(`/api/care/family-members/${editingId.value}`, payload)
    } else {
      await post('/api/care/family-members', payload)
    }
    uni.showToast({ title: '保存成功', icon: 'success' })
    setTimeout(() => uni.navigateBack(), 1200)
  } catch {
    uni.showToast({ title: '保存失败，请重试', icon: 'none' })
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: #f5f7fa;
  padding: 20rpx 24rpx 160rpx;
}

.form-card {
  background: #fff;
  border-radius: 20rpx;
  padding: 8rpx 28rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.05);
}

.form-item {
  padding: 28rpx 0;
  border-bottom: 2rpx solid #f5f5f5;
}

.form-item:last-child { border-bottom: none; }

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

.form-hint {
  display: block;
  font-size: 22rpx;
  color: #bbb;
  margin-top: 4rpx;
}

/* 输入框容器 */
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

.ph { color: #bbb; }

/* 选项组 */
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

/* 默认开关行 */
.default-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.toggle {
  width: 88rpx;
  height: 48rpx;
  border-radius: 24rpx;
  background: #ddd;
  position: relative;
  transition: background 0.2s;
  flex-shrink: 0;
}

.toggle.on { background: #FF6B35; }

.toggle-dot {
  position: absolute;
  top: 6rpx;
  left: 6rpx;
  width: 36rpx;
  height: 36rpx;
  border-radius: 50%;
  background: #fff;
  transition: left 0.2s;
  box-shadow: 0 2rpx 6rpx rgba(0,0,0,0.2);
}

.toggle.on .toggle-dot { left: 46rpx; }

/* 底部按钮 */
.bottom-bar {
  position: fixed;
  bottom: 0; left: 0; right: 0;
  background: #fff;
  padding: 20rpx 32rpx;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  box-shadow: 0 -4rpx 20rpx rgba(0,0,0,0.08);
}

.btn-save {
  background: linear-gradient(135deg, #FF6B35, #e85d2a);
  color: #fff;
  text-align: center;
  padding: 30rpx;
  border-radius: 50rpx;
  font-size: 32rpx;
  font-weight: bold;
}

.btn-save.disabled { opacity: 0.6; }
</style>
