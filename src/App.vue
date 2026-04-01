<script>
export default {
  onLaunch() {
    console.log('邦家优护 App 启动')
    // 检查本地是否有 Token，没有则跳转登录
    const token = uni.getStorageSync('token')
    if (!token) {
      uni.reLaunch({ url: '/pages/login/login' })
    }
  },
  onShow() {
    console.log('App onShow')
  },
  onHide() {
    console.log('App onHide')
  }
}
</script>

<style>
/* 全局样式 */
page {
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Helvetica Neue', sans-serif;
  font-size: 28rpx;
  color: #333;
  background-color: #f5f7fa;
}
</style>
