<template>
  <view class="login-container">
    <!-- 顶部品牌区域 -->
    <view class="brand-area">
      <view class="logo-circle">
        <text class="logo-text">CD</text>
      </view>
      <text class="app-name">邦家优护</text>
      <text class="app-slogan">智能陪护 · 高效管理</text>
    </view>

    <!-- 登录表单 -->
    <view class="form-area">
      <!-- 登录方式切换 -->
      <view class="login-method-toggle">
        <view 
          class="toggle-item" 
          :class="{ active: loginMethod === 'wechat' }"
          @click="loginMethod = 'wechat'"
        >
          微信登录
        </view>
        <view 
          class="toggle-item" 
          :class="{ active: loginMethod === 'password' }"
          @click="loginMethod = 'password'"
        >
          账号密码登录
        </view>
      </view>

      <!-- 微信登录按钮 -->
      <view v-if="loginMethod === 'wechat'" class="wechat-login-area">
        <button class="wechat-login-btn" @click="handleWechatLogin" :loading="isLoading">
          <image class="wechat-icon" src="/static/images/wechat.png" mode="widthFix" />
          <text class="wechat-text">微信登录</text>
        </button>
      </view>

      <!-- 账号密码登录表单 -->
      <view v-else class="password-login-area">
        <view class="input-group">
          <text class="input-label">账号</text>
          <input
            v-model="loginForm.username"
            class="form-input"
            placeholder="请输入手机号或工号"
            type="text"
          />
        </view>
        <view class="input-group">
          <text class="input-label">密码</text>
          <input
            v-model="loginForm.password"
            class="form-input"
            placeholder="请输入密码"
            type="password"
          />
        </view>

        <button class="login-btn" @click="handleLogin" :loading="isLoading">
          登 录
        </button>
      </view>

      <!-- 平台身份说明 -->
      <view class="role-hint">
        <text class="hint-text">
          系统将根据您的账号自动识别身份（护理员/项目经理/质检经理）
        </text>
      </view>
    </view>

    <!-- 底部 -->
    <view class="footer">
      <text class="footer-text">© 2026 邦家优护 · All Rights Reserved</text>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { post } from '../../utils/request.js'

// #ifdef MP-WEIXIN
const loginMethod = ref('wechat') // 小程序微信登录
// #endif
// #ifdef H5
const loginMethod = ref('password') // H5账号密码登录
// #endif

const loginForm = ref({ username: '', password: '' })
const isLoading = ref(false)

/**
 * 微信登录逻辑
 * 1. 调用微信登录接口获取code
 * 2. 调用后端微信登录接口
 */
const handleWechatLogin = async () => {

// #ifdef H5
uni.showToast({ title: '请在小程序里打开', icon: 'none', duration: 2000 })
return;
// #endif


  isLoading.value = true

  try {
    // 调用微信登录获取code
    uni.login({
      provider: 'weixin',
      success: async (loginRes) => {
        if (loginRes.code) {
          // 这里简化处理，实际项目中可能需要获取encryptedData和iv
          const code = loginRes.code
          const encryptedData = '' // 实际项目中需要通过getUserInfo获取
          const iv = '' // 实际项目中需要通过getUserInfo获取

          // 调用后端微信登录接口
          const res = await post('/api/care/auth/wx', { code, encryptedData, iv }, { showLoading: false, showError: false })

          if (res && res.token && res.user) {
            // 持久化登录状态
            uni.setStorageSync('token', res.token)
            uni.setStorageSync('userInfo', JSON.stringify(res.user))

            // 核心逻辑：根据角色自动路由到不同工作台
            const role = res.user.role?.toUpperCase()
            navigateByRole(role)
          } else {
            uni.showToast({ title: (res && res.message) || '微信登录失败', icon: 'none', duration: 2000 })
          }
        } else {
          uni.showToast({ title: '获取微信code失败', icon: 'none', duration: 2000 })
        }
      },
      fail: (err) => {
        uni.showToast({ title: '微信登录失败', icon: 'none', duration: 2000 })
        console.error('微信登录失败:', err)
      }
    })
  } catch (err) {
    // err 可能是 response 对象（非200）或 Error 对象（网络异常）
    const msg = err?.data?.message || err?.message || '登录失败，请稍后重试'
    uni.showToast({ title: msg, icon: 'none', duration: 2000 })
    console.error('微信登录异常:', err)
  } finally {
    isLoading.value = false
  }
}

/**
 * 账号密码登录逻辑：
 * 1. 调用后端登录接口获取 JWT Token 和角色信息
 * 2. 解析角色，动态跳转到不同的工作台
 */
