<template>
  <view class="page">
    <!-- 顶部：套餐信息 -->
    <view class="pkg-hero">
      <view class="pkg-hero-main">
        <view class="pkg-hero-left">
          <text class="pkg-hero-name">{{ packageName }}</text>
          <text v-if="careMode === 'TEAM'" class="pkg-team-tag">免陪照护·班组服务</text>
          <text class="pkg-hero-desc" v-if="pkgDesc">{{ pkgDesc }}</text>
          <view class="pkg-features" v-if="features.length">
            <text v-for="(f, i) in features" :key="i" class="feature-tag">{{ f }}</text>
          </view>
        </view>
        <view class="pkg-hero-price-wrap">
          <text class="pkg-hero-price">¥{{ price }}</text>
          <text class="pkg-hero-unit">/{{ unit }}</text>
        </view>
      </view>
    </view>

    <!-- 订单信息大卡片 -->
    <view class="section-card">
      <view class="section-label">
        <text class="label-icon">📝</text>
        <text class="label-text">订单信息</text>
      </view>

      <!-- 就诊医院 -->
      <view class="info-row">
        <text class="info-key">就诊医院</text>
        <text class="info-val">{{ hospitalName }}</text>
      </view>

      <!-- 病区/科室 -->
      <view class="info-row">
        <text class="info-key">病区/科室</text>
        <text class="info-val">{{ dept }}</text>
      </view>

      <!-- 床位号 -->
      <view class="info-row">
        <text class="info-key">床位号</text>
        <text class="info-val">{{ bedNo }}</text>
      </view>

      <!-- 被照护人 -->
      <view class="info-row caree-row" @click="showMemberPicker = true">
        <text class="info-key required-key">被照护人</text>
        <view class="caree-val-wrap">
          <view v-if="selectedMember" class="caree-selected">
            <text class="caree-name">{{ selectedMember.name }}</text>
            <text class="caree-relation" v-if="selectedMember.relation">{{ selectedMember.relation }}</text>
          </view>
          <text v-else class="info-val placeholder">请选择</text>
          <text class="arrow-icon">›</text>
        </view>
      </view>

      <!-- 紧急联系电话 -->
      <view class="info-row">
        <text class="info-key required-key">紧急联系电话</text>
        <input
          :value="contactPhone"
          @input="contactPhone = $event.detail.value"
          class="info-input"
          placeholder="请输入"
          placeholder-class="input-ph"
          type="number"
        />
      </view>

      <!-- 服务开始时间 -->
      <view class="info-row">
        <text class="info-key required-key">开始时间</text>
        <picker
          mode="multiSelector"
          :range="timeRanges"
          :value="startPickerVal"
          @change="onStartChange"
          @columnchange="onStartColumnChange"
        >
          <view class="time-val-wrap">
            <text class="info-val" :class="{ placeholder: !startTime }">{{ startTime || '请选择' }}</text>
            <text class="arrow-icon">›</text>
          </view>
        </picker>
      </view>

      <!-- 服务结束时间 -->
      <view class="info-row">
        <text class="info-key required-key">结束时间</text>
        <picker
          mode="multiSelector"
          :range="endTimeRanges"
          :value="endPickerVal"
          @change="onEndChange"
          @columnchange="onEndColumnChange"
        >
          <view class="time-val-wrap">
            <text class="info-val" :class="{ placeholder: !endTime }">{{ endTime || '请选择' }}</text>
            <text class="arrow-icon">›</text>
          </view>
        </picker>
      </view>

      <!-- 备注 -->
      <view class="info-row">
        <text class="info-key">备注说明</text>
        <input
          :value="notes"
          @input="notes = $event.detail.value"
          class="info-input"
          placeholder="选填"
          placeholder-class="input-ph"
        />
      </view>
    </view>

    <!-- 费用明细（紧凑单卡片） -->
    <view class="fee-card">
      <view class="fee-inline">
        <text class="fee-inline-item">单价 <text class="fee-em">¥{{ price }}/{{ unit }}</text></text>
        <text class="fee-sep">·</text>
        <text class="fee-inline-item">{{ days > 0 ? '' : '待选时间' }}<text v-if="days > 0" class="fee-total-inline" style="font-size:26rpx;">{{ days }} 天</text></text>
        <text class="fee-sep">·</text>
        <text class="fee-inline-item">合计 <text class="fee-total-inline">¥{{ days > 0 ? totalPrice : '—' }}</text></text>
      </view>
      <text class="fee-notice">支付后由项目经理为您安排专业护理员</text>
    </view>

    <!-- 协议勾选行 -->
    <view class="agreement-bar">
      <view class="agreement-check-wrap" @click="agreedToTerms = !agreedToTerms">
        <view class="checkbox" :class="{ checked: agreedToTerms }">
          <text v-if="agreedToTerms" class="check-icon">✓</text>
        </view>
        <text class="agreement-text">我已阅读并同意</text>
      </view>
      <text class="agreement-link" @click.stop="showAgreement = true">《使用服务协议》</text>
    </view>

    <!-- 底部操作栏 -->
    <view class="bottom-bar">
      <view class="total-wrap">
        <text class="bottom-label">应付</text>
        <text class="bottom-price">¥{{ days > 0 ? totalPrice : '—' }}</text>
      </view>
      <view class="btn-submit" @click="submitOrder" :class="{ disabled: submitting || !agreedToTerms }">
        {{ submitting ? '提交中...' : '确认下单' }}
      </view>
    </view>

    <!-- 使用服务协议弹窗 -->
    <view class="modal-mask" v-if="showAgreement" @click.self="showAgreement = false">
      <view class="agreement-modal">
        <view class="modal-header">
          <text class="modal-title">使用服务协议</text>
          <text class="modal-close" @click="showAgreement = false">✕</text>
        </view>
        <scroll-view scroll-y class="agreement-body">
          <text class="agreement-section-title">一、服务说明</text>
          <text class="agreement-content">本平台（以下简称"平台"）为患者提供专业陪护服务预约及管理功能。用户通过本平台下单后，平台将为您匹配经过资质审核的专业护理员，提供住院期间的陪护服务。</text>

          <text class="agreement-section-title">二、用户权利与义务</text>
          <text class="agreement-content">1. 用户应如实填写被照护人信息及紧急联系方式，确保信息真实有效。\n2. 用户有权在服务开始前按规定流程取消订单，具体退款规则以平台退款政策为准。\n3. 用户应配合护理员开展服务工作，不得无故刁难或提出超出服务范围的要求。\n4. 用户应妥善保管账号信息，因账号泄露导致的损失由用户自行承担。</text>

          <text class="agreement-section-title">三、平台权利与义务</text>
          <text class="agreement-content">1. 平台承诺为用户提供经过专业培训和资质认证的护理员。\n2. 平台对护理员的服务质量进行监督和管理，设有投诉处理机制。\n3. 平台有权对违反本协议的用户账号采取限制或封禁措施。\n4. 平台将依法保护用户个人信息，不向第三方泄露用户隐私数据。</text>

          <text class="agreement-section-title">四、服务费用与支付</text>
          <text class="agreement-content">1. 服务费用以下单时页面显示价格为准，平台保留调整价格的权利，但已确认订单不受影响。\n2. 用户须在规定时间内完成支付，超时未支付订单将自动取消。\n3. 支付成功后，平台将在24小时内为您安排护理员，并通过消息通知您。</text>

          <text class="agreement-section-title">五、取消与退款</text>
          <text class="agreement-content">1. 服务开始前48小时取消，退还全部费用。\n2. 服务开始前24小时内取消，退还50%费用。\n3. 服务开始后取消，不予退款。\n4. 因平台原因无法提供服务的，退还全部费用并给予相应补偿。</text>

          <text class="agreement-section-title">六、免责声明</text>
          <text class="agreement-content">因不可抗力（如自然灾害、政府政策调整等）导致服务无法正常提供的，平台不承担违约责任，但将尽力协助用户处理相关事宜。</text>

          <text class="agreement-section-title">七、协议变更</text>
          <text class="agreement-content">平台有权根据业务需要修改本协议，修改后的协议将在平台公告后生效。继续使用平台服务即视为同意修改后的协议。</text>

          <text class="agreement-section-title">八、联系我们</text>
          <text class="agreement-content">如您对本协议有任何疑问，请通过平台客服渠道与我们联系。</text>
        </scroll-view>
        <view class="agreement-footer">
          <view class="btn-agree" @click="agreedToTerms = true; showAgreement = false">同意并继续</view>
        </view>
      </view>
    </view>

    <!-- 被照护人选择弹窗 -->
    <view class="modal-mask" v-if="showMemberPicker" @click.self="showMemberPicker = false">
      <view class="modal-box">
        <view class="modal-header">
          <text class="modal-title">选择被照护人</text>
          <text class="modal-close" @click="showMemberPicker = false">✕</text>
        </view>
        <scroll-view scroll-y class="modal-body">
          <view
            v-for="m in familyMembers"
            :key="m.id"
            class="member-option"
            :class="{ active: selectedMember?.id === m.id }"
          >
            <view class="opt-default-badge" v-if="m.isDefault">默认</view>
            <view class="member-opt-main" @click="selectMember(m)">
              <view class="member-opt-avatar">
                <text class="opt-avatar-text">{{ m.name[0] }}</text>
              </view>
              <view class="member-opt-info">
                <view class="opt-name-row">
                  <text class="opt-name">{{ m.name }}</text>
                  <text class="opt-relation" v-if="m.relation">{{ m.relation }}</text>
                </view>
                <text class="opt-phone" v-if="m.phone">{{ m.phone }}</text>
              </view>
              <text class="opt-check" v-if="selectedMember?.id === m.id">✓</text>
            </view>
            <view class="member-opt-actions">
              <view class="opt-action-btn opt-edit" @click.stop="editMemberFromPicker(m)">编辑</view>
              <view class="opt-action-btn opt-set-default" v-if="!m.isDefault" @click.stop="setDefaultFromPicker(m)">设为默认</view>
            </view>
          </view>

          <view class="add-member-btn" @click="goAddMember">
            <text class="add-icon">＋</text>
            <text class="add-text">添加新的被照护人</text>
          </view>
        </scroll-view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { get, post, patch } from '../../utils/request.js'

