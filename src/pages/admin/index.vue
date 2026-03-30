<template>
  <view class="page">
    <!-- 自定义导航栏 -->
    <view class="custom-navbar" :style="{ paddingTop: statusBarHeight + 'px' }">
      <view class="navbar-inner">
        <view v-if="showBackBtn" class="navbar-back" @click="handleNavBack">
          <view class="back-arrow" />
        </view>
        <view v-else class="navbar-back-placeholder" />
        <text class="navbar-title">{{ navTitle }}</text>
        <view class="navbar-back-placeholder" />
      </view>
    </view>

    <template v-if="currentView === 'main'">
      <scroll-view scroll-y class="main-scroll" :style="{ height: `calc(100vh - ${navBarTotalHeight}px)` }" :show-scrollbar="false" :lower-threshold="120" @scrolltolower="onMainScrollToLower">

        <!-- ========== Tab 1: 首页 Dashboard ========== -->
        <template v-if="activeTab === 'dashboard'">
          <view class="home-header">
            <view class="home-user-row">
              <view class="home-user-left">
                <view class="home-avatar admin-avatar">
                  <text class="home-avatar-text">{{ (userInfo.name || '管理').slice(0, 1) }}</text>
                </view>
                <view class="home-user-info">
                  <text class="home-user-name">{{ userInfo.name || '管理员' }}</text>
                  <text class="home-user-sub">管理后台 · 运营管理中心</text>
                </view>
              </view>
              <view class="home-actions">
                <view class="icon-btn" @click="handleScan">
                  <image src="/static/manager/icon-scan.png" class="action-icon-img" mode="aspectFit" />
                </view>
              </view>
            </view>
          </view>

          <!-- 医院选择 -->
          <view class="hospital-select-row" @click="showHospitalPicker = true">
            <text class="hospital-select-label">机构: {{ selectedHospital ? selectedHospital.name : '全部医院' }}</text>
            <text class="hospital-select-arrow">▾</text>
          </view>

          <!-- 日期筛选器 -->
          <view class="date-filter-wrap">
            <view class="date-mode-tabs">
              <text :class="['date-mode-tab', dateMode === 'DAY' && 'active']" @click="switchDateMode('DAY')">日</text>
              <text :class="['date-mode-tab', dateMode === 'MONTH' && 'active']" @click="switchDateMode('MONTH')">月</text>
              <text :class="['date-mode-tab', dateMode === 'YEAR' && 'active']" @click="switchDateMode('YEAR')">年</text>
            </view>
            <view class="date-nav-row">
              <text v-if="dateMode !== 'MONTH'" class="date-nav-btn" @click="handleDatePrev">‹ 上一{{ dateModeLabel }}</text>
              <view :class="['date-nav-center', dateMode === 'MONTH' && 'date-nav-range']" @click="openDatePicker">
                <text class="date-nav-display">{{ dateDisplay }}</text>
                <text class="date-nav-hint">{{ dateMode === 'MONTH' ? '点击选择日期区间' : '点击切换日期' }}</text>
              </view>
              <text v-if="dateMode !== 'MONTH'" :class="['date-nav-btn', dateNextDisabled && 'disabled']" @click="handleDateNext">下一{{ dateModeLabel }} ›</text>
            </view>
          </view>

          <!-- 概览统计 -->
          <view class="overview-stats-card">
            <view class="overview-grid">
              <view class="overview-item">
                <text class="overview-num">{{ displayMetrics.pendingCount || 0 }}</text>
                <text class="overview-label">待签约数</text>
              </view>
              <view class="overview-item">
                <text class="overview-num">{{ displayMetrics.inServiceCount || 0 }}</text>
                <text class="overview-label">已签约数</text>
              </view>
              <view class="overview-item">
                <text class="overview-num">{{ displayMetrics.completedCount || 0 }}</text>
                <text class="overview-label">出院人数</text>
              </view>
              <view class="overview-item">
                <text class="overview-num orange">{{ formatMoney(displayFinance.uncollected) }}</text>
                <text class="overview-label">未收金额</text>
              </view>
              <view class="overview-item">
                <text class="overview-num orange">{{ formatMoney(displayFinance.collected) }}</text>
                <text class="overview-label">收款总金额</text>
              </view>
              <view class="overview-item">
                <text class="overview-num orange">{{ formatMoney(displayFinance.refunded) }}</text>
                <text class="overview-label">退款总金额</text>
              </view>
            </view>
          </view>

          <!-- 订单状态分布 -->
          <view class="status-dist-card">
            <view class="dist-card-header">
              <text class="dist-card-title">订单状态详情</text>
              <view class="dist-card-more">
                <view class="dot" /><view class="dot" /><view class="dot" />
              </view>
            </view>
            <view class="dist-grid">
              <view class="dist-item" v-for="item in displayStatusDist" :key="item.label" @click="handleDistItemClick(item)">
                <text class="dist-count">{{ item.count }}</text>
                <text class="dist-label">{{ item.label }}</text>
              </view>
            </view>
          </view>

        </template>

        <!-- ========== Tab 2: 工作中心 ========== -->
        <template v-if="activeTab === 'workCenter'">
          <view class="ws-header">
            <text class="ws-title">工作中心</text>
            <text class="ws-subtitle">全部管理模块</text>
          </view>

          <view class="ws-stats-card">
            <text class="ws-stats-title">本月订单总量</text>
            <text class="ws-stats-big-num">{{ displayMetrics.completedCount + displayMetrics.inServiceCount + displayMetrics.pendingCount }}</text>
            <view class="ws-stats-row">
              <view class="ws-stats-item">
                <text class="ws-stats-item-num green">{{ displayMetrics.completedCount }}</text>
                <text class="ws-stats-item-label">已完成</text>
              </view>
              <view class="ws-stats-divider" />
              <view class="ws-stats-item">
                <text class="ws-stats-item-num orange">{{ displayMetrics.pendingCount }}</text>
                <text class="ws-stats-item-label">待分配</text>
              </view>
            </view>
          </view>

          <view class="ws-tools-card">
            <text class="ws-tools-title">订单管理</text>
            <view class="ws-tool-grid">
              <view class="ws-tool" v-for="tool in workCenterModules" :key="tool.key" @click="openSubPage(tool.key)">
                <view class="ws-tool-icon-wrap">
                  <image :src="tool.icon" class="ws-tool-img" mode="aspectFit" />
                </view>
                <text class="ws-tool-label">{{ tool.label }}</text>
              </view>
            </view>
          </view>

          <view class="ws-tools-card" style="margin-top: 16rpx;">
            <text class="ws-tools-title">业务管理</text>
            <view class="ws-tool-grid">
              <view class="ws-tool" v-for="tool in bizModules" :key="tool.key" @click="openSubPage(tool.key)">
                <view class="ws-tool-icon-wrap">
                  <image :src="tool.icon" class="ws-tool-img" mode="aspectFit" />
                </view>
                <text class="ws-tool-label">{{ tool.label }}</text>
              </view>
            </view>
          </view>
        </template>

        <!-- ========== Tab 3: 护工 ========== -->
        <template v-if="activeTab === 'nurses'">
          <view class="nurse-filter-box">
            <view class="nurse-search-wrap">
              <image class="search-icon-img" src="/static/images/icon-search.png" mode="aspectFit" />
              <input class="nurse-search-input" v-model="nurseSearchKey" placeholder="搜索护工姓名/标签" placeholder-class="nurse-search-placeholder" />
              <text v-if="nurseSearchKey" class="nurse-search-clear" @click="nurseSearchKey = ''">✕</text>
            </view>
            <view class="nurse-filter-tabs">
              <text :class="['nurse-filter-tab', nurseStatusFilter === '' && 'active']" @click="nurseStatusFilter = ''">全部</text>
              <text :class="['nurse-filter-tab', nurseStatusFilter === 'IDLE' && 'active']" @click="nurseStatusFilter = 'IDLE'">空闲</text>
              <text :class="['nurse-filter-tab', nurseStatusFilter === 'BUSY' && 'active']" @click="nurseStatusFilter = 'BUSY'">服务中</text>
            </view>
          </view>
          <view v-if="filteredNurses.length === 0" class="empty">暂无护工数据</view>
          <view class="nurse-manage-list">
            <view class="nurse-manage-card" v-for="n in filteredNurses" :key="n.id" @click="openNurseDetail(n)">
              <view class="nurse-avatar-wrap">
                <view class="nurse-avatar-circle">
                  <text class="nurse-avatar-char">{{ (n.name || '护').slice(0, 1) }}</text>
                </view>
                <view :class="['nurse-status-dot', n.status === 'IDLE' ? 'dot-green' : 'dot-orange']" />
              </view>
              <view class="nurse-manage-info">
                <view class="nurse-manage-name-row">
                  <text class="nurse-manage-name">{{ n.name }}</text>
                  <text class="nurse-hospital-tag" v-if="n.hospitalName">{{ n.hospitalName }}</text>
                </view>
                <view class="nurse-manage-meta">
                  <text class="nurse-level-tag">{{ n.type || '护工' }}</text>
                  <view class="nurse-rating-tag">
                    <image class="star-icon" src="/static/manager/order-star.png" mode="aspectFit" />
                    <text class="rating-val">{{ n.rating || 4.8 }}</text>
                  </view>
                  <text class="nurse-meta-sep">|</text>
                  <text class="nurse-meta-text">已完成 {{ n.completedOrders || 0 }} 单</text>
                </view>
                <view class="nurse-skills-row">
                  <text class="skill-chip" v-for="(s, i) in toSkills(n.skills).slice(0, 4)" :key="i">{{ s }}</text>
                </view>
              </view>
              <view class="nurse-manage-right">
                <text :class="['status-badge', n.status === 'IDLE' ? 'badge-green' : 'badge-red']">{{ n.status === 'IDLE' ? '空闲' : '服务中' }}</text>
                <view class="phone-btn" @click.stop="callNurse(n.phone)">
                  <image class="phone-icon" src="/static/manager/icon-phone.png" mode="aspectFit" />
                </view>
              </view>
            </view>
          </view>
        </template>

        <!-- ========== Tab 4: 财务 ========== -->
        <template v-if="activeTab === 'finance'">
          <view class="ws-header">
            <text class="ws-title">财务分析</text>
            <text class="ws-subtitle">收入与交易概览</text>
          </view>

          <view class="finance-overview-cards">
            <view class="finance-ov-card finance-ov-blue">
              <text class="finance-ov-num">¥{{ formatMoney(displayFinance.totalRevenue || displayFinance.collected) }}</text>
              <text class="finance-ov-label">总收入</text>
            </view>
            <view class="finance-ov-card finance-ov-green">
              <text class="finance-ov-num">{{ displayMetrics.completedCount + displayMetrics.inServiceCount }}</text>
              <text class="finance-ov-label">服务量</text>
            </view>
            <view class="finance-ov-card finance-ov-purple">
              <text class="finance-ov-num">¥{{ displayFinance.avgOrderPrice || 300 }}</text>
              <text class="finance-ov-label">订单均价</text>
            </view>
          </view>

          <view class="finance-quick-actions">
            <view class="finance-action-btn" @click="openSubPage('TRANSACTIONS')">
              <image src="/static/manager/tool-finance.png" class="finance-action-icon" mode="aspectFit" />
              <text class="finance-action-text">交易记录</text>
            </view>
            <view class="finance-action-btn" @click="openSubPage('ANALYTICS')">
              <image src="/static/manager/tool-contract.png" class="finance-action-icon" mode="aspectFit" />
              <text class="finance-action-text">数据报表</text>
            </view>
          </view>

          <view class="section-title">最近交易</view>
          <view v-if="transactions.length === 0" class="empty">暂无交易数据</view>
          <view v-for="t in transactions.slice(0, 5)" :key="t.id" class="transaction-card">
            <view class="transaction-left">
              <text class="transaction-title">{{ t.patient || t.title || '服务结算' }}</text>
              <text class="transaction-meta">{{ t.dept || t.type || '护理服务' }} · {{ formatDateTime(t.time || t.createdAt) }}</text>
            </view>
            <text class="transaction-amount">+¥{{ t.amount || 0 }}</text>
          </view>
        </template>

        <!-- ========== Tab 5: 我的 ========== -->
        <template v-if="activeTab === 'mine'">
          <view class="mine-header">
            <view class="mine-user-row">
              <view class="mine-avatar">
                <text class="mine-avatar-text">{{ (userInfo.name || '管理').slice(0, 1) }}</text>
              </view>
              <view class="mine-user-info">
                <text class="mine-user-name">{{ userInfo.name || '管理员' }}</text>
                <text class="mine-user-role">系统管理员 · ADMIN</text>
              </view>
            </view>
          </view>

          <view class="mine-stats-card">
            <view class="mine-stat-item">
              <text class="mine-stat-num">{{ nurses.length }}</text>
              <text class="mine-stat-label">护工总数</text>
            </view>
            <view class="mine-stat-item">
              <text class="mine-stat-num">{{ displayMetrics.completedCount + displayMetrics.inServiceCount }}</text>
              <text class="mine-stat-label">月订单</text>
            </view>
            <view class="mine-stat-item">
              <text class="mine-stat-num">98%</text>
              <text class="mine-stat-label">满意度</text>
            </view>
          </view>

          <view class="mine-tools-card">
            <text class="mine-tools-title">管理工具</text>
            <view class="mine-tools-grid">
              <view class="mine-tool-item" @click="openSubPage('ANALYTICS')">
                <view class="mine-tool-icon blue-bg"><image class="mine-tool-img" src="/static/manager/shortcut-quality.png" mode="aspectFit" /></view>
                <text class="mine-tool-text">数据报表</text>
              </view>
              <view class="mine-tool-item" @click="openSubPage('USER_MGMT')">
                <view class="mine-tool-icon green-bg"><image class="mine-tool-img" src="/static/manager/tool-staff.png" mode="aspectFit" /></view>
                <text class="mine-tool-text">用户管理</text>
              </view>
              <view class="mine-tool-item" @click="openSubPage('SYSTEM_SETTINGS')">
                <view class="mine-tool-icon orange-bg"><image class="mine-tool-img" src="/static/manager/tool-help.png" mode="aspectFit" /></view>
                <text class="mine-tool-text">系统设置</text>
              </view>
              <view class="mine-tool-item" @click="openSubPage('REPORTS')">
                <view class="mine-tool-icon purple-bg"><image class="mine-tool-img" src="/static/manager/tool-contract.png" mode="aspectFit" /></view>
                <text class="mine-tool-text">报表导出</text>
              </view>
            </view>
          </view>

          <view class="mine-settings-card">
            <view class="mine-settings-item" @click="openSubPage('PROFILE_EDIT')">
              <text class="mine-settings-label">个人信息</text>
              <image class="mine-settings-arrow" src="/static/manager/icon-arrow-right.png" mode="aspectFit" />
            </view>
            <view class="mine-settings-item" @click="openSubPage('IDENTITY_AUTH')">
              <text class="mine-settings-label">身份认证</text>
              <image class="mine-settings-arrow" src="/static/manager/icon-arrow-right.png" mode="aspectFit" />
            </view>
            <view class="mine-settings-item mine-settings-logout" @click="logout">
              <text class="mine-logout-text">退出登录</text>
            </view>
          </view>
        </template>

        <view class="bottom-space" />
      </scroll-view>
    </template>

    <!-- ========== 子视图区域 ========== -->
    <template v-else>
      <view class="detail-page">
        <scroll-view scroll-y class="detail-scroll" :style="{ height: `calc(100vh - ${navBarTotalHeight}px)` }" :show-scrollbar="false" :lower-threshold="120" @scrolltolower="onDetailScrollToLower">

          <!-- 订单管理 -->
          <template v-if="currentView === 'ORDER_LIST'">
            <view class="order-filter-box">
              <view class="order-search-bar">
                <view class="order-search-wrap">
                  <image class="search-icon-img" src="/static/images/icon-search.png" mode="aspectFit" />
                  <input v-model="orderSearchKey" class="order-search-input" placeholder="搜索订单号/服务项/姓名/医院" placeholder-class="order-search-placeholder" @input="onOrderSearch" />
                  <text v-if="orderSearchKey" class="order-search-clear" @click="orderSearchKey = ''; onOrderSearch()">✕</text>
                </view>
              </view>
              <view class="order-tabs">
                <view class="order-tab order-tab-pinned" :class="{ 'order-tab-active': orderStatusFilter === 'ALL' }" @click="setOrderStatusFilter('ALL')">全部</view>
                <scroll-view scroll-x class="order-tabs-scroll" @scroll="onOrderTabScroll">
                  <view class="order-tabs-scroll-inner">
                    <view v-for="tab in orderTabs.slice(1)" :key="tab.key" class="order-tab" :class="{ 'order-tab-active': orderStatusFilter === tab.key }" @click="setOrderStatusFilter(tab.key)">{{ tab.label }}</view>
                  </view>
                </scroll-view>
                <image class="order-tab-arrow" :class="{ 'order-tab-arrow-hide': orderTabScrolledEnd }" src="/static/manager/icon-arrow-right.png" mode="aspectFit" />
              </view>
            </view>
            <view v-if="filteredOrders.length === 0 && !orderLoading" class="empty">暂无订单数据</view>
            <view v-for="order in filteredOrders" :key="order.id" class="order-card" :style="{ borderLeftColor: getStatusBorderColor(order.status) }" @click="openOrderDetail(order)">
              <view class="order-card-top">
                <text class="order-card-title">{{ order.serviceName || '护理服务' }}</text>
                <text :class="['order-badge', getOrderStatusClass(order.status)]">{{ mapOrderStatus(order.status) }}</text>
              </view>
              <view class="order-detail-rows">
                <view class="detail-row">
                  <image class="detail-icon-img" src="/static/manager/order-patient.png" mode="aspectFit" />
                  <text class="detail-text">{{ order.patientName || '未知' }}{{ order.patientGender ? ' · ' + order.patientGender : '' }}{{ order.patientAge ? ' · ' + order.patientAge + '岁' : '' }}</text>
                </view>
                <view class="detail-row">
                  <image class="detail-icon-img" src="/static/manager/order-notes.png" mode="aspectFit" />
                  <text class="detail-text-secondary">订单编号：{{ order.orderNo || order.id }}</text>
                </view>
                <view class="detail-row" v-if="order.startDate">
                  <image class="detail-icon-img" src="/static/manager/order-date.png" mode="aspectFit" />
                  <text class="detail-text-secondary">{{ formatOrderDate(order.startDate) }}{{ order.endDate ? ' ~ ' + formatOrderDate(order.endDate) : '' }}</text>
                </view>
                <view class="detail-row" v-if="order.hospitalName || order.hospital || order.departmentName || order.department">
                  <image class="detail-icon-img" src="/static/manager/order-location.png" mode="aspectFit" />
                  <text class="detail-text-muted">{{ order.hospitalName || order.hospital || '' }}{{ (order.departmentName || order.department) ? ' · ' + (order.departmentName || order.department) : '' }}{{ order.bedNumber ? ' · ' + order.bedNumber + '床' : '' }}</text>
                </view>
              </view>
              <view class="order-card-footer">
                <view>
                  <text class="footer-label">订单金额</text>
                  <text class="footer-price">¥{{ order.totalPrice || order.price || 0 }}</text>
                </view>
              </view>
            </view>
            <view class="load-more-tip" v-if="filteredOrders.length > 0">
              <text v-if="orderLoading">加载中...</text>
              <text v-else-if="orderNoMore">— 已加载全部 —</text>
              <text v-else @click="loadMoreOrders">上滑加载更多</text>
            </view>
          </template>

          <!-- 服务日志 -->
          <template v-if="currentView === 'LOGS'">
            <view class="search-wrap"><input v-model="logSearchKey" class="search" placeholder="搜索护工/患者/日志内容" placeholder-class="search-placeholder" @input="onLogSearch" /></view>
            <view v-if="allLogs.length === 0" class="empty">暂无日志数据</view>
            <view v-for="log in filteredLogs" :key="log.id" class="log-card" @click="openLogDetail(log)">
              <view class="log-top">
                <text class="log-name">{{ log.serviceName ? `${log.serviceName} · ` : '' }}{{ log.nurseName || '未分配护工' }}</text>
                <text :class="['tag', log.isAbnormal ? 'pending' : 'done']">{{ log.isAbnormal ? '异常' : '正常' }}</text>
              </view>
              <view class="log-grid">
                <text class="meta">姓名：{{ log.patientName || '-' }}</text>
                <text class="meta">科室：{{ log.departmentName || '-' }}</text>
                <text class="meta">床位：{{ log.bedNumber ? `${log.bedNumber}床` : '-' }}</text>
                <text class="meta">状态：{{ mapLogStatus(log.status) }}</text>
              </view>
              <text class="log-content ellipsis-1">{{ log.content || '暂无内容' }}</text>
              <view class="go-row">
                <text class="go-order">{{ formatDateTime(log.serviceTime) }}</text>
                <text class="go">查看详情 ></text>
              </view>
            </view>
          </template>

          <!-- 费用结算 -->
          <template v-if="currentView === 'SETTLEMENT'">
            <view class="fee-cards" style="margin-bottom: 24rpx;">
              <view class="fee-card fee-card-total">
                <text class="fee-card-num">¥{{ formatMoney(settlementSummary.total) }}</text>
                <text class="fee-card-label">结算总额</text>
              </view>
              <view class="fee-card fee-card-settled">
                <text class="fee-card-num">¥{{ formatMoney(settlementSummary.settled) }}</text>
                <text class="fee-card-label">已结算</text>
              </view>
              <view class="fee-card fee-card-pending">
                <text class="fee-card-num">¥{{ formatMoney(settlementSummary.pending) }}</text>
                <text class="fee-card-label">待结算</text>
              </view>
            </view>
            <view v-if="settlements.length === 0" class="empty">暂无结算数据</view>
            <view v-for="s in settlements" :key="s.id" class="box">
              <view class="box-head-row">
                <text class="box-title" style="margin-bottom:0;">{{ s.patient || s.nurseName || '结算' }}</text>
                <text :class="['order-badge', s.status === 'SETTLED' ? 'status-green' : 'status-orange']">{{ s.status === 'SETTLED' ? '已结算' : '待结算' }}</text>
              </view>
              <view class="sub-detail-rows">
                <view class="sub-detail-row">
                  <text class="sub-detail-label">订单号</text>
                  <text class="sub-detail-value mono">{{ s.orderNo || s.orderId || '-' }}</text>
                </view>
                <view class="sub-detail-row">
                  <text class="sub-detail-label">护工</text>
                  <text class="sub-detail-value">{{ s.nurseName || '-' }}</text>
                </view>
                <view class="sub-detail-row">
                  <text class="sub-detail-label">金额</text>
                  <text class="sub-detail-value" style="color: #f97316; font-weight: 600;">¥{{ s.amount || s.total || 0 }}</text>
                </view>
                <view class="sub-detail-row">
                  <text class="sub-detail-label">时间</text>
                  <text class="sub-detail-value">{{ formatDateTime(s.date || s.settledAt || s.createdAt) }}</text>
                </view>
              </view>
            </view>
          </template>

          <!-- 质检记录 -->
          <template v-if="currentView === 'INSPECTION'">
            <view v-if="inspections.length === 0" class="empty">暂无质检记录</view>
            <view v-for="q in inspections" :key="q.id" class="box">
              <view class="box-head-row">
                <text class="box-title" style="margin-bottom:0;">{{ q.location || q.hospital || '质检巡查' }}</text>
                <text :class="['order-badge', q.result === '合格' || q.score >= 80 ? 'status-green' : 'status-red']">{{ q.result || (q.score >= 80 ? '合格' : '需整改') }}</text>
              </view>
              <view class="sub-detail-rows">
                <view class="sub-detail-row">
                  <text class="sub-detail-label">检查人</text>
                  <text class="sub-detail-value">{{ q.inspector || q.inspectorName || '-' }}</text>
                </view>
                <view class="sub-detail-row">
                  <text class="sub-detail-label">护工</text>
                  <text class="sub-detail-value">{{ q.nurseName || '-' }}</text>
                </view>
                <view class="sub-detail-row" v-if="q.score">
                  <text class="sub-detail-label">评分</text>
                  <text class="sub-detail-value" :style="{ color: q.score >= 80 ? '#22c55e' : '#ef4444', fontWeight: '600' }">{{ q.score }}分</text>
                </view>
                <view class="sub-detail-row">
                  <text class="sub-detail-label">日期</text>
                  <text class="sub-detail-value">{{ formatDate(q.date || q.createdAt) }}</text>
                </view>
              </view>
            </view>
          </template>

          <!-- 请假记录 -->
          <template v-if="currentView === 'LEAVE_RECORD'">
            <view v-if="leaveRequests.length === 0" class="empty">暂无请假申请</view>
            <view class="box" v-for="l in leaveRequests" :key="l.id">
              <view class="box-head-row">
                <text class="box-title" style="margin-bottom:0;">{{ l.nurseName || l.applicant || '护工' }}</text>
                <text :class="['order-badge', l.status === 'PENDING' ? 'status-orange' : l.status === 'APPROVED' ? 'status-green' : 'status-red']">{{ l.status === 'PENDING' ? '待审批' : l.status === 'APPROVED' ? '已批准' : '已拒绝' }}</text>
              </view>
              <view class="sub-detail-rows">
                <view class="sub-detail-row">
                  <text class="sub-detail-label">类型</text>
                  <text class="sub-detail-value">{{ l.leaveType || l.type || '事假' }}</text>
                </view>
                <view class="sub-detail-row">
                  <text class="sub-detail-label">时间</text>
                  <text class="sub-detail-value">{{ formatDate(l.startDate || l.date) }} ~ {{ formatDate(l.endDate || l.date) }}</text>
                </view>
                <view class="sub-detail-row" v-if="l.reason">
                  <text class="sub-detail-label">原因</text>
                  <text class="sub-detail-value">{{ l.reason }}</text>
                </view>
              </view>
              <view class="sub-btn-row" v-if="l.status === 'PENDING'">
                <view class="btn reject" style="margin-top:0;" @click="handleLeaveApproval(l, 'REJECTED')">拒绝</view>
                <view class="btn pass" style="margin-top:0;" @click="handleLeaveApproval(l, 'APPROVED')">批准</view>
              </view>
            </view>
          </template>

          <!-- 知情同意 -->
          <template v-if="currentView === 'CONSENT'">
            <view v-if="consents.length === 0" class="empty">暂无协议数据</view>
            <view class="box" v-for="c in consents" :key="c.id">
              <view class="box-head-row">
                <text class="box-title" style="margin-bottom:0;">{{ c.type || '服务协议' }}</text>
                <text :class="['order-badge', c.status === '已签署' ? 'status-green' : 'status-orange']">{{ c.status || '待签署' }}</text>
              </view>
              <view class="sub-detail-rows">
                <view class="sub-detail-row">
                  <text class="sub-detail-label">签署人</text>
                  <text class="sub-detail-value">{{ c.signer || c.patientName || '-' }}</text>
                </view>
                <view class="sub-detail-row">
                  <text class="sub-detail-label">医院科室</text>
                  <text class="sub-detail-value">{{ c.hospital || '-' }}{{ c.dept ? ' · ' + c.dept : '' }}</text>
                </view>
                <view class="sub-detail-row">
                  <text class="sub-detail-label">签署时间</text>
                  <text class="sub-detail-value">{{ formatDateTime(c.time || c.createdAt) }}</text>
                </view>
              </view>
            </view>
          </template>

          <!-- 班组管理 -->
          <template v-if="currentView === 'TEAM_MANAGE'">
            <!-- 创建班组按钮 -->
            <view class="box" style="padding:16rpx 24rpx;" @click="showCreateTeam = true">
              <view class="box-head-row" style="margin-bottom:0;justify-content:center;">
                <text class="sub-detail-value" style="color:#7c3aed;font-weight:700;">+ 创建新班组</text>
              </view>
            </view>

            <view v-if="adminTeams.length === 0 && !showCreateTeam" class="empty">暂无班组数据</view>

            <!-- 创建班组表单 -->
            <view class="box" v-if="showCreateTeam">
              <text class="box-title">创建班组</text>
              <view class="form-rows">
                <view class="form-row-item">
                  <text class="form-row-label">班组名称 *</text>
                  <input class="form-row-input" v-model="newTeam.teamName" placeholder="如：内科A组" />
                </view>
                <view class="form-row-item">
                  <text class="form-row-label">所属医院</text>
                  <picker :range="hospitalNames" @change="onTeamHospitalChange">
                    <view class="form-row-input picker-display">{{ newTeam.hospitalName || '请选择医院' }}</view>
                  </picker>
                </view>
                <view class="form-row-item">
                  <text class="form-row-label">科室</text>
                  <input class="form-row-input" v-model="newTeam.departmentName" placeholder="如：内科" />
                </view>
                <view class="form-row-item">
                  <text class="form-row-label">排班模式</text>
                  <view class="shift-pattern-row">
                    <view :class="['sp-btn', newTeam.shiftPattern === 'TWO_SHIFT' ? 'sp-active' : '']" @click="newTeam.shiftPattern = 'TWO_SHIFT'"><text class="sp-text">两班制</text></view>
                    <view :class="['sp-btn', newTeam.shiftPattern === 'THREE_SHIFT' ? 'sp-active' : '']" @click="newTeam.shiftPattern = 'THREE_SHIFT'"><text class="sp-text">三班制</text></view>
                  </view>
                </view>
                <view class="form-row-item">
                  <text class="form-row-label">最大患者数</text>
                  <input class="form-row-input" v-model="newTeam.maxPatients" type="number" placeholder="20" />
                </view>
                <view class="form-row-item">
                  <text class="form-row-label">班组长</text>
                  <picker :range="nurseNames" @change="onTeamLeaderChange">
                    <view class="form-row-input picker-display">{{ newTeam.teamLeaderName || '请选择班组长' }}</view>
                  </picker>
                </view>
                <view class="form-row-item">
                  <text class="form-row-label">班组成员</text>
                  <view class="member-chips">
                    <view v-for="m in newTeamMembers" :key="m.id" class="member-chip">
                      <text class="member-chip-text">{{ m.name }}</text>
                      <text class="member-chip-remove" @click="removeNewTeamMember(m.id)">✕</text>
                    </view>
                    <view class="member-chip add-chip" @click="showAddMemberPicker = true"><text class="member-chip-text">+ 添加</text></view>
                  </view>
                </view>
              </view>
              <view class="form-btn-row">
                <view class="form-btn-cancel" @click="showCreateTeam = false"><text class="form-btn-text">取消</text></view>
                <view class="form-btn-submit" @click="handleCreateTeam"><text class="form-btn-text" style="color:#fff;">{{ creatingTeam ? '创建中...' : '确认创建' }}</text></view>
              </view>
            </view>

            <!-- 添加成员选择弹窗 -->
            <view v-if="showAddMemberPicker" class="popup-mask-simple" @click="showAddMemberPicker = false">
              <view class="popup-sheet-simple" @click.stop>
                <text class="box-title">选择护工</text>
                <scroll-view scroll-y style="max-height:50vh;">
                  <view v-for="n in allNursesForTeam" :key="n.id" class="member-pick-item" @click="addNewTeamMember(n)">
                    <text class="member-pick-name">{{ n.name }}</text>
                    <text class="member-pick-meta">{{ n.phone }} · {{ n.hospitalName || '' }}</text>
                  </view>
                  <view v-if="allNursesForTeam.length === 0" class="empty">暂无可添加的护工</view>
                </scroll-view>
              </view>
            </view>

            <!-- 班组列表 -->
            <view class="box" v-for="t in adminTeams" :key="t.id">
              <view class="box-head-row">
                <text class="box-title" style="margin-bottom:0;">{{ t.teamName }}</text>
                <text class="order-badge status-green">{{ t.status === 'ACTIVE' ? '运行中' : '已解散' }}</text>
              </view>
              <view class="sub-detail-rows">
                <view class="sub-detail-row">
                  <text class="sub-detail-label">医院科室</text>
                  <text class="sub-detail-value">{{ t.hospitalName || '-' }} · {{ t.departmentName || '-' }}</text>
                </view>
                <view class="sub-detail-row">
                  <text class="sub-detail-label">班组长</text>
                  <text class="sub-detail-value">{{ t.teamLeaderName || '-' }}</text>
                </view>
                <view class="sub-detail-row">
                  <text class="sub-detail-label">成员/患者</text>
                  <text class="sub-detail-value">{{ t.memberCount || 0 }}人 / 服务{{ t.currentPatientCount || 0 }}患者</text>
                </view>
                <view class="sub-detail-row">
                  <text class="sub-detail-label">排班模式</text>
                  <text class="sub-detail-value">{{ t.shiftPattern === 'THREE_SHIFT' ? '三班制' : '两班制' }}</text>
                </view>
              </view>
            </view>
          </template>

          <!-- 订单详情 -->
          <template v-if="currentView === 'orderDetail' && selectedOrder">
            <view class="box">
              <view class="box-head-row">
                <text class="box-title">订单信息</text>
                <text :class="['order-badge', getOrderStatusClass(selectedOrder.status)]">{{ mapOrderStatus(selectedOrder.status) }}</text>
              </view>
              <view class="box-head-row" style="margin-top: 8rpx;">
                <text class="box-order-no">{{ selectedOrder.orderNo || selectedOrder.id }}</text>
                <text class="footer-price" style="font-size: 28rpx;">¥{{ selectedOrder.totalPrice || selectedOrder.price || 0 }}</text>
              </view>
              <view class="detail-grid">
                <text class="meta">服务：{{ selectedOrder.serviceName || '护理服务' }}</text>
                <text class="meta">姓名：{{ selectedOrder.patientName || '-' }}</text>
                <text class="meta">性别：{{ selectedOrder.patientGender || '-' }}</text>
                <text class="meta">年龄：{{ selectedOrder.patientAge || '-' }}</text>
                <text class="meta">医院：{{ selectedOrder.hospitalName || '-' }}</text>
                <text class="meta">科室：{{ selectedOrder.departmentName || '-' }}</text>
                <text class="meta">床位：{{ selectedOrder.bedNumber ? `${selectedOrder.bedNumber}床` : '-' }}</text>
                <text class="meta">护工：{{ selectedOrder.nurseName || '-' }}</text>
              </view>
              <view v-if="selectedOrder.startDate" style="margin-top: 12rpx;">
                <text class="meta">服务时间：{{ formatOrderDate(selectedOrder.startDate) }}{{ selectedOrder.endDate ? ' ~ ' + formatOrderDate(selectedOrder.endDate) : '' }}</text>
              </view>
            </view>
            <view class="box">
              <view class="box-head-row">
                <text class="box-title">护理日志</text>
                <text class="meta">共 {{ orderDetailLogs.length }} 条</text>
              </view>
              <view v-if="orderDetailLogsLoading" class="empty" style="margin:0;">加载中...</view>
              <view v-else-if="orderDetailLogs.length === 0" class="empty" style="margin:0;">暂无护理日志</view>
              <view v-for="log in orderDetailLogs" :key="log.id" class="log-box" :class="log.isAbnormal ? 'log-box-abnormal' : ''" @click="openLogDetail(log)">
                <view class="log-box-head">
                  <text class="log-box-title">{{ formatDateTime(log.serviceTime) }}</text>
                  <text :class="['log-task-tag', log.status === 'REJECTED' ? 'log-task-tag-abnormal' : log.status === 'APPROVED' ? 'log-task-tag-approved' : '']">{{ mapLogStatus(log.status) }}</text>
                </view>
                <text class="log-content ellipsis-1">{{ log.content || '暂无内容' }}</text>
              </view>
            </view>
          </template>

          <!-- 日志详情 -->
          <template v-if="currentView === 'logDetail' && selectedLog">
            <view class="box">
              <view class="box-head-row">
                <text class="box-title">订单信息</text>
                <text class="box-order-no">{{ selectedLog.orderNo || '-' }}</text>
              </view>
              <view class="detail-grid">
                <text class="meta">姓名：{{ selectedLog.patientName || '-' }}</text>
                <text class="meta">性别：{{ selectedLog.patientGender || '-' }}</text>
                <text class="meta">年龄：{{ selectedLog.patientAge || '-' }}</text>
                <text class="meta">医院：{{ selectedLog.hospitalName || '-' }}</text>
                <text class="meta">科室：{{ selectedLog.departmentName || '-' }}</text>
                <text class="meta">床位：{{ selectedLog.bedNumber ? `${selectedLog.bedNumber}床` : '-' }}</text>
              </view>
            </view>
            <view class="box">
              <view class="box-head-row">
                <text class="box-title">护理日志</text>
                <text class="box-nurse-name clickable" @click="openNurseFromLog(selectedLog)">{{ selectedLog.nurseName }} ></text>
              </view>
              <view class="log-box" :class="selectedLog.isAbnormal ? 'log-box-abnormal' : ''">
                <view class="log-box-head">
                  <text class="log-box-title">{{ formatDateTime(selectedLog.serviceTime) }}</text>
                  <view class="log-box-tags">
                    <text :class="['log-task-tag', selectedLog.status === 'REJECTED' ? 'log-task-tag-abnormal' : selectedLog.status === 'APPROVED' ? 'log-task-tag-approved' : 'log-task-tag-pending']">{{ mapLogStatus(selectedLog.status) }}</text>
                    <text :class="['log-task-tag', selectedLog.isAbnormal ? 'log-task-tag-abnormal' : '']">{{ selectedLog.careItems || '日常护理' }}</text>
                  </view>
                </view>
                <text class="log-content">{{ selectedLog.content || '暂无内容' }}</text>
              </view>
            </view>
          </template>

          <!-- 护工详情 -->
          <template v-if="currentView === 'nurseDetail' && selectedNurse">
            <view class="profile-card">
              <view class="profile-banner admin-banner" />
              <view class="profile-body">
                <view class="profile-avatar-lg">
                  <text class="profile-avatar-char">{{ selectedNurse.name ? selectedNurse.name[0] : '护' }}</text>
                </view>
                <text class="profile-name">{{ selectedNurse.name }}</text>
                <text class="profile-id">{{ selectedNurse.id || '-' }} | {{ selectedNurse.phone || '-' }}</text>
                <view class="profile-stats-row">
                  <view class="profile-stat-item">
                    <text class="profile-stat-num">{{ selectedNurse.rating || 4.8 }}</text>
                    <text class="profile-stat-label">评分</text>
                  </view>
                  <view class="profile-stat-item">
                    <text class="profile-stat-num">{{ selectedNurse.ordersCompleted || selectedNurse.completedOrders || 0 }}</text>
                    <text class="profile-stat-label">服务单</text>
                  </view>
                  <view class="profile-stat-item">
                    <text :class="['profile-stat-num', selectedNurse.status === 'IDLE' ? 'green' : 'red']">{{ selectedNurse.status === 'IDLE' ? '空闲' : '服务中' }}</text>
                    <text class="profile-stat-label">状态</text>
                  </view>
                </view>
              </view>
            </view>
            <view class="section-box" v-if="toSkills(selectedNurse.skills).length > 0">
              <text class="section-label">技能标签</text>
              <view class="skills-wrap">
                <text class="skill-chip" v-for="(skill, i) in toSkills(selectedNurse.skills)" :key="i">{{ skill }}</text>
              </view>
            </view>
            <view class="section-box" v-if="selectedNurse.phone">
              <view class="btn wide" @click="callNurse(selectedNurse.phone)">拨打电话</view>
            </view>
            <view class="section-box">
              <text class="section-label">历史订单服务审查</text>
              <view v-if="nurseHistoryOrders.length === 0" class="empty" style="margin: 0;">暂无历史订单</view>
              <view v-else class="history-order-list">
                <view class="history-order-item" v-for="order in nurseHistoryOrders" :key="order.id">
                  <view class="history-order-left">
                    <text class="history-service-name">{{ order.serviceName || '护理服务' }}</text>
                    <text class="history-meta-text">{{ order.patientName || '未知患者' }}{{ order.patientGender ? ' · ' + order.patientGender : '' }}</text>
                    <text class="history-meta-text">{{ formatOrderDate(order.startDate) }}{{ order.endDate ? ' ~ ' + formatOrderDate(order.endDate) : '' }}</text>
                  </view>
                  <text :class="['order-badge', getOrderStatusClass(order.status)]">{{ mapOrderStatus(order.status) }}</text>
                </view>
              </view>
            </view>
          </template>

          <!-- 交易记录 -->
          <template v-if="currentView === 'TRANSACTIONS'">
            <view v-if="transactions.length === 0" class="empty">暂无交易数据</view>
            <view v-for="t in transactions" :key="t.id" class="box">
              <view class="box-head-row">
                <text class="box-title" style="margin-bottom:0;">{{ t.patient || t.title || '服务结算' }}</text>
                <text class="footer-price" style="font-size: 28rpx;">¥{{ t.amount || 0 }}</text>
              </view>
              <view class="sub-detail-rows">
                <view class="sub-detail-row">
                  <text class="sub-detail-label">科室</text>
                  <text class="sub-detail-value">{{ t.dept || t.type || '-' }}</text>
                </view>
                <view class="sub-detail-row">
                  <text class="sub-detail-label">支付方式</text>
                  <text class="sub-detail-value">{{ t.method || t.payMethod || '微信' }}</text>
                </view>
                <view class="sub-detail-row">
                  <text class="sub-detail-label">时间</text>
                  <text class="sub-detail-value">{{ formatDateTime(t.time || t.createdAt) }}</text>
                </view>
              </view>
            </view>
          </template>

          <!-- 数据报表 -->
          <template v-if="currentView === 'ANALYTICS'">
            <view class="analytics-card analytics-blue">
              <text class="analytics-card-title">服务量统计</text>
              <view class="analytics-row">
                <view class="analytics-item">
                  <text class="analytics-num">{{ displayMetrics.completedCount + displayMetrics.inServiceCount + displayMetrics.pendingCount }}</text>
                  <text class="analytics-label">总服务量</text>
                </view>
                <view class="analytics-item">
                  <text class="analytics-num">{{ displayMetrics.completedCount }}</text>
                  <text class="analytics-label">已完成</text>
                </view>
                <view class="analytics-item">
                  <text class="analytics-num">{{ displayMetrics.inServiceCount }}</text>
                  <text class="analytics-label">服务中</text>
                </view>
              </view>
            </view>
            <view class="analytics-card analytics-green">
              <text class="analytics-card-title">收入统计</text>
              <view class="analytics-row">
                <view class="analytics-item">
                  <text class="analytics-num">¥{{ formatMoney(displayFinance.totalRevenue || displayFinance.collected) }}</text>
                  <text class="analytics-label">总收入</text>
                </view>
                <view class="analytics-item">
                  <text class="analytics-num">¥{{ displayFinance.avgOrderPrice || 300 }}</text>
                  <text class="analytics-label">订单均价</text>
                </view>
              </view>
            </view>
            <view class="analytics-card analytics-orange">
              <text class="analytics-card-title">出院统计</text>
              <view class="analytics-row">
                <view class="analytics-item">
                  <text class="analytics-num">{{ displayMetrics.completedCount }}</text>
                  <text class="analytics-label">本期出院</text>
                </view>
              </view>
            </view>
          </template>

          <!-- 报表导出 -->
          <template v-if="currentView === 'REPORTS'">
            <view class="box">
              <text class="box-title">报表导出</text>
              <view class="report-btn-list">
                <view class="btn wide">导出月度运营台账 ZIP</view>
                <view class="btn wide">导出护工绩效 Excel</view>
                <view class="btn wide">导出财务报表 PDF</view>
              </view>
            </view>
          </template>

          <!-- 用户管理 -->
          <template v-if="currentView === 'USER_MGMT'">
            <view class="section-title">患者/用户列表</view>
            <view v-if="orders.length === 0" class="empty">暂无用户数据</view>
            <view v-for="order in uniquePatients" :key="order.patientName" class="box">
              <view class="box-head-row">
                <view style="display:flex;align-items:center;gap:16rpx;">
                  <view class="nurse-avatar-circle" style="width:72rpx;height:72rpx;background:linear-gradient(135deg,#1e3c72,#2a5298);">
                    <text class="nurse-avatar-char" style="font-size:28rpx;">{{ (order.patientName || '用').slice(0, 1) }}</text>
                  </view>
                  <view>
                    <text class="box-title" style="margin-bottom:0;">{{ order.patientName || '未知' }}</text>
                    <text class="meta" style="margin-top:2rpx;">{{ order.patientGender || '' }}{{ order.patientAge ? ' · ' + order.patientAge + '岁' : '' }}</text>
                  </view>
                </view>
              </view>
              <view class="sub-detail-rows">
                <view class="sub-detail-row">
                  <text class="sub-detail-label">医院</text>
                  <text class="sub-detail-value">{{ order.hospitalName || order.hospital || '-' }}</text>
                </view>
                <view class="sub-detail-row">
                  <text class="sub-detail-label">科室</text>
                  <text class="sub-detail-value">{{ order.departmentName || order.department || '-' }}{{ order.bedNumber ? ' · ' + order.bedNumber + '床' : '' }}</text>
                </view>
              </view>
            </view>
          </template>

          <!-- 系统设置 -->
          <template v-if="currentView === 'SYSTEM_SETTINGS'">
            <view class="box">
              <text class="box-title">系统设置</text>
              <view class="sub-detail-rows">
                <view class="sub-detail-row">
                  <text class="sub-detail-label">系统版本</text>
                  <text class="sub-detail-value">v1.0.0</text>
                </view>
                <view class="sub-detail-row">
                  <text class="sub-detail-label">数据同步</text>
                  <text class="sub-detail-value" style="color:#22c55e;font-weight:600;">正常</text>
                </view>
                <view class="sub-detail-row">
                  <text class="sub-detail-label">服务器状态</text>
                  <text class="sub-detail-value" style="color:#22c55e;font-weight:600;">在线</text>
                </view>
              </view>
            </view>
            <view class="box">
              <text class="box-title">通知设置</text>
              <view class="sub-detail-rows">
                <view class="sub-detail-row">
                  <text class="sub-detail-label">新订单提醒</text>
                  <text class="sub-detail-value" style="color:#22c55e;font-weight:600;">已开启</text>
                </view>
                <view class="sub-detail-row">
                  <text class="sub-detail-label">异常日志提醒</text>
                  <text class="sub-detail-value" style="color:#22c55e;font-weight:600;">已开启</text>
                </view>
              </view>
            </view>
          </template>

          <!-- 个人信息编辑 -->
          <template v-if="currentView === 'PROFILE_EDIT'">
            <view class="box">
              <text class="box-title">个人信息</text>
              <view class="form-group">
                <text class="form-label">姓名</text>
                <input v-model="profileForm.name" class="form-input" placeholder="请输入姓名" />
              </view>
              <view class="form-group">
                <text class="form-label">手机号</text>
                <input v-model="profileForm.phone" class="form-input" placeholder="请输入手机号" />
              </view>
              <view class="form-group">
                <text class="form-label">管理区域</text>
                <input v-model="profileForm.area" class="form-input" placeholder="请输入管理区域" />
              </view>
              <view class="btn wide" @click="saveProfile">保存修改</view>
            </view>
          </template>

          <!-- 身份认证 -->
          <template v-if="currentView === 'IDENTITY_AUTH'">
            <view class="box">
              <text class="box-title">身份认证</text>
              <view class="sub-detail-rows">
                <view class="sub-detail-row">
                  <text class="sub-detail-label">实名认证</text>
                  <text class="sub-detail-value" style="color:#22c55e;font-weight:600;">已通过</text>
                </view>
                <view class="sub-detail-row">
                  <text class="sub-detail-label">身份证</text>
                  <text class="sub-detail-value mono">{{ profileForm.idNo }}</text>
                </view>
                <view class="sub-detail-row">
                  <text class="sub-detail-label">管理员资质</text>
                  <text class="sub-detail-value" style="color:#22c55e;font-weight:600;">已认证</text>
                </view>
              </view>
            </view>
          </template>

          <view class="bottom-space" />
        </scroll-view>
      </view>
    </template>

    <!-- 底部 Tab 栏 -->
    <view class="tab-bar" v-if="currentView === 'main'">
      <view v-for="item in navItems" :key="item.id" :class="['tab-bar-item', activeTab === item.id && 'tab-active']" @click="switchTab(item.id)">
        <view class="tab-bar-icon" :style="tabIconStyle(activeTab === item.id, item.grayIcon)" />
        <text class="tab-bar-label">{{ item.label }}</text>
      </view>
    </view>
    <!-- 日期选择弹窗 -->
    <view v-if="showDatePicker" class="dp-mask" @click="showDatePicker = false">
      <view class="dp-sheet" @click.stop>
        <view class="dp-header">
          <text class="dp-title">{{ dateMode === 'DAY' ? '选择日期' : dateMode === 'MONTH' ? '选择日期区间' : '选择年份' }}</text>
          <text class="dp-close" @click="showDatePicker = false">✕</text>
        </view>

        <!-- DAY 模式：日历 -->
        <template v-if="dateMode === 'DAY'">
          <view class="dp-month-nav">
            <text class="dp-arrow" @click="dpChangeMonth(-1)">‹</text>
            <text class="dp-month-label">{{ dpYear }}年{{ dpMonth }}月</text>
            <text :class="['dp-arrow', dpMonthNextDisabled && 'disabled']" @click="!dpMonthNextDisabled && dpChangeMonth(1)">›</text>
          </view>
          <view class="dp-weekdays">
            <text v-for="w in ['日','一','二','三','四','五','六']" :key="w" class="dp-wd">{{ w }}</text>
          </view>
          <view class="dp-days">
            <view v-for="(_, i) in dpStartDow" :key="'e'+i" class="dp-day-cell" />
            <view v-for="day in dpDaysInMonth" :key="day"
              :class="['dp-day-cell', dpIsDaySelected(day) && 'selected', dpIsDayDisabled(day) && 'disabled']"
              @click="!dpIsDayDisabled(day) && dpSelectDay(day)">
              <text class="dp-day-text">{{ day }}</text>
            </view>
          </view>
        </template>

        <!-- MONTH 模式：日期区间选择 -->
        <template v-if="dateMode === 'MONTH'">
          <view class="dp-range-tabs">
            <view :class="['dp-range-tab', dpRangeStep === 'start' && 'active']" @click="dpRangeStep = 'start'">
              <text class="dp-range-label">开始日期</text>
              <text class="dp-range-date">{{ fmtDateShort(dpTempRangeStart) }}</text>
            </view>
            <text class="dp-range-arrow">→</text>
            <view :class="['dp-range-tab', dpRangeStep === 'end' && 'active']" @click="dpRangeStep = 'end'">
              <text class="dp-range-label">结束日期</text>
              <text class="dp-range-date">{{ fmtDateShort(dpTempRangeEnd) }}</text>
            </view>
          </view>
          <view class="dp-month-nav">
            <text class="dp-arrow" @click="dpChangeMonth(-1)">‹</text>
            <text class="dp-month-label">{{ dpYear }}年{{ dpMonth }}月</text>
            <text :class="['dp-arrow', dpMonthNextDisabled && 'disabled']" @click="!dpMonthNextDisabled && dpChangeMonth(1)">›</text>
          </view>
          <view class="dp-weekdays">
            <text v-for="w in ['日','一','二','三','四','五','六']" :key="'rw'+w" class="dp-wd">{{ w }}</text>
          </view>
          <view class="dp-days">
            <view v-for="(_, i) in dpStartDow" :key="'re'+i" class="dp-day-cell" />
            <view v-for="day in dpDaysInMonth" :key="'rd'+day"
              :class="dpRangeDayCls(day)"
              @click="!dpIsDayDisabled(day) && dpSelectRangeDay(day)">
              <text class="dp-day-text">{{ day }}</text>
            </view>
          </view>
          <view class="dp-range-footer">
            <text class="dp-range-confirm-btn" @click="dpConfirmRange">确认</text>
          </view>
        </template>

        <!-- YEAR 模式：年份网格 -->
        <template v-if="dateMode === 'YEAR'">
          <view class="dp-month-nav">
            <text class="dp-arrow" @click="dpYearPageStart -= 12">‹</text>
            <text class="dp-month-label">{{ dpYearPageStart }} - {{ dpYearPageStart + 11 }}</text>
            <text :class="['dp-arrow', dpYearPageStart + 12 > todayDate.getFullYear() && 'disabled']"
              @click="dpYearPageStart + 12 <= todayDate.getFullYear() && (dpYearPageStart += 12)">›</text>
          </view>
          <view class="dp-month-grid">
            <view v-for="i in 12" :key="i"
              :class="['dp-month-cell', dpIsYearSelected(dpYearPageStart + i - 1) && 'selected', dpIsYearDisabled(dpYearPageStart + i - 1) && 'disabled']"
              @click="!dpIsYearDisabled(dpYearPageStart + i - 1) && dpSelectYear(dpYearPageStart + i - 1)">
              <text class="dp-month-text">{{ dpYearPageStart + i - 1 }}</text>
            </view>
          </view>
        </template>
      </view>
    </view>

    <!-- 医院选择弹窗 -->
    <view v-if="showHospitalPicker" class="dp-mask" @click="showHospitalPicker = false">
      <view class="dp-sheet" @click.stop>
        <view class="dp-header">
          <text class="dp-title">选择机构</text>
          <text class="dp-close" @click="showHospitalPicker = false">✕</text>
        </view>
        <view class="hp-item" :class="{ active: !selectedHospital }" @click="selectHospital(null)">
          <text class="hp-name">全部医院</text>
        </view>
        <view v-for="h in allHospitals" :key="h.id" class="hp-item" :class="{ active: selectedHospital && selectedHospital.id === h.id }" @click="selectHospital(h)">
          <text class="hp-name">{{ h.name }}</text>
          <text class="hp-meta">{{ h.district || h.city || '' }}{{ h.level ? ' · ' + h.level : '' }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { onBackPress } from '@dcloudio/uni-app'
import { get } from '../../utils/request.js'
import { getStatusLabel, getStatusClass, getStatusBorderColor as _getStatusBorderColor } from '../../utils/order-status.js'

const API_BASE = '/api/care'

// ========== 导航栏 ==========
const statusBarHeight = ref(0)
const NAV_BAR_HEIGHT = 44
const navBarTotalHeight = computed(() => statusBarHeight.value + NAV_BAR_HEIGHT)

// ========== 状态管理 ==========
const userInfo = ref({})
const activeTab = ref('dashboard')
const currentView = ref('main')
const detailTitle = ref('详情')
const previousView = ref('main')

// ========== 数据 ==========
const dashboardMetrics = ref({})
const financeOverview = ref({})
const nurses = ref([])
const orders = ref([])
const allLogs = ref([])
const latestLogs = ref([])
const settlements = ref([])
const inspections = ref([])
const leaveRequests = ref([])
const consents = ref([])
const adminTeams = ref([])
const showCreateTeam = ref(false)
const showAddMemberPicker = ref(false)
const creatingTeam = ref(false)
const newTeam = reactive({
  teamName: '', hospitalId: '', hospitalName: '', departmentName: '',
  shiftPattern: 'TWO_SHIFT', maxPatients: 20, teamLeaderId: '', teamLeaderName: ''
})
const newTeamMembers = ref([])
const allNursesForTeam = ref([])
const hospitalList = ref([])
const hospitalNames = computed(() => hospitalList.value.map(h => h.name))
const nurseNames = computed(() => allNursesForTeam.value.map(n => n.name))
const transactions = ref([])
const selectedLog = ref(null)
const selectedOrder = ref(null)
const selectedNurse = ref(null)
const nurseHistoryOrders = ref([])
const orderDetailLogs = ref([])
const orderDetailLogsLoading = ref(false)
const profileForm = ref({ name: '管理员', phone: '13800000000', area: '全院管理', idNo: '420***********3210' })

// ========== 医院选择 ==========
const allHospitals = ref([])
const selectedHospital = ref(null)
const showHospitalPicker = ref(false)

const loadHospitals = async () => {
  try {
    const res = await get(`${API_BASE}/hospitals`, null, { showLoading: false, showError: false })
    if (Array.isArray(res)) allHospitals.value = res
  } catch (e) {}
}

const selectHospital = (h) => {
  selectedHospital.value = h
  showHospitalPicker.value = false
}

// ========== 日期筛选器 ==========
const dateMode = ref('DAY')
const dateBase = ref(new Date())
const dateRangeStart = ref((() => { const d = new Date(); d.setMonth(d.getMonth() - 2); return d })())
const dateRangeEnd = ref(new Date())

const fmtDateShort = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`

const dateModeLabel = computed(() => ({ DAY: '日', MONTH: '月', YEAR: '年' }[dateMode.value]))

const dateDisplay = computed(() => {
  const d = dateBase.value
  const y = d.getFullYear()
  const m = d.getMonth() + 1
  const day = d.getDate()
  if (dateMode.value === 'DAY') return `${y}年${m}月${day}日`
  if (dateMode.value === 'MONTH') return `${fmtDateShort(dateRangeStart.value)} 至 ${fmtDateShort(dateRangeEnd.value)}`
  return `${y}年`
})

const switchDateMode = (mode) => {
  dateMode.value = mode
}

const handleDatePrev = () => {
  const d = new Date(dateBase.value)
  if (dateMode.value === 'DAY') d.setDate(d.getDate() - 1)
  else if (dateMode.value === 'MONTH') d.setMonth(d.getMonth() - 1)
  else d.setFullYear(d.getFullYear() - 1)
  dateBase.value = d
}

const dateNextDisabled = computed(() => {
  const d = dateBase.value
  const now = new Date()
  if (dateMode.value === 'DAY') {
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() >= now.getDate()
  } else if (dateMode.value === 'MONTH') {
    return d.getFullYear() === now.getFullYear() && d.getMonth() >= now.getMonth()
  }
  return d.getFullYear() >= now.getFullYear()
})

const handleDateNext = () => {
  if (dateNextDisabled.value) return
  const d = new Date(dateBase.value)
  if (dateMode.value === 'DAY') d.setDate(d.getDate() + 1)
  else if (dateMode.value === 'MONTH') d.setMonth(d.getMonth() + 1)
  else d.setFullYear(d.getFullYear() + 1)
  dateBase.value = d
}

// ========== 日期选择弹窗 ==========
const todayDate = new Date()
const showDatePicker = ref(false)
const dpPickerYear = ref(todayDate.getFullYear())
const dpPickerMonth = ref(todayDate.getMonth())
const dpYearPageStart = ref(Math.floor(todayDate.getFullYear() / 12) * 12)

const dpYear = computed(() => dpPickerYear.value)
const dpMonth = computed(() => dpPickerMonth.value + 1)
const dpStartDow = computed(() => new Date(dpPickerYear.value, dpPickerMonth.value, 1).getDay())
const dpDaysInMonth = computed(() => new Date(dpPickerYear.value, dpPickerMonth.value + 1, 0).getDate())
const dpMonthNextDisabled = computed(() => {
  const ty = todayDate.getFullYear(), tm = todayDate.getMonth()
  return dpPickerYear.value >= ty && dpPickerMonth.value >= tm
})

// 区间选择状态
const dpRangeStep = ref('start')
const dpTempRangeStart = ref(new Date())
const dpTempRangeEnd = ref(new Date())

const openDatePicker = () => {
  if (dateMode.value === 'MONTH') {
    dpTempRangeStart.value = new Date(dateRangeStart.value)
    dpTempRangeEnd.value = new Date(dateRangeEnd.value)
    dpRangeStep.value = 'start'
    dpPickerYear.value = dateRangeStart.value.getFullYear()
    dpPickerMonth.value = dateRangeStart.value.getMonth()
  } else {
    const d = dateBase.value
    dpPickerYear.value = d.getFullYear()
    dpPickerMonth.value = d.getMonth()
  }
  dpYearPageStart.value = Math.floor(dpPickerYear.value / 12) * 12
  showDatePicker.value = true
}

const dpChangeMonth = (delta) => {
  const d = new Date(dpPickerYear.value, dpPickerMonth.value + delta, 1)
  dpPickerYear.value = d.getFullYear()
  dpPickerMonth.value = d.getMonth()
}

const dpIsDaySelected = (day) => {
  const d = dateBase.value
  return d.getFullYear() === dpPickerYear.value && d.getMonth() === dpPickerMonth.value && d.getDate() === day
}
const dpIsDayDisabled = (day) => {
  return new Date(dpPickerYear.value, dpPickerMonth.value, day) > todayDate
}
const dpSelectDay = (day) => {
  dateBase.value = new Date(dpPickerYear.value, dpPickerMonth.value, day)
  showDatePicker.value = false
}

// 区间选择辅助
const dpSameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

const dpRangeDayCls = (day) => {
  const cls = ['dp-day-cell']
  const current = new Date(dpPickerYear.value, dpPickerMonth.value, day)
  const s = dpTempRangeStart.value
  const e = dpTempRangeEnd.value
  if (dpSameDay(current, s)) cls.push('range-start')
  if (dpSameDay(current, e)) cls.push('range-end')
  if (current > s && current < e) cls.push('range-between')
  if (new Date(dpPickerYear.value, dpPickerMonth.value, day) > todayDate) cls.push('disabled')
  return cls
}

const dpSelectRangeDay = (day) => {
  const selected = new Date(dpPickerYear.value, dpPickerMonth.value, day)
  if (dpRangeStep.value === 'start') {
    dpTempRangeStart.value = selected
    if (selected > dpTempRangeEnd.value) dpTempRangeEnd.value = selected
    dpRangeStep.value = 'end'
  } else {
    if (selected < dpTempRangeStart.value) {
      dpTempRangeStart.value = selected
    } else {
      dpTempRangeEnd.value = selected
    }
  }
}

const dpConfirmRange = () => {
  dateRangeStart.value = new Date(dpTempRangeStart.value)
  dateRangeEnd.value = new Date(dpTempRangeEnd.value)
  showDatePicker.value = false
}

const dpIsMonthSelected = (m) => {
  const d = dateBase.value
  return d.getFullYear() === dpPickerYear.value && d.getMonth() === m - 1
}
const dpIsMonthDisabled = (m) => {
  return new Date(dpPickerYear.value, m - 1, 1) > todayDate
}
const dpSelectMonth = (m) => {
  dateBase.value = new Date(dpPickerYear.value, m - 1, 1)
  showDatePicker.value = false
}

const dpIsYearSelected = (y) => dateBase.value.getFullYear() === y
const dpIsYearDisabled = (y) => y > todayDate.getFullYear()
const dpSelectYear = (y) => {
  dateBase.value = new Date(y, 0, 1)
  showDatePicker.value = false
}

// ========== 搜索与筛选 ==========
const nurseSearchKey = ref('')
const nurseStatusFilter = ref('')
const orderSearchKey = ref('')
const orderStatusFilter = ref('ALL')
const logSearchKey = ref('')
let orderSearchTimer = null

// ========== 分页 ==========
const ORDER_PAGE_SIZE = 15
const orderPage = ref(1)
const orderLoading = ref(false)
const orderNoMore = ref(false)

// ========== Mock 数据兜底 ==========
const MOCK_METRICS = { inServiceCount: 32, completedCount: 105, pendingCount: 8, totalNurses: 45 }
const MOCK_FINANCE = { collected: 133110, uncollected: 2580, refunded: 4150, totalRevenue: 133110, avgOrderPrice: 300 }
const MOCK_STATUS_DIST = [
  { label: '待接单', count: 0, color: '#8b5cf6' },
  { label: '待付款', count: 0, color: '#fbbf24' },
  { label: '待指派', count: 0, color: '#f97316' },
  { label: '待服务', count: 0, color: '#06b6d4' },
  { label: '服务中', count: 0, color: '#22c55e' },
  { label: '已完成', count: 0, color: '#14b8a6' },
  { label: '用户取消', count: 0, color: '#ef4444' },
  { label: '护工取消', count: 0, color: '#f43f5e' },
  { label: '管理取消', count: 0, color: '#dc2626' },
  { label: '退款申请', count: 0, color: '#fb923c' },
  { label: '退款中', count: 0, color: '#f59e0b' },
  { label: '退款完成', count: 0, color: '#78716c' },
  { label: '待评价', count: 0, color: '#a78bfa' },
  { label: '已评价', count: 0, color: '#10b981' }
]
const MOCK_SETTLEMENTS = { total: 128600, settled: 105200, pending: 23400 }

const displayMetrics = computed(() => dashboardMetrics.value.inServiceCount != null ? dashboardMetrics.value : MOCK_METRICS)
const displayFinance = computed(() => financeOverview.value.collected != null ? financeOverview.value : MOCK_FINANCE)
const displayStatusDist = computed(() => {
  if (Array.isArray(dashboardMetrics.value.statusDist) && dashboardMetrics.value.statusDist.length > 0) return dashboardMetrics.value.statusDist
  return MOCK_STATUS_DIST
})
const settlementSummary = computed(() => {
  if (settlements.value.length > 0) {
    const settled = settlements.value.filter(s => s.status === 'SETTLED').reduce((sum, s) => sum + (s.amount || s.total || 0), 0)
    const pending = settlements.value.filter(s => s.status !== 'SETTLED').reduce((sum, s) => sum + (s.amount || s.total || 0), 0)
    return { total: settled + pending, settled, pending }
  }
  return MOCK_SETTLEMENTS
})

// ========== 导航配置 ==========
const navItems = [
  { id: 'dashboard', label: '首页', grayIcon: '/static/manager/home-gray.png' },
  { id: 'workCenter', label: '工作中心', grayIcon: '/static/manager/dispatch-gray.png' },
  { id: 'nurses', label: '护工', grayIcon: '/static/manager/nurses-gray.png' },
  { id: 'finance', label: '财务', grayIcon: '/static/manager/tool-finance.png' },
  { id: 'mine', label: '我的', grayIcon: '/static/manager/mine-gray.png' }
]

const workCenterModules = [
  { key: 'ORDER_LIST', label: '订单查询', icon: '/static/admin/icon-order-search.png' },
  { key: 'SETTLEMENT', label: '订单结算', icon: '/static/admin/icon-order-settle.png' },
  { key: 'LOGS', label: '交易管理', icon: '/static/admin/icon-transaction.png' },
  { key: 'ANALYTICS', label: '订单分析', icon: '/static/admin/icon-order-analysis.png' },
  { key: 'TEAM_SETTLEMENT', label: '签单汇总', icon: '/static/admin/icon-sign-summary.png' }
]

const bizModules = [
  { key: 'INSPECTION', label: '管理巡查', icon: '/static/admin/icon-inspect.png' },
  { key: 'LOGS', label: '工作日志', icon: '/static/admin/icon-work-log.png' },
  { key: 'CONSENT', label: '知情书记录', icon: '/static/admin/icon-consent-record.png' },
  { key: 'LEAVE_RECORD', label: '请假记录', icon: '/static/admin/icon-leave-record.png' },
  { key: 'SERVICE_RECORD', label: '服务记录', icon: '/static/admin/icon-service-record.png' },
  { key: 'REVIEW', label: '评价信息', icon: '/static/admin/icon-review.png' },
  { key: 'QUALITY', label: '质量管控', icon: '/static/admin/icon-quality.png' },
  { key: 'NURSE_INCOME', label: '照护师收益', icon: '/static/admin/icon-nurse-income.png' },
  { key: 'TEAM_MANAGE', label: '班组管理', icon: '/static/admin/icon-nurse-manage.png' }
]

const orderTabScrolledEnd = ref(false)
let maxOrderTabScroll = 0
const onOrderTabScroll = (e) => {
  const scrollLeft = e.detail.scrollLeft || 0
  if (scrollLeft > maxOrderTabScroll) maxOrderTabScroll = scrollLeft
  orderTabScrolledEnd.value = maxOrderTabScroll > 0 && (maxOrderTabScroll - scrollLeft < 10)
}

const orderTabs = [
  { key: 'ALL', label: '全部' },
  { key: 'PENDING_ASSIGN', label: '待派单' },
  { key: 'IN_SERVICE', label: '服务中' },
  { key: 'COMPLETED', label: '已完成' },
  { key: 'CANCELLED_USER_UNREFUNDED,CANCELLED_USER_REFUNDED,CANCELLED_NURSE', label: '已取消' }
]

const subPageTitleMap = {
  ORDER_LIST: '订单管理',
  LOGS: '服务日志',
  SETTLEMENT: '费用结算',
  INSPECTION: '质检记录',
  LEAVE_RECORD: '请假记录',
  CONSENT: '知情同意',
  TEAM_MANAGE: '班组管理',
  TRANSACTIONS: '交易记录',
  ANALYTICS: '数据报表',
  REPORTS: '报表导出',
  USER_MGMT: '用户管理',
  SYSTEM_SETTINGS: '系统设置',
  PROFILE_EDIT: '个人信息',
  IDENTITY_AUTH: '身份认证'
}

// ========== 导航逻辑 ==========
const navTitle = computed(() => {
  if (currentView.value === 'main') return '管理后台'
  return detailTitle.value || '详情'
})

const showBackBtn = computed(() => {
  if (currentView.value !== 'main') return true
  const pages = getCurrentPages()
  return pages.length > 1
})

const handleNavBack = () => {
  if (currentView.value === 'nurseDetail' && previousView.value && previousView.value !== 'main') {
    currentView.value = previousView.value
    detailTitle.value = previousView.value === 'orderDetail' ? '订单详情' : subPageTitleMap[previousView.value] || '详情'
    return
  }
  if (currentView.value === 'logDetail' && previousView.value === 'orderDetail') {
    currentView.value = 'orderDetail'
    detailTitle.value = '订单详情'
    return
  }
  if (currentView.value !== 'main') {
    currentView.value = 'main'
    return
  }
  const pages = getCurrentPages()
  if (pages.length > 1) uni.navigateBack()
}

onBackPress(() => {
  if (currentView.value !== 'main') {
    handleNavBack()
    return true
  }
  return false
})

// ========== 计算属性 ==========
const filteredNurses = computed(() => {
  const key = nurseSearchKey.value.trim()
  return nurses.value.filter(n => {
    const statusOk = !nurseStatusFilter.value || n.status === nurseStatusFilter.value
    const keyOk = !key || `${n.name || ''}${toSkills(n.skills).join('')}`.includes(key)
    return statusOk && keyOk
  })
})

const filteredOrders = computed(() => orders.value)

const filteredLogs = computed(() => {
  const key = logSearchKey.value.trim()
  if (!key) return allLogs.value
  return allLogs.value.filter(l => `${l.nurseName || ''}${l.patientName || ''}${l.content || ''}`.includes(key))
})

const uniquePatients = computed(() => {
  const seen = new Set()
  return orders.value.filter(o => {
    const name = o.patientName
    if (!name || seen.has(name)) return false
    seen.add(name)
    return true
  })
})

// ========== 数据加载 ==========
onMounted(async () => {
  const sysInfo = uni.getSystemInfoSync()
  statusBarHeight.value = sysInfo.statusBarHeight || 0
  const stored = uni.getStorageSync('userInfo')
  if (stored) {
    try { userInfo.value = JSON.parse(stored) } catch (e) {}
    profileForm.value.name = userInfo.value.name || '管理员'
    profileForm.value.phone = userInfo.value.phone || '13800000000'
  }
  await loadAllData()
})

const loadAllData = async () => {
  await Promise.all([loadHospitals(), loadDashboardMetrics(), loadFinanceOverview(), loadLatestLogs(), loadNurses()])
}

const loadDashboardMetrics = async () => {
  try {
    const res = await get(`${API_BASE}/dashboard/metrics`, null, { showLoading: false, showError: false })
    if (res && typeof res === 'object') {
      dashboardMetrics.value = {
        ...res,
        inServiceCount: res.inServiceOrders ?? res.inServiceCount,
        completedCount: res.completedOrders ?? res.completedCount,
        pendingCount: res.pendingOrders ?? res.pendingCount,
        totalNurses: res.totalNurses,
      }
    }
  } catch (e) {}
}

const loadFinanceOverview = async () => {
  try {
    const res = await get(`${API_BASE}/finance/overview`, null, { showLoading: false, showError: false })
    if (res && typeof res === 'object') financeOverview.value = res
  } catch (e) {}
}

const mapLogItem = (l) => {
  const birthDate = l.order?.birthDate || l.birthDate
  let patientAge = l.order?.patientAge || l.patientAge || ''
  if (!patientAge && birthDate) {
    const d = new Date(birthDate)
    if (!Number.isNaN(d.getTime())) patientAge = new Date().getFullYear() - d.getFullYear()
  }
  return {
    id: l.id,
    orderNo: l.order?.orderNo || l.orderNo || l.orderId || '',
    patientName: l.order?.patientName || l.patientName || '未知患者',
    patientGender: l.order?.patientGender || l.patientGender || '',
    patientAge,
    hospitalName: l.order?.hospitalName || l.hospitalName || '',
    departmentName: l.order?.departmentName || l.departmentName || '',
    bedNumber: l.order?.bedNumber || l.bedNumber || '',
    serviceName: l.order?.serviceName || l.serviceName || '',
    nurseName: l.nurseName || l.nurse?.name || '未知护工',
    nurseId: l.nurseId || l.nurse?.id,
    serviceTime: l.serviceDate || l.createdAt || '',
    careItems: l.careItems || '',
    content: l.content || '',
    isAbnormal: Boolean(l.isAbnormal),
    status: l.auditStatus || l.status || 'PENDING_AUDIT'
  }
}

const loadLatestLogs = async () => {
  try {
    const res = await get(`${API_BASE}/logs`, { pageNo: 1, pageSize: 5 }, { showLoading: false, showError: false })
    const records = Array.isArray(res) ? res : (Array.isArray(res?.records) ? res.records : [])
    latestLogs.value = records.map(mapLogItem)
  } catch (e) {}
}

const loadNurses = async () => {
  try {
    const res = await get(`${API_BASE}/staff/nurses`, null, { showLoading: false, showError: false })
    if (Array.isArray(res)) nurses.value = res
  } catch (e) { nurses.value = [] }
}

const loadOrders = async (reset = true) => {
  if (orderLoading.value) return
  if (!reset && orderNoMore.value) return
  orderLoading.value = true
  if (reset) { orderPage.value = 1; orderNoMore.value = false }
  try {
    const params = { page: orderPage.value, pageSize: ORDER_PAGE_SIZE }
    if (orderStatusFilter.value !== 'ALL') params.statuses = orderStatusFilter.value
    if (orderSearchKey.value.trim()) params.q = orderSearchKey.value.trim()
    const res = await get(`${API_BASE}/orders`, params, { showLoading: false, showError: false })
    const records = res?.records ?? (Array.isArray(res) ? res : [])
    if (reset) orders.value = records
    else orders.value = [...orders.value, ...records]
    if (records.length < ORDER_PAGE_SIZE) orderNoMore.value = true
    else orderPage.value++
  } catch (e) {}
  orderLoading.value = false
}

const loadMoreOrders = () => {
  if (orderNoMore.value || orderLoading.value) return
  loadOrders(false)
}

const loadAllLogs = async () => {
  try {
    const res = await get(`${API_BASE}/logs`, { pageNo: 1, pageSize: 50 }, { showLoading: false, showError: false })
    const records = Array.isArray(res) ? res : (Array.isArray(res?.records) ? res.records : [])
    allLogs.value = records.map(mapLogItem)
  } catch (e) {}
}

const loadSettlements = async () => {
  try {
    const res = await get(`${API_BASE}/settlements`, null, { showLoading: false, showError: false })
    settlements.value = Array.isArray(res) ? res : (Array.isArray(res?.records) ? res.records : [])
  } catch (e) {}
}

const loadInspections = async () => {
  try {
    const res = await get(`${API_BASE}/quality-inspections`, null, { showLoading: false, showError: false })
    inspections.value = Array.isArray(res) ? res : []
  } catch (e) {}
}

const loadLeaveRequests = async () => {
  try {
    const res = await get(`${API_BASE}/leave-requests`, null, { showLoading: false, showError: false })
    leaveRequests.value = Array.isArray(res) ? res : []
  } catch (e) {}
}

const loadTransactions = async () => {
  try {
    const res = await get(`${API_BASE}/transactions`, null, { showLoading: false, showError: false })
    transactions.value = Array.isArray(res) ? res : (Array.isArray(res?.records) ? res.records : [])
  } catch (e) {}
}

const loadAdminTeams = async () => {
  try {
    const res = await get(`${API_BASE}/dispatch/available-teams`, null, { showLoading: false, showError: false })
    adminTeams.value = Array.isArray(res) ? res : []
  } catch (e) {}
}

const loadHospitalsForTeam = async () => {
  try {
    const res = await get(`${API_BASE}/hospitals`, null, { showLoading: false, showError: false })
    hospitalList.value = Array.isArray(res) ? res : []
  } catch (e) {}
}

const loadNursesForTeam = async () => {
  try {
    const res = await get(`${API_BASE}/nurses`, null, { showLoading: false, showError: false })
    allNursesForTeam.value = Array.isArray(res) ? res : []
  } catch (e) {}
}

const onTeamHospitalChange = (e) => {
  const idx = e.detail.value
  const h = hospitalList.value[idx]
  if (h) {
    newTeam.hospitalId = h.id
    newTeam.hospitalName = h.name
  }
}

const onTeamLeaderChange = (e) => {
  const idx = e.detail.value
  const n = allNursesForTeam.value[idx]
  if (n) {
    newTeam.teamLeaderId = n.id
    newTeam.teamLeaderName = n.name
    if (!newTeamMembers.value.find(m => m.id === n.id)) {
      newTeamMembers.value.push({ id: n.id, name: n.name })
    }
  }
}

const addNewTeamMember = (n) => {
  if (!newTeamMembers.value.find(m => m.id === n.id)) {
    newTeamMembers.value.push({ id: n.id, name: n.name })
  }
  showAddMemberPicker.value = false
}

const removeNewTeamMember = (id) => {
  newTeamMembers.value = newTeamMembers.value.filter(m => m.id !== id)
}

const handleCreateTeam = async () => {
  if (!newTeam.teamName.trim()) {
    uni.showToast({ title: '请填写班组名称', icon: 'none' })
    return
  }
  if (newTeamMembers.value.length < 2) {
    uni.showToast({ title: '班组至少需要2名成员', icon: 'none' })
    return
  }
  creatingTeam.value = true
  try {
    await post(`${API_BASE}/teams`, {
      teamName: newTeam.teamName,
      hospitalId: newTeam.hospitalId,
      hospitalName: newTeam.hospitalName,
      departmentName: newTeam.departmentName,
      shiftPattern: newTeam.shiftPattern,
      maxPatients: Number(newTeam.maxPatients) || 20,
      teamLeaderId: newTeam.teamLeaderId,
      teamLeaderName: newTeam.teamLeaderName,
      memberIds: newTeamMembers.value.map(m => m.id),
      serviceType: 'UNACCOMPANIED'
    })
    uni.showToast({ title: '班组创建成功', icon: 'success' })
    showCreateTeam.value = false
    newTeam.teamName = ''
    newTeam.hospitalId = ''
    newTeam.hospitalName = ''
    newTeam.departmentName = ''
    newTeam.teamLeaderId = ''
    newTeam.teamLeaderName = ''
    newTeamMembers.value = []
    await loadAdminTeams()
  } catch (e) {
    uni.showToast({ title: e?.message || '创建失败', icon: 'none' })
  } finally {
    creatingTeam.value = false
  }
}

const loadNurseHistoryOrders = async (nurseId) => {
  try {
    const res = await get(`${API_BASE}/orders/by-nurse`, { nurseId }, { showLoading: false, showError: false })
    if (Array.isArray(res)) nurseHistoryOrders.value = res
  } catch (e) {}
}

const loadOrderLogs = async (order) => {
  const oid = order.id
  if (!oid) return
  orderDetailLogsLoading.value = true
  try {
    const res = await get(`${API_BASE}/logs`, { orderId: oid }, { showLoading: false, showError: false })
    const records = Array.isArray(res) ? res : (Array.isArray(res?.records) ? res.records : [])
    orderDetailLogs.value = records.map(mapLogItem)
  } catch (e) {}
  orderDetailLogsLoading.value = false
}

// ========== 交互逻辑 ==========
const switchTab = async (tab) => {
  activeTab.value = tab
  if (tab === 'finance' && transactions.length === 0) loadTransactions()
}

const openSubPage = (key) => {
  if (key === 'TEAM_SETTLEMENT') {
    uni.navigateTo({ url: '/pages/admin/team-settlement' })
    return
  }
  previousView.value = currentView.value
  currentView.value = key
  detailTitle.value = subPageTitleMap[key] || key
  // 懒加载
  if (key === 'ORDER_LIST' && orders.value.length === 0) loadOrders()
  if (key === 'LOGS' && allLogs.value.length === 0) loadAllLogs()
  if (key === 'SETTLEMENT' && settlements.value.length === 0) loadSettlements()
  if (key === 'INSPECTION' && inspections.value.length === 0) loadInspections()
  if (key === 'LEAVE_RECORD' && leaveRequests.value.length === 0) loadLeaveRequests()
  if (key === 'TEAM_MANAGE') {
    if (adminTeams.value.length === 0) loadAdminTeams()
    if (hospitalList.value.length === 0) loadHospitalsForTeam()
    if (allNursesForTeam.value.length === 0) loadNursesForTeam()
  }
  if (key === 'TRANSACTIONS' && transactions.value.length === 0) loadTransactions()
  if (key === 'USER_MGMT' && orders.value.length === 0) loadOrders()
}

const CANCELLED_TAB_KEY = 'CANCELLED_USER_UNREFUNDED,CANCELLED_USER_REFUNDED,CANCELLED_NURSE'
const STATUS_LABEL_TO_TAB = {
  '待派单': 'PENDING_ASSIGN', '待指派': 'PENDING_ASSIGN',
  '服务中': 'IN_SERVICE',
  '已完成': 'COMPLETED',
  '用户取消': CANCELLED_TAB_KEY, '护工取消': CANCELLED_TAB_KEY, '管理取消': CANCELLED_TAB_KEY,
  '用户取消(待退款)': CANCELLED_TAB_KEY, '用户取消(已退款)': CANCELLED_TAB_KEY, '已取消': CANCELLED_TAB_KEY,
}

const handleDistItemClick = (item) => {
  const tabKey = STATUS_LABEL_TO_TAB[item.label] || 'ALL'
  orderStatusFilter.value = tabKey
  openSubPage('ORDER_LIST')
  loadOrders(true)
}

const openLogDetail = (log) => {
  previousView.value = currentView.value
  selectedLog.value = log
  detailTitle.value = '服务日志详情'
  currentView.value = 'logDetail'
}

const openOrderDetail = (order) => {
  previousView.value = currentView.value
  selectedOrder.value = order
  detailTitle.value = '订单详情'
  currentView.value = 'orderDetail'
  orderDetailLogs.value = []
  loadOrderLogs(order)
}

const openNurseDetail = (nurse, fromView) => {
  previousView.value = fromView || currentView.value
  selectedNurse.value = nurse
  detailTitle.value = '护工详情'
  currentView.value = 'nurseDetail'
  nurseHistoryOrders.value = []
  if (nurse.id) loadNurseHistoryOrders(nurse.id)
}

const openNurseFromLog = (log) => {
  const found = nurses.value.find(n => n.id === log.nurseId)
  const nurse = found || { id: log.nurseId, name: log.nurseName }
  openNurseDetail(nurse, 'logDetail')
}

const onOrderSearch = () => {
  clearTimeout(orderSearchTimer)
  orderSearchTimer = setTimeout(() => loadOrders(true), 300)
}

const setOrderStatusFilter = (key) => {
  orderStatusFilter.value = key
  loadOrders(true)
}

const onLogSearch = () => {} // 客户端筛选，无需额外加载

const onMainScrollToLower = () => {
  if (activeTab.value === 'nurses' || activeTab.value === 'dashboard') return
}

const onDetailScrollToLower = () => {
  if (currentView.value === 'ORDER_LIST') loadMoreOrders()
}

const handleLeaveApproval = (l, status) => {
  l.status = status
  uni.showToast({ title: status === 'APPROVED' ? '已批准' : '已拒绝', icon: 'none' })
}

// ========== 工具函数 ==========
const TAB_ACTIVE_COLOR = '#1e3c72'
const TAB_INACTIVE_COLOR = '#8b93a6'

const mapOrderStatus = (s) => getStatusLabel(s)
const getOrderStatusClass = (status) => getStatusClass(status)
const getStatusBorderColor = (status) => _getStatusBorderColor(status)
const mapLogStatus = (s) => ({ PENDING_AUDIT: '待审核', PENDING: '待审核', APPROVED: '已通过', REJECTED: '已驳回' }[s] || s)
const toSkills = (skills) => Array.isArray(skills) ? skills : (typeof skills === 'string' && skills ? skills.split(',').map(s => s.trim()).filter(Boolean) : [])
const tabIconStyle = (active, icon) => ({
  backgroundColor: active ? TAB_ACTIVE_COLOR : TAB_INACTIVE_COLOR,
  WebkitMaskImage: `url(${icon})`,
  maskImage: `url(${icon})`
})
const callNurse = (phone) => { if (phone) uni.makePhoneCall({ phoneNumber: phone }) }
const handleScan = () => uni.scanCode({ success: () => uni.showToast({ title: '扫码成功', icon: 'none' }) })
const formatMoney = (v) => { const n = Number(v) || 0; return n >= 10000 ? (n / 10000).toFixed(2) + '万' : n.toFixed(2) }
const formatDate = (d) => { if (!d) return '--'; const t = new Date(d); if (Number.isNaN(t.getTime())) return d; return `${t.getMonth() + 1}/${t.getDate()}` }
const formatOrderDate = (dateStr) => {
  if (!dateStr) return '--'
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return '--'
  const pad = (n) => n.toString().padStart(2, '0')
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
const formatDateTime = (d) => {
  if (!d) return '--'
  const t = new Date(d)
  if (Number.isNaN(t.getTime())) return d
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')} ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`
}
const saveProfile = () => uni.showToast({ title: '保存成功', icon: 'none' })