const handleLogin = async () => {
  const { username, password } = loginForm.value
  if (!username || !password) {
    uni.showToast({ title: '请输入账号和密码', icon: 'none' })
    return
  }

  isLoading.value = true

  try {
    const res = await post('/api/care/auth/login', { username, password }, { showLoading: false, showError: false })

    if (res && res.token && res.user) {
      // 持久化登录状态
      uni.setStorageSync('token', res.token)
      uni.setStorageSync('userInfo', JSON.stringify(res.user))

      // 核心逻辑：根据角色自动路由到不同工作台
      const role = res.user.role?.toUpperCase()
      navigateByRole(role)
    } else {
      uni.showToast({ title: (res && res.message) || '登录失败，请检查账号密码', icon: 'none', duration: 2000 })
    }
  } catch (err) {
    // err 可能是 response 对象（非200）或 Error 对象（网络异常）
    const msg = err?.data?.message || err?.message || '登录失败，请稍后重试'
    uni.showToast({ title: msg, icon: 'none', duration: 2000 })
    console.error('登录异常:', err)
  } finally {
    isLoading.value = false
  }
}

/**
 * 多角色动态路由分发
 * 根据后端返回的 role 字段自动跳转到对应的多端工作台
 * 角色值（后端 users.role 字段）：user / nurse / inspector / manager
 */
const navigateByRole = (role) => {
  // 用户端（USER/PATIENT）使用 switchTab 跳转到 tabBar 首页
  const tabBarRoles = ['USER', 'PATIENT']
  const isTabBarRole = tabBarRoles.includes(role)

  const roleRouteMap = {
    'USER': '/pages/patient/index',       // 家属/用户端（tabBar）
    'PATIENT': '/pages/patient/index',    // 兼容旧值（tabBar）
    'NURSE': '/pages/nurse/index',        // 护工端
    'INSPECTOR': '/pages/qc/index',       // 质检员端
    'QC': '/pages/qc/index',             // 兼容旧值
    'MANAGER': '/pages/manager/index',    // 项目经理端
    'ADMIN': '/pages/admin/index'          // 管理员
  }

  const targetPage = roleRouteMap[role] || '/pages/index/index'

  const navigate = isTabBarRole ? uni.switchTab : uni.reLaunch
  navigate({
    url: targetPage,
    success: () => {
      uni.showToast({ title: '登录成功', icon: 'success' })
    }
  })
}
</script>

<style scoped>
.login-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 60rpx 40rpx;
}

.brand-area {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 120rpx;
  margin-bottom: 80rpx;
}

.logo-circle {
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.25);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 20rpx;
}

.logo-text {
  font-size: 48rpx;
  font-weight: bold;
  color: #fff;
}

.app-name {
  font-size: 48rpx;
  font-weight: bold;
  color: #fff;
  margin-bottom: 10rpx;
}

.app-slogan {
  font-size: 26rpx;
  color: rgba(255, 255, 255, 0.8);
}

.form-area {
  width: 100%;
  max-width: 650rpx;
  background: #fff;
  border-radius: 24rpx;
  padding: 50rpx 40rpx;
  box-shadow: 0 20rpx 60rpx rgba(0, 0, 0, 0.15);
}

/* 登录方式切换 */
.login-method-toggle {
  display: flex;
  margin-bottom: 40rpx;
  border-bottom: 2rpx solid #f0f0f0;
}

.toggle-item {
  flex: 1;
  text-align: center;
  padding: 20rpx 0;
  font-size: 28rpx;
  color: #666;
  position: relative;
  cursor: pointer;
}

.toggle-item.active {
  color: #667eea;
  font-weight: 600;
}

.toggle-item.active::after {
  content: '';
  position: absolute;
  bottom: -2rpx;
  left: 0;
  right: 0;
  height: 4rpx;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

/* 微信登录区域 */
.wechat-login-area {
  margin-top: 20rpx;
}

.wechat-login-btn {
  width: 100%;
  height: 92rpx;
  background: #07C160; /* 微信绿色 */
  color: #fff;
  font-size: 32rpx;
  font-weight: 600;
  border-radius: 12rpx;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 92rpx;
}

.wechat-icon {
  width: 60rpx;
  height: 60rpx;
  margin-right: 16rpx;
}

/* 账号密码登录区域 */
.password-login-area {
  margin-top: 20rpx;
}

.input-group {
  margin-bottom: 30rpx;
}

.input-label {
  font-size: 26rpx;
  color: #666;
  margin-bottom: 10rpx;
  display: block;
}

.form-input {
  width: 100%;
  height: 88rpx;
  border: 2rpx solid #e8e8e8;
  border-radius: 12rpx;
  padding: 0 24rpx;
  font-size: 30rpx;
  box-sizing: border-box;
}

.login-btn {
  width: 100%;
  height: 92rpx;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  font-size: 32rpx;
  font-weight: 600;
  border-radius: 12rpx;
  border: none;
  margin-top: 20rpx;
  line-height: 92rpx;
}

.role-hint {
  margin-top: 30rpx;
  text-align: center;
}

.hint-text {
  font-size: 22rpx;
  color: #999;
  line-height: 1.6;
}

.footer {
  margin-top: auto;
  padding-bottom: 40rpx;
}

.footer-text {
  font-size: 22rpx;
  color: rgba(255, 255, 255, 0.6);
}
</style>