// 路由参数
const hospitalId = ref('')
const hospitalName = ref('')
const dept = ref('')
const bedNo = ref('')
const packageId = ref('')
const packageName = ref('')
const price = ref(0)
const unit = ref('天')
const pkgDesc = ref('')
const features = ref([])
const careMode = ref('')
const teamId = ref('')

// 被照护人
const familyMembers = ref([])
const selectedMember = ref(null)
const showMemberPicker = ref(false)

// 其他信息
const contactPhone = ref('')
const notes = ref('')
const submitting = ref(false)
const agreedToTerms = ref(false)
const showAgreement = ref(false)

// 计算天数：日期差，最少1天
const days = computed(() => {
  if (!startTime.value || !endTime.value) return 0
  const s = new Date(startTime.value.substring(0, 10))
  const e = new Date(endTime.value.substring(0, 10))
  const diff = Math.round((e - s) / (1000 * 60 * 60 * 24))
  return Math.max(diff, 1)
})

const totalPrice = computed(() => {
  if (days.value <= 0) return '0'
  return (Number(price.value) * days.value).toFixed(0)
})

const getUserId = () => {
  try { return JSON.parse(uni.getStorageSync('userInfo') || '{}').id || '' } catch { return '' }
}

onLoad((options) => {
  // 如果页面栈只有一层（直接访问/刷新），跳回患者首页
  const pages = getCurrentPages()
  if (pages.length <= 1) {
    uni.reLaunch({ url: '/pages/patient/index' })
    return
  }

  hospitalId.value = options.hospitalId || ''
  hospitalName.value = decodeURIComponent(options.hospitalName || '')
  dept.value = decodeURIComponent(options.dept || '')
  bedNo.value = decodeURIComponent(options.bedNo || '')
  packageId.value = options.packageId || ''
  packageName.value = decodeURIComponent(options.packageName || '')
  price.value = Number(options.price) || 0
  unit.value = decodeURIComponent(options.unit || '天')
  pkgDesc.value = decodeURIComponent(options.pkgDesc || '')
  careMode.value = options.careMode || ''
  teamId.value = options.teamId || ''
  try { features.value = JSON.parse(decodeURIComponent(options.features || '[]')) } catch { features.value = [] }

  try {
    const userInfo = JSON.parse(uni.getStorageSync('userInfo') || '{}')
    contactPhone.value = userInfo.phone || ''
  } catch {}
})