const logout = () => {
  uni.showModal({
    title: '提示',
    content: '确定要退出登录吗？',
    success: (res) => {
      if (!res.confirm) return
      uni.removeStorageSync('token')
      uni.removeStorageSync('userInfo')
      uni.reLaunch({ url: '/pages/login/login' })
    }
  })
}
</script>

<style scoped>
.page { --admin-primary: #1e3c72; --admin-primary-light: #2a5298; --admin-primary-soft: #dce6f5; min-height: 100vh; background: #f4f6f9; display: flex; flex-direction: column; }

/* ========== Navbar ========== */
.custom-navbar { position: sticky; top: 0; z-index: 999; background: #fff; box-shadow: 0 1rpx 6rpx rgba(0, 0, 0, 0.06); }
.navbar-inner { display: flex; align-items: center; justify-content: space-between; height: 44px; padding: 0 12rpx; }
.navbar-back { width: 80rpx; height: 44px; display: flex; align-items: center; justify-content: center; }
.navbar-back-placeholder { width: 80rpx; }
.back-arrow { width: 20rpx; height: 20rpx; border-left: 4rpx solid #333; border-bottom: 4rpx solid #333; transform: rotate(45deg); margin-left: 12rpx; }
.navbar-title { flex: 1; text-align: center; font-size: 34rpx; font-weight: 600; color: #1f2937; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* ========== Main Scroll ========== */
.main-scroll { padding-bottom: 138rpx; box-sizing: border-box; }

/* ========== Home Header ========== */
.home-header { padding: 24rpx 28rpx; }
.home-user-row { display: flex; align-items: center; justify-content: space-between; }
.home-user-left { display: flex; align-items: center; gap: 20rpx; }
.home-avatar { width: 88rpx; height: 88rpx; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
.admin-avatar { background: linear-gradient(135deg, #1e3c72, #2a5298); }
.home-avatar-text { font-size: 36rpx; font-weight: bold; color: #fff; }
.home-user-info { display: flex; flex-direction: column; }
.home-user-name { font-size: 34rpx; font-weight: bold; color: #1f2937; display: block; }
.home-user-sub { font-size: 22rpx; color: #6b7280; display: block; margin-top: 4rpx; }
.home-actions { display: flex; gap: 16rpx; }
.icon-btn { width: 64rpx; height: 64rpx; border-radius: 50%; background: #f3f4f6; display: flex; align-items: center; justify-content: center; }
.action-icon-img { width: 36rpx; height: 36rpx; }

/* ========== Hospital Select ========== */
.hospital-select-row { display: flex; justify-content: space-between; align-items: center; margin: 0 24rpx 16rpx; padding: 20rpx 28rpx; background: #fff; border-radius: 20rpx; box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06); }
.hospital-select-label { font-size: 28rpx; font-weight: 600; color: #1f2937; }
.hospital-select-arrow { font-size: 24rpx; color: #9ca3af; }
.hp-item { display: flex; justify-content: space-between; align-items: center; padding: 24rpx 16rpx; border-bottom: 1rpx solid #f3f4f6; }
.hp-item:last-child { border-bottom: none; }
.hp-item.active { background: #eff6ff; }
.hp-item.active .hp-name { color: #3b82f6; font-weight: 600; }
.hp-name { font-size: 28rpx; color: #374151; }
.hp-meta { font-size: 22rpx; color: #9ca3af; }

/* ========== Date Filter ========== */
.date-filter-wrap { margin: 0 24rpx 24rpx; background: #fff; border-radius: 20rpx; box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06); overflow: hidden; }
.date-mode-tabs { display: flex; border-bottom: 1rpx solid #f3f4f6; }
.date-mode-tab { flex: 1; text-align: center; padding: 22rpx 0; font-size: 28rpx; font-weight: 500; color: #6b7280; transition: all .2s; }
.date-mode-tab.active { color: #3b82f6; border-bottom: 4rpx solid #3b82f6; background: rgba(59, 130, 246, 0.04); }
.date-nav-row { display: flex; justify-content: space-between; align-items: center; padding: 20rpx 24rpx; background: #f9fafb; }
.date-nav-btn { font-size: 24rpx; color: #6b7280; padding: 8rpx 16rpx; border-radius: 12rpx; }
.date-nav-btn:active { background: #e5e7eb; color: #3b82f6; }
.date-nav-btn.disabled { color: #d1d5db; pointer-events: none; }
.date-nav-center { display: flex; flex-direction: column; align-items: center; }
.date-nav-display { font-size: 30rpx; font-weight: bold; color: #1f2937; }
.date-nav-hint { font-size: 20rpx; color: #9ca3af; margin-top: 2rpx; }

/* ========== Section Title ========== */
.section-title { margin: 4rpx 24rpx 14rpx; font-size: 28rpx; font-weight: 700; color: #1f2937; }

/* ========== Fee Cards ========== */
.fee-cards { padding: 0 24rpx; display: flex; flex-direction: column; gap: 16rpx; }
.fee-card { border-radius: 20rpx; padding: 28rpx 24rpx; color: #fff; }
.fee-card-total { background: linear-gradient(135deg, #1e3c72, #2a5298); }
.fee-card-settled { background: linear-gradient(135deg, #11998e, #38ef7d); }
.fee-card-pending { background: linear-gradient(135deg, #fa8c16, #fadb14); }
.fee-card-num { font-size: 44rpx; font-weight: bold; display: block; }
.fee-card-label { font-size: 24rpx; opacity: 0.9; display: block; margin-top: 4rpx; }

/* ========== Overview Stats ========== */
.overview-stats-card { margin: 0 24rpx 16rpx; background: #fff; border-radius: 20rpx; padding: 36rpx 24rpx; box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06); border: 1rpx solid #f3f4f6; }
.overview-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 40rpx 0; text-align: center; }
.overview-item { display: flex; flex-direction: column; align-items: center; }
.overview-num { font-size: 38rpx; font-weight: bold; color: #1f2937; margin-bottom: 8rpx; }
.overview-num.orange { color: #f97316; }
.overview-label { font-size: 22rpx; color: #9ca3af; }

/* ========== Status Distribution ========== */
.status-dist-card { margin: 0 24rpx 16rpx; background: #fff; border-radius: 20rpx; padding: 24rpx; box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06); }
.dist-card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20rpx; padding-bottom: 16rpx; border-bottom: 1rpx solid #f3f4f6; }
.dist-card-title { font-size: 28rpx; font-weight: 700; color: #1f2937; }
.dist-card-more { display: flex; gap: 6rpx; align-items: center; }
.dist-card-more .dot { width: 8rpx; height: 8rpx; border-radius: 50%; background: #9ca3af; }
.dist-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20rpx; }
.dist-item { text-align: center; padding: 12rpx 0; border-radius: 12rpx; transition: background .15s; }
.dist-item:active { background: #f3f4f6; }
.dist-count { font-size: 36rpx; font-weight: bold; color: #000; display: block; margin-bottom: 4rpx; }
.dist-label { font-size: 22rpx; color: #6b7280; display: block; }

/* ========== Common ========== */
.empty { margin: 0 24rpx 16rpx; background: #fff; border-radius: 16rpx; padding: 40rpx 36rpx; text-align: center; color: #9ca3af; font-size: 24rpx; }
.load-more-tip { margin: 4rpx 24rpx 18rpx; text-align: center; color: #9aa3b2; font-size: 22rpx; }

/* ========== Cards ========== */
.log-card, .box { background: #fff; border-radius: 20rpx; margin: 0 24rpx 16rpx; padding: 24rpx; box-shadow: 0 8rpx 24rpx rgba(15, 23, 42, 0.04); }
.order-card { background: #fff; border-radius: 20rpx; margin: 0 24rpx 16rpx; padding: 28rpx 24rpx; border-left: 6rpx solid #e5e7eb; box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.08); }
.order-card-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16rpx; }
.order-card-title { font-size: 30rpx; font-weight: 600; color: #1f2937; flex: 1; margin-right: 16rpx; }
.order-detail-rows { display: flex; flex-direction: column; gap: 14rpx; margin-bottom: 22rpx; }
.detail-row { display: flex; align-items: center; gap: 12rpx; }
.detail-icon-img { width: 30rpx; height: 30rpx; flex-shrink: 0; }
.detail-text { font-size: 26rpx; color: #374151; flex: 1; }
.detail-text-secondary { font-size: 24rpx; color: #6b7280; flex: 1; }
.detail-text-muted { font-size: 22rpx; color: #9ca3af; flex: 1; }
.order-card-footer { display: flex; justify-content: space-between; align-items: center; padding-top: 20rpx; border-top: 2rpx solid #f3f4f6; }
.footer-label { font-size: 22rpx; color: #9ca3af; display: block; margin-bottom: 4rpx; }
.footer-price { font-size: 34rpx; font-weight: bold; color: #f97316; }

/* ========== Log Cards ========== */
.log-top { display: flex; justify-content: space-between; align-items: center; }
.log-name { font-size: 28rpx; color: #111827; font-weight: 600; line-height: 1.35; }
.meta { display: block; margin-top: 8rpx; color: #6b7280; font-size: 22rpx; line-height: 1.5; }
.log-content { display: block; margin-top: 10rpx; color: #1e293b; font-size: 26rpx; font-weight: 500; line-height: 1.7; }
.log-grid { margin-top: 10rpx; display: grid; grid-template-columns: 1fr 1fr; gap: 6rpx 12rpx; }
.log-box { margin-top: 12rpx; padding: 16rpx 18rpx 16rpx 22rpx; border-radius: 12rpx; background: #f0f6ff; border: 1rpx solid #dbeafe; border-left: 6rpx solid var(--admin-primary); }
.log-box-abnormal { background: #fff5f5; border-color: #fecdd3; border-left-color: #ef4444; }
.log-box-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6rpx; }
.log-box-title { font-size: 22rpx; color: #94a3b8; }
.log-box-tags { display: flex; gap: 8rpx; align-items: center; flex-shrink: 0; }
.log-task-tag { font-size: 20rpx; padding: 4rpx 12rpx; border-radius: 999rpx; background: #e0f2fe; color: #0369a1; white-space: nowrap; }
.log-task-tag-abnormal { background: #fee2e2; color: #dc2626; }
.log-task-tag-approved { background: #dcfce7; color: #16a34a; }
.log-task-tag-pending { background: #fef3c7; color: #d97706; }
.ellipsis-1 { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.go-row { margin-top: 12rpx; display: flex; align-items: center; justify-content: space-between; }
.go-order { color: #6b7280; font-size: 21rpx; }
.go { color: var(--admin-primary); font-size: 22rpx; text-align: right; font-weight: 500; }

/* ========== Tags ========== */
.tag { min-width: 92rpx; text-align: center; font-size: 20rpx; line-height: 32rpx; padding: 0 16rpx; border-radius: 999rpx; font-weight: 600; box-sizing: border-box; }
.tag.pending { background: #ffedd5; color: #ea580c; }
.tag.done { background: #dcfce7; color: #15803d; }
.order-badge { font-size: 20rpx; padding: 4rpx 16rpx; border-radius: 20rpx; flex-shrink: 0; }
.order-badge.status-yellow { background: #fef3c7; color: #d97706; }
.order-badge.status-amber { background: #fff7ed; color: #c2410c; }
.order-badge.status-orange { background: #ffedd5; color: #ea580c; }
.order-badge.status-blue { background: #dbeafe; color: #2563eb; }
.order-badge.status-indigo { background: #eef2ff; color: #4338ca; }
.order-badge.status-sky { background: #e0f2fe; color: #0369a1; }
.order-badge.status-green { background: #dcfce7; color: #16a34a; }
.order-badge.status-teal { background: #ccfbf1; color: #0d9488; }
.order-badge.status-red { background: #fee2e2; color: #dc2626; }
.order-badge.status-rose { background: #ffe4e6; color: #be123c; }
.order-badge.status-purple { background: #f3e8ff; color: #7e22ce; }
.order-badge.status-brown { background: #fef9c3; color: #854d0e; }
.order-badge.status-gray { background: #f3f4f6; color: #6b7280; }

/* ========== Search ========== */
.search-wrap { margin: 12rpx 24rpx 14rpx; }
.search { background: #fff; border-radius: 18rpx; height: 76rpx; padding: 0 24rpx; font-size: 26rpx; box-shadow: 0 8rpx 20rpx rgba(15, 23, 42, 0.03); }
.search-placeholder { color: #bbb; font-size: 26rpx; }

/* ========== Order Filter ========== */
.order-filter-box { padding: 12rpx 24rpx; display: flex; flex-direction: column; gap: 16rpx; }
.order-search-bar { background: transparent; padding: 0; }
.order-search-wrap { display: flex; align-items: center; background: #fff; border-radius: 20rpx; padding: 0 24rpx; height: 72rpx; box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06); }
.search-icon-img { width: 32rpx; height: 32rpx; flex-shrink: 0; opacity: 0.45; }
.order-search-input { flex: 1; font-size: 26rpx; color: #333; padding: 0 16rpx; height: 72rpx; }
.order-search-placeholder { color: #bbb; font-size: 26rpx; }
.order-search-clear { font-size: 28rpx; color: #bbb; padding: 0 8rpx; }
.order-tabs { display: flex; align-items: center; background: #fff; border-radius: 20rpx; padding: 8rpx; box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06); }
.order-tab-pinned { flex-shrink: 0; margin-right: 4rpx; }
.order-tabs-scroll { flex: 1; width: 0; white-space: nowrap; scrollbar-width: none; }
.order-tabs-scroll :deep(::-webkit-scrollbar) { display: none; }
.order-tabs-scroll-inner { display: inline-flex; }
.order-tabs-scroll-inner > .order-tab { min-width: 160rpx; padding: 12rpx 24rpx; }
.order-tab { text-align: center; padding: 12rpx 16rpx; font-size: 22rpx; font-weight: 500; color: #6b7280; border-radius: 12rpx; white-space: nowrap; box-sizing: border-box; transition: all .2s; }
.order-tab:active { opacity: .7; }
.order-tab-active { color: #fff; background: var(--admin-primary); box-shadow: 0 2rpx 8rpx rgba(30, 60, 114, 0.3); font-weight: 600; }
.order-tab-arrow { width: 24rpx; height: 24rpx; flex-shrink: 0; opacity: 0.3; margin-left: 4rpx; transition: opacity 0.3s ease, transform 0.3s ease; }
.order-tab-arrow-hide { opacity: 0; transform: translateX(8rpx); pointer-events: none; }

/* ========== Nurse Filter & List ========== */
.nurse-filter-box { padding: 12rpx 24rpx; display: flex; flex-direction: column; gap: 16rpx; }
.nurse-search-wrap { display: flex; align-items: center; background: #fff; border-radius: 20rpx; padding: 0 24rpx; height: 72rpx; box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06); }
.nurse-search-input { flex: 1; font-size: 26rpx; color: #333; padding: 0 16rpx; height: 72rpx; }
.nurse-search-placeholder { color: #bbb; font-size: 26rpx; }
.nurse-search-clear { font-size: 28rpx; color: #bbb; padding: 0 8rpx; }
.nurse-filter-tabs { display: flex; background: #fff; border-radius: 20rpx; padding: 6rpx; box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06); }
.nurse-filter-tab { flex: 1; text-align: center; padding: 14rpx; font-size: 24rpx; font-weight: 500; color: #6b7280; border-radius: 12rpx; transition: all .2s; }
.nurse-filter-tab.active { background: var(--admin-primary); color: #fff; box-shadow: 0 2rpx 8rpx rgba(30, 60, 114, 0.3); font-weight: 600; }
.nurse-manage-list { padding: 0 24rpx 24rpx; display: flex; flex-direction: column; gap: 16rpx; }
.nurse-manage-card { display: flex; align-items: center; gap: 20rpx; border: 2rpx solid #f3f4f6; border-radius: 20rpx; background: #fff; padding: 24rpx; box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.08); }
.nurse-avatar-wrap { position: relative; flex-shrink: 0; }
.nurse-avatar-circle { width: 88rpx; height: 88rpx; border-radius: 50%; background: linear-gradient(135deg, var(--admin-primary), var(--admin-primary-light)); display: flex; align-items: center; justify-content: center; }
.nurse-avatar-char { font-size: 36rpx; color: #fff; font-weight: bold; }
.nurse-status-dot { position: absolute; bottom: 2rpx; right: 2rpx; width: 22rpx; height: 22rpx; border-radius: 50%; border: 4rpx solid #fff; }
.dot-green { background: #22c55e; }
.dot-orange { background: #f97316; }
.nurse-manage-info { flex: 1; min-width: 0; }
.nurse-manage-name-row { display: flex; align-items: center; gap: 10rpx; margin-bottom: 8rpx; }
.nurse-manage-name { font-size: 28rpx; font-weight: bold; color: #1f2937; }
.nurse-hospital-tag { font-size: 20rpx; color: var(--admin-primary); background: var(--admin-primary-soft); padding: 2rpx 10rpx; border-radius: 6rpx; max-width: 200rpx; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nurse-manage-meta { display: flex; align-items: center; gap: 8rpx; margin-bottom: 10rpx; flex-wrap: wrap; }
.nurse-level-tag { font-size: 20rpx; color: #ea580c; background: #fff7ed; padding: 2rpx 10rpx; border-radius: 6rpx; }
.nurse-rating-tag { display: flex; align-items: center; gap: 4rpx; font-size: 20rpx; color: #f97316; background: #fff7ed; padding: 2rpx 10rpx; border-radius: 8rpx; }
.star-icon { width: 22rpx; height: 22rpx; flex-shrink: 0; }
.rating-val { font-size: 20rpx; color: #f97316; }
.nurse-meta-sep { font-size: 20rpx; color: #d1d5db; }
.nurse-meta-text { font-size: 22rpx; color: #6b7280; }
.nurse-skills-row { display: flex; flex-wrap: wrap; gap: 8rpx; }
.skill-chip { font-size: 20rpx; background: #f3f4f6; color: #4b5563; padding: 4rpx 12rpx; border-radius: 8rpx; }
.nurse-manage-right { display: flex; flex-direction: column; align-items: center; gap: 12rpx; flex-shrink: 0; }
.status-badge { font-size: 22rpx; font-weight: 500; padding: 4rpx 16rpx; border-radius: 8rpx; }
.badge-green { background: #dcfce7; color: #16a34a; }
.badge-red { background: #fee2e2; color: #dc2626; }
.phone-btn { width: 52rpx; height: 52rpx; border-radius: 50%; background: #f0fdf4; border: 2rpx solid #bbf7d0; display: flex; align-items: center; justify-content: center; }
.phone-icon { width: 28rpx; height: 28rpx; }

/* ========== Workspace ========== */
.ws-header { padding: 20rpx 28rpx 8rpx; }
.ws-title { font-size: 34rpx; font-weight: bold; color: #1f2937; display: block; }
.ws-subtitle { font-size: 22rpx; color: #6b7280; display: block; margin-top: 4rpx; }
.ws-stats-card { margin: 16rpx 28rpx 0; background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%); border-radius: 20rpx; padding: 28rpx 32rpx; box-shadow: 0 8rpx 24rpx rgba(30, 60, 114, 0.25); }
.ws-stats-title { font-size: 24rpx; color: rgba(255, 255, 255, 0.85); display: block; }
.ws-stats-big-num { font-size: 56rpx; font-weight: bold; color: #fff; display: block; margin: 8rpx 0 20rpx; letter-spacing: 2rpx; }
.ws-stats-row { display: flex; align-items: center; background: rgba(255, 255, 255, 0.15); border-radius: 14rpx; padding: 18rpx 0; backdrop-filter: blur(8rpx); }
.ws-stats-item { flex: 1; text-align: center; }
.ws-stats-item-num { font-size: 34rpx; font-weight: bold; color: #fff; display: block; }
.ws-stats-item-num.green { color: #86efac; }
.ws-stats-item-num.orange { color: #fdba74; }
.ws-stats-item-label { font-size: 22rpx; color: rgba(255, 255, 255, 0.8); display: block; margin-top: 4rpx; }
.ws-stats-divider { width: 2rpx; height: 50rpx; background: rgba(255, 255, 255, 0.25); }
.ws-tools-card { margin: 20rpx 24rpx 0; background: #fff; border-radius: 20rpx; padding: 28rpx 32rpx; box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06); }
.ws-tools-title { display: block; font-size: 28rpx; font-weight: 700; color: #1f2937; margin-bottom: 32rpx; }
.ws-tool-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 48rpx 0; }
.ws-tool { display: flex; flex-direction: column; align-items: center; gap: 16rpx; transition: opacity .15s; }
.ws-tool:active { opacity: 0.6; }
.ws-tool-icon-wrap { width: 80rpx; height: 80rpx; display: flex; align-items: center; justify-content: center; }
.ws-tool-img { width: 56rpx; height: 56rpx; }
.ws-tool-label { font-size: 24rpx; color: #4b5563; text-align: center; white-space: nowrap; }
.blue-bg { background: #dbeafe; }
.green-bg { background: #dcfce7; }
.red-bg { background: #fee2e2; }
.yellow-bg { background: #fef3c7; }
.purple-bg { background: #ede9fe; }
.orange-bg { background: #ffedd5; }

/* ========== Finance Tab ========== */
.finance-overview-cards { display: flex; gap: 16rpx; padding: 0 28rpx 24rpx; }
.finance-ov-card { flex: 1; padding: 24rpx 16rpx; border-radius: 20rpx; color: #fff; text-align: center; }
.finance-ov-blue { background: linear-gradient(135deg, #1e3c72, #2a5298); }
.finance-ov-green { background: linear-gradient(135deg, #11998e, #38ef7d); }
.finance-ov-purple { background: linear-gradient(135deg, #667eea, #764ba2); }
.finance-ov-num { font-size: 32rpx; font-weight: bold; display: block; margin-bottom: 6rpx; }
.finance-ov-label { font-size: 22rpx; opacity: 0.9; display: block; }
.finance-quick-actions { display: flex; gap: 16rpx; padding: 0 28rpx 24rpx; }
.finance-action-btn { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 12rpx; padding: 24rpx; background: #fff; border-radius: 20rpx; box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06); }
.finance-action-btn:active { transform: scale(0.96); }
.finance-action-icon { width: 48rpx; height: 48rpx; }
.finance-action-text { font-size: 24rpx; color: #374151; font-weight: 500; }

/* ========== Transaction Card ========== */
.transaction-card { display: flex; justify-content: space-between; align-items: center; background: #fff; border-radius: 16rpx; margin: 0 24rpx 12rpx; padding: 24rpx; box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04); }
.transaction-left { flex: 1; }
.transaction-title { font-size: 26rpx; font-weight: 600; color: #1f2937; display: block; }
.transaction-meta { font-size: 22rpx; color: #9ca3af; display: block; margin-top: 6rpx; }
.transaction-amount { font-size: 32rpx; font-weight: bold; color: #22c55e; flex-shrink: 0; }

/* ========== Mine Tab ========== */
.mine-header { background: linear-gradient(180deg, #1e3c72, #2a5298); padding: 28rpx 28rpx 120rpx; }
.mine-user-row { display: flex; align-items: center; gap: 24rpx; }
.mine-avatar { width: 112rpx; height: 112rpx; border-radius: 50%; border: 4rpx solid #fff; background: rgba(255, 255, 255, 0.2); display: flex; align-items: center; justify-content: center; }
.mine-avatar-text { font-size: 44rpx; font-weight: bold; color: #fff; }
.mine-user-info { display: flex; flex-direction: column; }
.mine-user-name { font-size: 40rpx; font-weight: bold; color: #fff; display: block; }
.mine-user-role { font-size: 24rpx; color: #bfdbfe; display: block; margin-top: 4rpx; }
.mine-stats-card { margin: -80rpx 28rpx 24rpx; background: #fff; border-radius: 20rpx; padding: 24rpx; display: flex; text-align: center; box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.08); }
.mine-stat-item { flex: 1; }
.mine-stat-num { font-size: 36rpx; font-weight: bold; color: #1f2937; display: block; }
.mine-stat-label { font-size: 22rpx; color: #6b7280; display: block; margin-top: 4rpx; }
.mine-tools-card { margin: 0 28rpx 24rpx; background: #fff; border-radius: 20rpx; padding: 24rpx; box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04); }
.mine-tools-title { font-size: 26rpx; font-weight: bold; color: #374151; display: block; margin-bottom: 20rpx; }
.mine-tools-grid { display: flex; flex-wrap: wrap; gap: 16rpx; }
.mine-tool-item { flex: 1; min-width: 100rpx; text-align: center; }
.mine-tool-icon { width: 72rpx; height: 72rpx; border-radius: 14rpx; margin: 0 auto 10rpx; display: flex; align-items: center; justify-content: center; }
.mine-tool-img { width: 40rpx; height: 40rpx; }
.mine-tool-text { font-size: 22rpx; color: #4b5563; }
.mine-settings-card { margin: 0 28rpx 24rpx; background: #fff; border-radius: 20rpx; overflow: hidden; box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06); }
.mine-settings-item { display: flex; justify-content: space-between; align-items: center; padding: 28rpx; border-bottom: 1rpx solid #f9fafb; }
.mine-settings-item:last-child { border-bottom: none; }
.mine-settings-label { font-size: 28rpx; color: #374151; }
.mine-settings-arrow { width: 28rpx; height: 28rpx; }
.mine-settings-logout { justify-content: center; }
.mine-logout-text { font-size: 28rpx; font-weight: bold; color: #ef4444; }

/* ========== Tab Bar ========== */
.tab-bar { position: fixed; bottom: 0; left: 0; right: 0; z-index: 50; height: 120rpx; padding-bottom: env(safe-area-inset-bottom); background: #fff; border-top: 2rpx solid #e5e7eb; display: flex; align-items: center; justify-content: space-around; box-shadow: 0 -6rpx 24rpx rgba(15, 23, 42, 0.06); }
.tab-bar-item { display: flex; flex-direction: column; align-items: center; justify-content: center; flex: 1; height: 100%; }
.tab-bar-icon { width: 48rpx; height: 48rpx; margin-bottom: 4rpx; -webkit-mask-size: contain; mask-size: contain; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat; -webkit-mask-position: center; mask-position: center; }
.tab-bar-label { font-size: 20rpx; color: #6b7280; }
.tab-active .tab-bar-label { color: var(--admin-primary); font-weight: 600; }

.bottom-space { height: 44rpx; }

/* ========== Detail Page ========== */
.detail-page { background: #f4f6f9; }
.detail-scroll { box-sizing: border-box; }
.box-title { display: block; font-size: 28rpx; font-weight: 700; color: #1f2937; margin-bottom: 14rpx; }
.box-head-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14rpx; }
.box-head-row .box-title { margin-bottom: 0; }
.box-order-no { font-size: 22rpx; color: #9ca3af; font-weight: 500; }
.box-nurse-name { font-size: 22rpx; color: var(--admin-primary); font-weight: 500; }
.detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6rpx 12rpx; }
.clickable { text-decoration: underline; text-underline-offset: 4rpx; }

/* ========== Sub Page Detail Rows ========== */
.sub-detail-rows { display: flex; flex-direction: column; gap: 14rpx; margin-top: 16rpx; }
.sub-detail-row { display: flex; align-items: flex-start; gap: 16rpx; }
.sub-detail-label { font-size: 24rpx; color: #9ca3af; width: 120rpx; flex-shrink: 0; }
.sub-detail-value { font-size: 24rpx; color: #374151; flex: 1; }
.sub-detail-value.mono { font-family: monospace; letter-spacing: 1rpx; }
.sub-btn-row { display: flex; gap: 12rpx; margin-top: 16rpx; padding-top: 16rpx; border-top: 2rpx solid #f3f4f6; }

/* ========== Buttons ========== */
.btn { flex: 1; height: 78rpx; border-radius: 14rpx; text-align: center; line-height: 78rpx; font-size: 26rpx; font-weight: 600; margin-top: 12rpx; }
.btn.reject { background: #fee2e2; color: #dc2626; border: 1rpx solid #fecaca; }
.btn.pass { background: #16a34a; color: #fff; }
.btn.wide { background: linear-gradient(135deg, #1e3c72, #2a5298); color: #fff; box-shadow: 0 10rpx 24rpx rgba(30, 60, 114, 0.28); }

/* ========== Profile Card ========== */
.profile-card { background: #fff; border-radius: 20rpx; margin: 24rpx 24rpx 16rpx; overflow: hidden; box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04); }
.profile-banner { height: 140rpx; background: linear-gradient(135deg, #3b82f6, #2563eb); }
.admin-banner { background: linear-gradient(135deg, #1e3c72, #2a5298); }
.profile-body { display: flex; flex-direction: column; align-items: center; padding: 0 28rpx 28rpx; margin-top: -70rpx; }
.profile-avatar-lg { width: 140rpx; height: 140rpx; border-radius: 50%; background: linear-gradient(135deg, var(--admin-primary), var(--admin-primary-light)); border: 8rpx solid #fff; display: flex; align-items: center; justify-content: center; }
.profile-avatar-char { font-size: 56rpx; color: #fff; font-weight: bold; }
.profile-name { font-size: 38rpx; font-weight: bold; color: #1f2937; margin-top: 16rpx; }
.profile-id { font-size: 22rpx; color: #6b7280; margin-top: 4rpx; }
.profile-stats-row { display: flex; width: 100%; justify-content: space-around; margin-top: 24rpx; padding-top: 24rpx; border-top: 2rpx solid #f3f4f6; }
.profile-stat-item { text-align: center; }
.profile-stat-num { font-size: 34rpx; font-weight: bold; color: #1f2937; display: block; }
.profile-stat-num.green { color: #22c55e; }
.profile-stat-num.red { color: #ef4444; }
.profile-stat-label { font-size: 22rpx; color: #9ca3af; }
.section-box { padding: 0 24rpx 24rpx; }
.section-label { font-size: 26rpx; font-weight: bold; color: #1f2937; display: block; margin-bottom: 16rpx; }
.skills-wrap { display: flex; flex-wrap: wrap; gap: 10rpx; }

/* ========== History Orders ========== */
.history-order-list { background: #fff; border-radius: 16rpx; overflow: hidden; box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04); }
.history-order-item { display: flex; justify-content: space-between; align-items: center; padding: 20rpx 24rpx; border-bottom: 2rpx solid #f3f4f6; }
.history-order-item:last-child { border-bottom: none; }
.history-order-left { flex: 1; margin-right: 16rpx; }
.history-service-name { display: block; font-size: 26rpx; font-weight: 600; color: #1f2937; margin-bottom: 6rpx; }
.history-meta-text { display: block; font-size: 22rpx; color: #6b7280; line-height: 1.5; }

/* ========== Analytics Cards ========== */
.analytics-card { margin: 0 24rpx 16rpx; border-radius: 20rpx; padding: 28rpx 24rpx; color: #fff; }
.analytics-blue { background: linear-gradient(135deg, #1e3c72, #2a5298); }
.analytics-green { background: linear-gradient(135deg, #11998e, #38ef7d); }
.analytics-orange { background: linear-gradient(135deg, #fa8c16, #fadb14); }
.analytics-card-title { font-size: 28rpx; font-weight: 600; display: block; margin-bottom: 20rpx; opacity: 0.95; }
.analytics-row { display: flex; gap: 24rpx; }
.analytics-item { flex: 1; text-align: center; background: rgba(255, 255, 255, 0.15); border-radius: 14rpx; padding: 18rpx 8rpx; }
.analytics-num { font-size: 32rpx; font-weight: bold; display: block; margin-bottom: 6rpx; }
.analytics-label { font-size: 22rpx; opacity: 0.85; display: block; }

/* ========== Report Buttons ========== */
.report-btn-list { display: flex; flex-direction: column; gap: 8rpx; }

/* ========== Form Group ========== */
.form-group { margin-bottom: 20rpx; }
.form-label { font-size: 24rpx; color: #6b7280; display: block; margin-bottom: 8rpx; }
.form-input { width: 100%; border: 2rpx solid #e5e7eb; border-radius: 14rpx; padding: 0 24rpx; height: 80rpx; font-size: 26rpx; box-sizing: border-box; background: #f9fafb; }

/* 班组创建表单 */
.form-rows { display: flex; flex-direction: column; gap: 16rpx; }
.form-row-item { display: flex; flex-direction: column; gap: 6rpx; }
.form-row-label { font-size: 24rpx; color: #6b7280; font-weight: 500; }
.form-row-input { height: 72rpx; background: #f9fafb; border: 2rpx solid #f3f4f6; border-radius: 12rpx; padding: 0 20rpx; font-size: 26rpx; color: #1f2937; line-height: 72rpx; }
.picker-display { color: #9ca3af; }
.shift-pattern-row { display: flex; gap: 12rpx; }
.sp-btn { flex: 1; height: 72rpx; border-radius: 12rpx; background: #f3f4f6; display: flex; align-items: center; justify-content: center; }
.sp-btn:active { transform: scale(0.97); }
.sp-active { background: linear-gradient(135deg, #7c3aed, #a855f7); }
.sp-text { font-size: 26rpx; font-weight: 600; color: #6b7280; }
.sp-active .sp-text { color: #fff; }
.member-chips { display: flex; flex-wrap: wrap; gap: 10rpx; }
.member-chip { display: flex; align-items: center; gap: 6rpx; background: #ede9fe; padding: 8rpx 16rpx; border-radius: 20rpx; }
.member-chip-text { font-size: 24rpx; color: #7c3aed; font-weight: 500; }
.member-chip-remove { font-size: 22rpx; color: #a78bfa; }
.add-chip { background: #f3f4f6; }
.add-chip .member-chip-text { color: #6b7280; }
.form-btn-row { display: flex; gap: 12rpx; margin-top: 20rpx; }
.form-btn-cancel { flex: 1; height: 80rpx; border-radius: 16rpx; background: #f3f4f6; display: flex; align-items: center; justify-content: center; }
.form-btn-submit { flex: 2; height: 80rpx; border-radius: 16rpx; background: linear-gradient(135deg, #7c3aed, #a855f7); display: flex; align-items: center; justify-content: center; }
.form-btn-submit:active { transform: scale(0.97); }
.form-btn-text { font-size: 28rpx; font-weight: 600; color: #6b7280; }
.popup-mask-simple { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.4); z-index: 2000; display: flex; align-items: flex-end; }
.popup-sheet-simple { width: 100%; background: #fff; border-radius: 24rpx 24rpx 0 0; padding: 24rpx; padding-bottom: calc(24rpx + env(safe-area-inset-bottom)); max-height: 60vh; }
.member-pick-item { display: flex; justify-content: space-between; align-items: center; padding: 16rpx 8rpx; border-bottom: 1rpx solid #f9fafb; }
.member-pick-item:active { background: #f9fafb; }
.member-pick-name { font-size: 28rpx; font-weight: 600; color: #1f2937; }
.member-pick-meta { font-size: 22rpx; color: #9ca3af; }

/* ========== Date Picker Modal ========== */
.dp-mask { position: fixed; top: 0; left: 0; right: 0; bottom: 0; z-index: 999; background: rgba(0,0,0,0.45); display: flex; align-items: flex-end; justify-content: center; }
.dp-sheet { width: 100%; max-width: 750rpx; background: #fff; border-radius: 32rpx 32rpx 0 0; padding: 32rpx 28rpx calc(32rpx + env(safe-area-inset-bottom)); }
.dp-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 28rpx; padding-bottom: 20rpx; border-bottom: 1rpx solid #f3f4f6; }
.dp-title { font-size: 30rpx; font-weight: 700; color: #1f2937; }
.dp-close { font-size: 32rpx; color: #9ca3af; padding: 8rpx; }
.dp-month-nav { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24rpx; padding: 0 16rpx; }
.dp-arrow { font-size: 36rpx; color: #374151; padding: 8rpx 20rpx; border-radius: 12rpx; }
.dp-arrow:active { background: #f3f4f6; }
.dp-arrow.disabled { color: #d1d5db; }
.dp-month-label { font-size: 30rpx; font-weight: 700; color: #1f2937; }
.dp-weekdays { display: grid; grid-template-columns: repeat(7, 1fr); text-align: center; margin-bottom: 12rpx; }
.dp-wd { font-size: 22rpx; color: #9ca3af; }
.dp-days { display: grid; grid-template-columns: repeat(7, 1fr); gap: 8rpx 0; }
.dp-day-cell { display: flex; align-items: center; justify-content: center; height: 72rpx; }
.dp-day-text { font-size: 28rpx; color: #374151; width: 64rpx; height: 64rpx; display: flex; align-items: center; justify-content: center; border-radius: 50%; }
.dp-day-cell.selected .dp-day-text { background: #3b82f6; color: #fff; }
.dp-day-cell.disabled .dp-day-text { color: #d1d5db; }
.dp-day-cell.range-start .dp-day-text, .dp-day-cell.range-end .dp-day-text { background: #3b82f6; color: #fff; }
.dp-day-cell.range-between { background: #eff6ff; }
.dp-range-tabs { display: flex; align-items: center; justify-content: center; gap: 16rpx; margin-bottom: 24rpx; }
.dp-range-tab { display: flex; flex-direction: column; align-items: center; padding: 16rpx 28rpx; border-radius: 12rpx; background: #f3f4f6; min-width: 200rpx; }
.dp-range-tab.active { background: #eff6ff; border: 2rpx solid #3b82f6; }
.dp-range-label { font-size: 22rpx; color: #9ca3af; }
.dp-range-date { font-size: 26rpx; font-weight: 600; color: #1f2937; margin-top: 4rpx; }
.dp-range-tab.active .dp-range-date { color: #3b82f6; }
.dp-range-arrow { font-size: 28rpx; color: #9ca3af; }
.dp-range-footer { display: flex; justify-content: center; margin-top: 24rpx; padding-top: 20rpx; border-top: 1rpx solid #f3f4f6; }
.dp-range-confirm-btn { padding: 16rpx 120rpx; background: #3b82f6; color: #fff; font-size: 28rpx; font-weight: 500; border-radius: 16rpx; text-align: center; }
.dp-range-confirm-btn:active { background: #2563eb; }
.date-nav-range { flex: 1; }
.dp-month-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20rpx; }
.dp-month-cell { display: flex; align-items: center; justify-content: center; height: 80rpx; border-radius: 16rpx; background: #f9fafb; }
.dp-month-cell:active { background: #e5e7eb; }
.dp-month-cell.selected { background: #3b82f6; }
.dp-month-cell.selected .dp-month-text { color: #fff; }
.dp-month-cell.disabled { opacity: 0.35; }
.dp-month-text { font-size: 28rpx; font-weight: 500; color: #374151; }
</style>
