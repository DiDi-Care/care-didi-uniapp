/**
 * 邦家优护 全局网络请求封装
 * 适配 H5 / 微信小程序 / 原生 APP 三端
 * 统一 JWT Token 鉴权、401 过期自动跳登录
 */

// 根据编译环境自动选取基地址
// H5 开发时走 vite proxy（BASE_URL 为空），小程序/APP 使用 .env 中的 VITE_API_BASE_URL
const BASE_URL = (() => {
  // #ifdef H5
  return import.meta.env.VITE_API_BASE_URL || ''
  // #endif
  // #ifdef MP-WEIXIN || APP-PLUS
  return import.meta.env.VITE_API_BASE_URL || 'https://api.caredidi.com'
  // #endif
})()

/**
 * 统一请求方法 (跨端兼容)
 * @param {object} options - { url, method, data, header, showLoading }
 * @returns {Promise}
 */
export const request = (options = {}) => {
  const { url, method = 'GET', data, header = {}, showLoading = true, showError = true } = options
	let url1 = url
	// #ifdef MP-WEIXIN
	url1 = url1.replace(/^\/api/, '')
	// #endif

  // 加载提示
  if (showLoading) {
    uni.showLoading({ title: '加载中...', mask: true })
  }

  // 注入 JWT Token
  const token = uni.getStorageSync('token')
  const headers = {
    'Content-Type': 'application/json',
    ...header
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  return new Promise((resolve, reject) => {
    uni.request({
      url: BASE_URL + url1,
      method,
      data,
      header: headers,
      timeout: 15000,
      success: (res) => {
        const data = res.data
        const bodyCode = data?.code

        // 后端统一用响应体 code 表示业务状态（HTTP 状态码始终为 200）
        // code 401/403 且当前不是登录接口 → token 过期/无权限，跳登录页
        const isAuthUrl = url.includes('/auth/login')
        if (!isAuthUrl && (bodyCode === 401 || bodyCode === 403)) {
          console.warn(`[request] 401/403 触发跳登录，来源接口: ${url}`, data)
          uni.removeStorageSync('token')
          uni.removeStorageSync('userInfo')
          const msg = bodyCode === 401 ? '登录已过期，请重新登录' : '权限不足，请重新登录'
          uni.showToast({ title: msg, icon: 'none', duration: 1500 })
          setTimeout(() => {
            uni.reLaunch({ url: '/pages/login/login' })
          }, 1500)
          reject(new Error(msg))
          return
        }

        if (res.statusCode === 200) {
          // 业务成功（code 200）或无 code 字段（如登录接口直接返回 token）
          resolve(data)
        } else {
          if (showError) {
            uni.showToast({
              title: data?.message || data?.msg || '请求失败',
              icon: 'none',
              duration: 2000
            })
          }
          reject(res)
        }
      },
      fail: (err) => {
        uni.showToast({ title: '网络连接失败', icon: 'none' })
        reject(err)
      },
      complete: () => {
        if (showLoading) {
          uni.hideLoading()
        }
      }
    })
  })
}

// 快捷方法
export const get = (url, data, options = {}) => request({ url, method: 'GET', data, ...options })
export const post = (url, data, options = {}) => request({ url, method: 'POST', data, ...options })
export const put = (url, data, options = {}) => request({ url, method: 'PUT', data, ...options })
export const patch = (url, data, options = {}) => request({ url, method: 'PATCH', data, ...options })
export const del = (url, data, options = {}) => request({ url, method: 'DELETE', data, ...options })