// 每次显示页面时刷新亲友列表（从亲友页返回后也能更新）
onShow(() => loadFamilyMembers())

const loadFamilyMembers = async () => {
  const userId = getUserId()
  if (!userId) return
  try {
    const res = await get('/api/care/family-members', { userId }, { showLoading: false })
    const raw = Array.isArray(res) ? res : (res?.data || [])
    // 兼容后端返回 is_default（下划线）或 isDefault（驼峰）
    familyMembers.value = raw.map(m => ({
      ...m,
      isDefault: !!(m.isDefault || m.is_default)
    }))
    // 自动选中默认被照护人（如果还没选）
    if (!selectedMember.value) {
      const def = familyMembers.value.find(m => m.isDefault)
      if (def) selectedMember.value = def
    }
  } catch { familyMembers.value = [] }
}

// 时间格式化工具
const pad = n => String(n).padStart(2, '0')

// ---- 多列 picker 数据生成 ----
const genYears = () => {
  const now = new Date()
  const y = now.getFullYear()
  return Array.from({ length: 3 }, (_, i) => String(y + i))
}
const genMonths = () => Array.from({ length: 12 }, (_, i) => pad(i + 1))
const genDays = (year, month) => {
  const count = new Date(Number(year), Number(month), 0).getDate()
  return Array.from({ length: count }, (_, i) => pad(i + 1))
}
const genHours = () => Array.from({ length: 24 }, (_, i) => pad(i))
const genMinutes = () => Array.from({ length: 60 }, (_, i) => pad(i))

