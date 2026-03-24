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

const loginForm = ref({ username: '', password: '' })
const isLoading = ref(false)

/**
 * 登录逻辑：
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
