/**
 * 邦家优护 全局网络请求封装
 * 适配 H5 / 微信小程序 / 原生 APP 三端
 * 统一 JWT Token 鉴权、401 过期自动跳登录
 */

// 根据编译环境自动选取基地址
const BASE_URL = (() => {
  // #ifdef H5
  return '' // H5 走 vite proxy 即可
  // #endif
  // #ifdef MP-WEIXIN
  return 'https://api.caredidi.com'
  // #endif
  // #ifdef APP-PLUS
  return 'https://api.caredidi.com'
  // #endif
})()

/**
 * 统一请求方法 (跨端兼容)
 * @param {object} options - { url, method, data, header, showLoading }
 * @returns {Promise}
 */
export const request = (options = {}) => {
  const { url, method = 'GET', data, header = {}, showLoading = true, showError = true } = options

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
      url: BASE_URL + url,
      method,
      data,
      header: headers,
      timeout: 15000,
      success: (res) => {
        if (res.statusCode === 200) {
          resolve(res.data)
        } else if (res.statusCode === 401) {
          // Token 过期，清除并跳转登录
          uni.removeStorageSync('token')
          uni.removeStorageSync('userInfo')
          uni.reLaunch({ url: '/pages/login/login' })
          reject(new Error('登录已过期，请重新登录'))
        } else {
          if (showError) {
            uni.showToast({
              title: res.data?.message || '请求失败',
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