const nowDate = new Date()
const nowY = nowDate.getFullYear()
const nowM = nowDate.getMonth() + 1
const nowD = nowDate.getDate()

// 默认开始时间：明天 09:00
const defaultStart = new Date(nowDate)
defaultStart.setDate(defaultStart.getDate() + 1)
defaultStart.setHours(9, 0, 0, 0)
const defStartY = defaultStart.getFullYear()
const defStartM = defaultStart.getMonth() + 1
const defStartD = defaultStart.getDate()

// 开始时间 picker
const startTime = ref('')
const startPickerVal = ref([
  genYears().indexOf(String(defStartY)),
  defStartM - 1,
  defStartD - 1,
  9,  // 09 时
  0   // 00 分
])
const startCols = ref({
  years: genYears(), months: genMonths(),
  days: genDays(defStartY, defStartM), hours: genHours(), minutes: genMinutes()
})
const timeRanges = computed(() => [
  startCols.value.years, startCols.value.months, startCols.value.days,
  startCols.value.hours, startCols.value.minutes
])
const onStartColumnChange = (e) => {
  const { column, value } = e.detail
  const v = [...startPickerVal.value]; v[column] = value
  if (column === 0 || column === 1) {
    const y = startCols.value.years[v[0]]; const m = startCols.value.months[v[1]]
    startCols.value.days = genDays(y, m)
    if (v[2] >= startCols.value.days.length) v[2] = startCols.value.days.length - 1
  }
  startPickerVal.value = v
}
const onStartChange = (e) => {
  const v = e.detail.value; startPickerVal.value = v
  const y = startCols.value.years[v[0]]; const m = startCols.value.months[v[1]]
  const d = startCols.value.days[v[2]]; const h = startCols.value.hours[v[3]]; const min = startCols.value.minutes[v[4]]
  const picked = `${y}-${m}-${d} ${h}:${min}`
  if (new Date(picked.replace(' ', 'T')) < new Date()) {
    uni.showToast({ title: '不能选择过去的时间', icon: 'none' }); return
  }
  startTime.value = picked
  // 自动更新结束时间默认值为开始时间 +1 天，时分不变
  const nextDay = new Date(picked.replace(' ', 'T'))
  nextDay.setDate(nextDay.getDate() + 1)
  const ny = String(nextDay.getFullYear())
  const nm = pad(nextDay.getMonth() + 1)
  const nd = pad(nextDay.getDate())
  const endYears = endCols.value.years
  const endYIdx = endYears.indexOf(ny)
  const endMIdx = Number(nm) - 1
  endCols.value.days = genDays(ny, nm)
  const endDIdx = Math.min(Number(nd) - 1, endCols.value.days.length - 1)
  endPickerVal.value = [endYIdx >= 0 ? endYIdx : 0, endMIdx, endDIdx, v[3], v[4]]
  // 如果已选结束时间早于新开始时间，清空
  if (endTime.value && new Date(endTime.value.replace(' ', 'T')) <= new Date(picked.replace(' ', 'T'))) {
    endTime.value = ''; uni.showToast({ title: '结束时间已重置，请重新选择', icon: 'none' })
  }
}

// 结束时间 picker（默认：开始时间默认值 +1 天，即后天 09:00）
const defaultEnd = new Date(defaultStart)
defaultEnd.setDate(defaultEnd.getDate() + 1)
const defEndY = defaultEnd.getFullYear()
const defEndM = defaultEnd.getMonth() + 1
const defEndD = defaultEnd.getDate()

const endTime = ref('')
const endPickerVal = ref([
  genYears().indexOf(String(defEndY)),
  defEndM - 1,
  defEndD - 1,
  9,
  0
])
const endCols = ref({
  years: genYears(), months: genMonths(),
  days: genDays(defEndY, defEndM), hours: genHours(), minutes: genMinutes()
})
const endTimeRanges = computed(() => [
  endCols.value.years, endCols.value.months, endCols.value.days,
  endCols.value.hours, endCols.value.minutes
])
const onEndColumnChange = (e) => {
  const { column, value } = e.detail
  const v = [...endPickerVal.value]; v[column] = value
  if (column === 0 || column === 1) {
    const y = endCols.value.years[v[0]]; const m = endCols.value.months[v[1]]
    endCols.value.days = genDays(y, m)
    if (v[2] >= endCols.value.days.length) v[2] = endCols.value.days.length - 1
  }
  endPickerVal.value = v
}
const onEndChange = (e) => {
  if (!startTime.value) { uni.showToast({ title: '请先选择服务开始时间', icon: 'none' }); return }
  const v = e.detail.value; endPickerVal.value = v
  const y = endCols.value.years[v[0]]; const m = endCols.value.months[v[1]]
  const d = endCols.value.days[v[2]]; const h = endCols.value.hours[v[3]]; const min = endCols.value.minutes[v[4]]
  const picked = `${y}-${m}-${d} ${h}:${min}`
  // 结束时间（精确到分钟）必须晚于开始时间
  if (picked <= startTime.value) {
    uni.showToast({ title: '结束时间必须晚于开始时间', icon: 'none' }); return
  }
  endTime.value = picked
}

const selectMember = (m) => {
  selectedMember.value = m
  showMemberPicker.value = false
}

const goAddMember = () => {
  showMemberPicker.value = false
  uni.navigateTo({ url: '/pages/patient/friends-edit' })
}

const editMemberFromPicker = (m) => {
  showMemberPicker.value = false
  uni.navigateTo({
    url: `/pages/patient/friends-edit?id=${m.id}&data=${encodeURIComponent(JSON.stringify(m))}`
  })
}

const setDefaultFromPicker = async (m) => {
  try {
    await patch(`/api/care/family-members/${m.id}/set-default`, {})
    await loadFamilyMembers()
    uni.showToast({ title: `已将 ${m.name} 设为默认`, icon: 'success' })
  } catch {
    uni.showToast({ title: '操作失败', icon: 'none' })
  }
}

const submitOrder = async () => {
  if (!agreedToTerms.value) { uni.showToast({ title: '请先同意《使用服务协议》', icon: 'none' }); return }
  if (!startTime.value) { uni.showToast({ title: '请选择服务开始时间', icon: 'none' }); return }
  if (!endTime.value) { uni.showToast({ title: '请选择服务结束时间', icon: 'none' }); return }
  if (days.value <= 0) { uni.showToast({ title: '服务结束日期不能早于开始日期', icon: 'none' }); return }
  if (!selectedMember.value) { uni.showToast({ title: '请选择被照护人', icon: 'none' }); return }
  if (!contactPhone.value.trim()) { uni.showToast({ title: '请填写紧急联系电话', icon: 'none' }); return }

  submitting.value = true
  try {
    const userInfo = (() => {
      try { return JSON.parse(uni.getStorageSync('userInfo') || '{}') } catch { return {} }
    })()
    const res = await post('/api/care/orders', {
      hospitalId: hospitalId.value,
      hospitalName: hospitalName.value,
      departmentName: dept.value,
      bedNumber: bedNo.value,
      packageId: packageId.value,
      serviceName: packageName.value,
      totalPrice: Number(totalPrice.value),
      unitPrice: price.value,
      days: days.value,
      startDate: startTime.value ? startTime.value + ':00' : '',
      endDate: endTime.value ? endTime.value + ':00' : '',
      patientId: userInfo.id || userInfo.patientId || '',
      patientName: selectedMember.value.name,
      patientAge: selectedMember.value.age || null,
      patientGender: selectedMember.value.gender || '',
      contactPhone: contactPhone.value,
      contactName: selectedMember.value.name,
      notes: notes.value,
      source: 'app',
      status: 'PENDING_PAY',
      careMode: careMode.value || undefined,
      teamId: teamId.value || undefined
    })
    const orderId = res?.id || res?.data?.id
    if (!orderId) { uni.showToast({ title: '订单创建异常，请重试', icon: 'none' }); return }
    uni.navigateTo({
      url: `/pages/patient/payment?orderId=${orderId}&totalPrice=${totalPrice.value}&serviceName=${encodeURIComponent(packageName.value)}&hospitalName=${encodeURIComponent(hospitalName.value)}`
    })
  } catch (e) {
    uni.showToast({ title: '提交失败，请重试', icon: 'none' })
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  background: #f5f7fa;
  padding-bottom: env(safe-area-inset-bottom);
}

/* ---- 顶部套餐 hero ---- */
.pkg-hero {
  background: #fff;
  padding: 32rpx 32rpx 24rpx;
  border-bottom: 2rpx solid #f0f0f0;
}

.pkg-hero-main {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16rpx;
}

.pkg-hero-left { flex: 1; }

.pkg-hero-name {
  display: block;
  font-size: 38rpx;
  font-weight: bold;
  color: #222;
  margin-bottom: 10rpx;
}
.pkg-team-tag {
  display: inline-block;
  font-size: 22rpx;
  font-weight: 600;
  color: #7c3aed;
  background: #ede9fe;
  padding: 4rpx 16rpx;
  border-radius: 20rpx;
  margin-bottom: 10rpx;
}

.pkg-hero-desc {
  display: block;
  font-size: 28rpx;
  color: #888;
  margin-bottom: 14rpx;
  line-height: 1.6;
}

.pkg-features {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
}

.feature-tag {
  background: #fff0eb;
  color: #FF6B35;
  font-size: 22rpx;
  padding: 6rpx 16rpx;
  border-radius: 8rpx;
}

.pkg-hero-price-wrap {
  display: flex;
  align-items: flex-end;
  gap: 2rpx;
  flex-shrink: 0;
}

.pkg-hero-price {
  font-size: 56rpx;
  font-weight: bold;
  color: #FF6B35;
  line-height: 1;
}

.pkg-hero-unit {
  font-size: 24rpx;
  color: #999;
  padding-bottom: 8rpx;
}

/* ---- 卡片通用 ---- */
.section-card {
  background: #fff;
  margin: 20rpx 24rpx 0;
  border-radius: 20rpx;
  padding: 24rpx 28rpx 8rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.05);
}

.section-label {
  display: flex;
  align-items: center;
  gap: 10rpx;
  margin-bottom: 4rpx;
  padding-bottom: 16rpx;
  border-bottom: 2rpx solid #f5f5f5;
}

.label-icon { font-size: 28rpx; }
.label-text { font-size: 30rpx; font-weight: bold; color: #222; }

/* ---- 信息行 ---- */
.info-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 22rpx 0;
  border-bottom: 2rpx solid #f9f9f9;
}

.info-row:last-child { border-bottom: none; }

.info-key {
  font-size: 28rpx;
  color: #555;
  width: 170rpx;
  flex-shrink: 0;
}

.required-key::before { content: '* '; color: #f5222d; }

.info-val {
  font-size: 28rpx;
  color: #222;
  text-align: right;
  flex: 1;
}

.info-val.placeholder { color: #bbb; }

.info-input {
  flex: 1;
  text-align: right;
  font-size: 28rpx;
  color: #222;
  background: transparent;
}

.input-ph { color: #bbb; font-size: 28rpx; }

/* 时间选择 */
.time-val-wrap {
  display: flex;
  align-items: center;
  gap: 6rpx;
  flex: 1;
  justify-content: flex-end;
}

.arrow-icon { font-size: 30rpx; color: #ccc; }

/* 被照护人 */
.caree-row { align-items: center; }

.caree-val-wrap {
  display: flex;
  align-items: center;
  gap: 8rpx;
  flex: 1;
  justify-content: flex-end;
}

.caree-selected { display: flex; align-items: center; gap: 10rpx; }
.caree-name { font-size: 28rpx; color: #222; font-weight: 500; }

.caree-relation {
  background: #fff0eb;
  color: #FF6B35;
  font-size: 22rpx;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
}

/* ---- 费用卡片 ---- */
.fee-card {
  background: #fff;
  margin: 20rpx 24rpx 0;
  border-radius: 20rpx;
  padding: 22rpx 28rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.05);
}

.fee-inline {
  display: flex;
  align-items: center;
  gap: 16rpx;
  margin-bottom: 12rpx;
  flex-wrap: wrap;
}

.fee-inline-item { font-size: 26rpx; color: #666; }
.fee-sep { font-size: 24rpx; color: #ddd; }
.fee-em { color: #333; font-weight: 500; }
.fee-total-inline { font-size: 34rpx; font-weight: bold; color: #FF6B35; }

.fee-notice {
  display: block;
  font-size: 24rpx;
  color: #bbb;
}

/* ---- 协议勾选行 ---- */
.agreement-bar {
  background: #fff;
  padding: 16rpx 32rpx;
  display: flex;
  align-items: center;
  margin-top: 24rpx;
  border-top: 2rpx solid #f0f0f0;
}

.agreement-check-wrap {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.checkbox {
  width: 36rpx;
  height: 36rpx;
  border-radius: 8rpx;
  border: 2rpx solid #ccc;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: all 0.2s;
}

.checkbox.checked {
  background: #FF6B35;
  border-color: #FF6B35;
}

.check-icon {
  font-size: 22rpx;
  color: #fff;
  font-weight: bold;
  line-height: 1;
}

.agreement-text {
  font-size: 24rpx;
  color: #666;
}

.agreement-link {
  font-size: 24rpx;
  color: #FF6B35;
  text-decoration: underline;
}

/* ---- 底部操作栏 ---- */
.bottom-bar {
  background: #fff;
  padding: 24rpx 32rpx;
  padding-bottom: 40rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.total-wrap { display: flex; align-items: baseline; gap: 8rpx; }
.bottom-label { font-size: 26rpx; color: #666; }
.bottom-price { font-size: 44rpx; font-weight: bold; color: #FF6B35; }

.btn-submit {
  background: linear-gradient(135deg, #FF6B35, #e85d2a);
  color: #fff;
  font-size: 32rpx;
  font-weight: bold;
  padding: 24rpx 60rpx;
  border-radius: 12rpx;
  letter-spacing: 2rpx;
}

.btn-submit.disabled { opacity: 0.6; }

/* ---- 被照护人选择弹窗 ---- */
.modal-mask {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: flex-end;
  z-index: 999;
}

.modal-box {
  width: 100%;
  background: #fff;
  border-radius: 32rpx 32rpx 0 0;
  max-height: 70vh;
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 28rpx 32rpx 16rpx;
  border-bottom: 2rpx solid #f5f5f5;
}

.modal-title { font-size: 32rpx; font-weight: bold; color: #222; }
.modal-close { font-size: 34rpx; color: #bbb; padding: 8rpx; }

.modal-body { flex: 1; padding: 8rpx 0; overflow-y: auto; }

.member-option {
  border-bottom: 2rpx solid #f9f9f9;
  position: relative;
  overflow: hidden;
}

.member-option.active { background: #fff8f5; }

.opt-default-badge {
  position: absolute;
  top: 0; left: 0;
  background: #FF6B35;
  color: #fff;
  font-size: 18rpx;
  padding: 4rpx 12rpx;
  border-radius: 0 0 14rpx 0;
  z-index: 1;
}

.member-opt-main {
  display: flex;
  align-items: center;
  padding: 20rpx 28rpx 10rpx;
  gap: 16rpx;
}

.member-opt-avatar {
  width: 64rpx; height: 64rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #FF6B35, #ff8c5a);
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}

.opt-avatar-text { font-size: 26rpx; color: #fff; font-weight: bold; }
.member-opt-info { flex: 1; }
.opt-name-row { display: flex; align-items: center; gap: 10rpx; margin-bottom: 4rpx; }
.opt-name { font-size: 28rpx; font-weight: 500; color: #222; }

.opt-relation {
  background: #fff0eb; color: #FF6B35;
  font-size: 18rpx; padding: 3rpx 10rpx; border-radius: 6rpx;
}

.opt-phone { font-size: 22rpx; color: #999; }
.opt-check { font-size: 32rpx; color: #FF6B35; font-weight: bold; }

.member-opt-actions {
  display: flex;
  gap: 14rpx;
  padding: 0 28rpx 16rpx;
  justify-content: flex-end;
}

.opt-action-btn { padding: 8rpx 20rpx; border-radius: 18rpx; font-size: 22rpx; }
.opt-edit { background: #f5f5f5; color: #555; }
.opt-set-default { background: #fff0eb; color: #FF6B35; border: 2rpx solid #FF6B35; }

.add-member-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10rpx;
  padding: 28rpx;
  color: #FF6B35;
}

.add-icon { font-size: 28rpx; font-weight: bold; }
.add-text { font-size: 26rpx; }

/* ---- 使用服务协议弹窗 ---- */
.agreement-modal {
  width: 100%;
  background: #fff;
  border-radius: 32rpx 32rpx 0 0;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
}

.agreement-body {
  flex: 1;
  padding: 24rpx 32rpx;
  overflow-y: auto;
}

.agreement-section-title {
  display: block;
  font-size: 28rpx;
  font-weight: bold;
  color: #222;
  margin-top: 28rpx;
  margin-bottom: 12rpx;
}

.agreement-content {
  display: block;
  font-size: 26rpx;
  color: #555;
  line-height: 1.8;
  white-space: pre-wrap;
}

.agreement-footer {
  padding: 20rpx 32rpx;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  border-top: 2rpx solid #f5f5f5;
}

.btn-agree {
  background: linear-gradient(135deg, #FF6B35, #e85d2a);
  color: #fff;
  font-size: 32rpx;
  font-weight: bold;
  text-align: center;
  padding: 26rpx;
  border-radius: 12rpx;
  letter-spacing: 2rpx;
}
</style>
