<template>
  <view class="page">
    <!-- 自定义导航栏：兼容 H5、App、小程序 -->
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
        <view v-if="activeTab === 'audit'" class="home-header">
          <view class="home-user-row">
            <view class="home-user-left">
              <view class="home-avatar">
                <text class="home-avatar-text">{{ (userInfo.name || '质检').slice(0, 1) }}</text>
              </view>
              <view class="home-user-info">
                <text class="home-user-name">{{ userInfo.name || '张质检' }}</text>
                <text class="home-user-sub">欢迎回来，今日质检一切顺利！</text>
              </view>
            </view>
            <view class="home-actions">
              <view class="icon-btn" @click="handleScan">
                <image src="/static/manager/icon-scan.png" class="action-icon-img" mode="aspectFit" />
              </view>
            </view>
          </view>
        </view>

        <view v-if="activeTab === 'audit'" class="stats-cards">
          <view class="stat-card-mini" @click="switchTab('orders')">
            <text class="stat-mini-num blue">{{ qcStats.totalOrders }}</text>
            <text class="stat-mini-label">订单</text>
          </view>
          <view class="stat-card-mini" @click="openList('pending')">
            <text class="stat-mini-num orange">{{ qcStats.pendingAudit }}</text>
            <text class="stat-mini-label">待审核</text>
          </view>
          <view class="stat-card-mini" @click="openList('audited')">
            <text class="stat-mini-num green">{{ qcStats.approved + qcStats.rejected }}</text>
            <text class="stat-mini-label">已审核</text>
          </view>
          <view class="stat-card-mini" @click="openSubPage('PENDING_REVIEW')">
            <text class="stat-mini-num indigo">{{ qcStats.completed }}</text>
            <text class="stat-mini-label">待评价</text>
          </view>
        </view>

        <template v-if="activeTab === 'audit'">

          <view class="search-wrap"><input v-model="searchKey" class="search" placeholder="搜索订单号/服务项/姓名/护工" placeholder-class="search-placeholder" @input="onAuditSearchInput" /></view>
          <view class="section-title">待审核日志</view>
          <view v-if="auditLoading && filteredPending.length === 0" class="empty">加载中...</view>
          <view v-else-if="filteredPending.length === 0" class="empty">暂无匹配任务</view>
          <view v-for="item in filteredPending" :key="item.id" class="log-card" @click="openLogDetail(item)">
            <view class="log-top"><text class="log-name">{{ item.serviceName ? `${item.serviceName} · ` : '' }}{{ item.nurseName || '未分配护工' }}</text><text class="tag pending">待审核</text></view>
            <view class="log-grid">
              <text class="meta">姓名：{{ item.patientName || '-' }}</text>
              <text class="meta">性别：{{ item.patientGender || '-' }}</text>
              <text class="meta">年龄：{{ item.patientAge || '-' }}</text>
              <text class="meta">医院：{{ item.hospitalName || '-' }}</text>
              <text class="meta">科室：{{ item.departmentName || '-' }}</text>
              <text class="meta">床位：{{ item.bedNumber ? `${item.bedNumber}床` : '-' }}</text>
            </view>
            <view class="log-box" :class="item.isAbnormal ? 'log-box-abnormal' : ''">
              <view class="log-box-head">
                <text class="log-box-title">{{ formatDateTime(item.serviceTime) }}</text>
                <text :class="['log-task-tag', item.isAbnormal ? 'log-task-tag-abnormal' : '']">{{ item.careItems || '日常护理' }}</text>
              </view>
              <text class="log-content ellipsis-1">{{ item.content || '暂无内容' }}</text>
            </view>
            <view class="log-card-actions">
              <view class="btn reject btn-sm" @click.stop="audit(item, 'REJECTED')">驳回</view>
              <view class="btn pass btn-sm" @click.stop="audit(item, 'APPROVED')">通过</view>
            </view>
          </view>
          <view v-if="activeTab === 'audit' && filteredPending.length > 0" class="load-more-tip">
            {{ auditHasMore ? (auditLoadingMore ? '加载更多中...' : '上滑加载更多') : '没有更多了' }}
          </view>
        </template>

        <template v-if="activeTab === 'orders'">
          <view class="order-filter-box">
            <view class="order-search-bar">
              <view class="order-search-wrap">
                <image class="search-icon-img" src="/static/images/icon-search.png" mode="aspectFit" />
                <input v-model="searchKey" class="order-search-input" placeholder="搜索订单号/服务项/姓名/医院/科室/床位/护工" placeholder-class="order-search-placeholder" @input="onOrderSearch" />
                <text v-if="searchKey" class="order-search-clear" @click="searchKey = ''; onOrderSearch()">✕</text>
              </view>
            </view>
            <view class="order-tabs">
              <view class="order-tab order-tab-pinned" :class="{ 'order-tab-active': orderStatusFilter === 'ALL' }" @click="setOrderStatusFilter('ALL')">全部</view>
              <scroll-view scroll-x class="order-tabs-scroll" @scroll="onOrderTabScroll">
                <view class="order-tabs-scroll-inner">
                  <view v-for="tab in qcOrderTabs.slice(1)" :key="tab.key" class="order-tab" :class="{ 'order-tab-active': orderStatusFilter === tab.key }" @click="setOrderStatusFilter(tab.key)">{{ tab.label }}</view>
                </view>
              </scroll-view>
              <image class="order-tab-arrow" :class="{ 'order-tab-arrow-hide': orderTabScrolledEnd }" src="/static/manager/icon-arrow-right.png" mode="aspectFit" />
            </view>
          </view>
          <view v-if="filteredOrders.length === 0 && !orderLoading" class="empty">暂无订单数据</view>
          <view v-for="order in filteredOrders" :key="order.id" class="order-card" :style="{ borderLeftColor: getStatusBorderColor(order.status) }" @click="openOrderDetail(order)">
            <view class="card-body">
              <view class="card-content">
                <view class="order-card-top">
                  <text class="order-card-title">{{ order.serviceName || '护理服务' }}{{ order.nurseName ? ' · ' + order.nurseName : '' }}</text>
                  <text :class="['order-badge', getOrderStatusClass(order.status)]">{{ mapOrderStatus(order.status) }}</text>
                </view>
                <view class="order-detail-rows">
                  <view class="detail-row">
                    <image class="detail-icon-img" src="/static/manager/order-patient.png" mode="aspectFit" />
                    <text class="detail-text">{{ order.patientName || '未知' }}{{ order.patientGender ? ' · ' + order.patientGender : '' }}{{ order.patientAge ? ' · ' + order.patientAge + '岁' : '' }}</text>
                  </view>
                  <view class="detail-row">
                    <image class="detail-icon-img" src="/static/manager/order-notes.png" mode="aspectFit" />
                    <text class="detail-text-secondary">{{ order.orderNo || order.id }}</text>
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
                  <view class="action-btn action-btn-outline">
                    <text class="action-btn-text">详情</text>
                  </view>
                </view>
              </view>
              <view class="card-arrow-col">
                <image class="card-arrow" src="/static/manager/icon-arrow-right.png" mode="aspectFit" />
              </view>
            </view>
          </view>
          <view class="load-more-tip" v-if="filteredOrders.length > 0">
            <text v-if="orderLoading">加载中...</text>
            <text v-else-if="orderNoMore">— 已加载全部 —</text>
            <text v-else @click="loadMoreOrders">上滑加载更多</text>
          </view>
        </template>

        <template v-if="activeTab === 'nurses'">
          <view class="nurse-filter-box">
            <view class="nurse-search-wrap">
              <image class="search-icon-img" src="/static/images/icon-search.png" mode="aspectFit" />
              <input class="nurse-search-input" v-model="searchKey" placeholder="搜索护工姓名/标签" placeholder-class="nurse-search-placeholder" />
              <text v-if="searchKey" class="nurse-search-clear" @click="searchKey = ''">✕</text>
            </view>
            <view class="nurse-filter-tabs">
              <text :class="['nurse-filter-tab', nurseStatus === '' && 'active']" @click="setNurseStatus('')">全部</text>
              <text :class="['nurse-filter-tab', nurseStatus === 'IDLE' && 'active']" @click="setNurseStatus('IDLE')">空闲</text>
              <text :class="['nurse-filter-tab', nurseStatus === 'BUSY' && 'active']" @click="setNurseStatus('BUSY')">服务中</text>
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

        <template v-if="activeTab === 'workspace'">
          <view class="ws-header">
            <text class="ws-title">工作区</text>
            <text class="ws-subtitle">常用功能与工具</text>
          </view>

          <view class="ws-stats-card">
            <text class="ws-stats-title">本月稽核单量</text>
            <text class="ws-stats-big-num">{{ wsStats.monthlyAuditCount }}</text>
            <view class="ws-stats-row">
              <view class="ws-stats-item">
                <text class="ws-stats-item-num green">{{ wsStats.passRate }}%</text>
                <text class="ws-stats-item-label">合格率</text>
              </view>
              <view class="ws-stats-divider" />
              <view class="ws-stats-item">
                <text class="ws-stats-item-num orange">{{ wsStats.pendingCount }}</text>
                <text class="ws-stats-item-label">待处理</text>
              </view>
            </view>
          </view>

          <view class="ws-tools-card">
            <view class="ws-tool-grid">
              <view class="ws-tool" v-for="tool in workspaceTools" :key="tool.key" @click="openSubPage(tool.key)">
                <view :class="['ws-tool-icon', tool.color || 'blue-bg']">
                  <image :src="tool.icon" class="ws-tool-img" mode="aspectFit" />
                </view>
                <text class="ws-tool-label">{{ tool.label }}</text>
              </view>
            </view>
          </view>
        </template>

        <!-- 班组评分 Tab -->
        <template v-if="activeTab === 'teams'">
          <view class="team-score-header">
            <text class="team-score-title">班组质量评分</text>
            <text class="team-score-sub">对班组整体服务质量进行评分</text>
          </view>

          <!-- 月份选择 -->
          <view class="card team-month-nav">
            <view class="tm-btn" @click="teamMonthOffset--; loadTeamScores()"><text class="tm-btn-text">‹</text></view>
            <text class="tm-label">{{ teamScoreMonth }}</text>
            <view class="tm-btn" @click="teamMonthOffset++; loadTeamScores()"><text class="tm-btn-text">›</text></view>
          </view>

          <!-- 班组列表 -->
          <view v-if="teamScoreLoading" class="card empty"><text class="empty-tip-sm">加载中...</text></view>
          <view v-else-if="teamList.length === 0" class="card empty"><text class="empty-tip-sm">暂无班组数据</text></view>
          <view v-else v-for="t in teamList" :key="t.teamId || t.id" class="card team-score-card">
            <view class="tsc-header">
              <view>
                <text class="tsc-name">{{ t.teamName || '班组' }}</text>
                <text class="tsc-hospital">{{ t.hospitalName }} · {{ t.departmentName }}</text>
              </view>
              <view v-if="t.overallScore" class="tsc-score-badge">
                <text class="tsc-score-num">{{ t.overallScore.toFixed(1) }}</text>
                <text class="tsc-score-label">综合</text>
              </view>
            </view>

            <!-- 已有评分显示 -->
            <view v-if="t.overallScore" class="tsc-scores">
              <view class="tsc-score-item">
                <text class="tsc-si-label">服务质量</text>
                <view class="tsc-si-bar"><view class="tsc-si-fill" :style="{ width: (t.serviceQualityScore||0)*20+'%' }"></view></view>
                <text class="tsc-si-num">{{ (t.serviceQualityScore||0).toFixed(1) }}</text>
              </view>
              <view class="tsc-score-item">
                <text class="tsc-si-label">交班质量</text>
                <view class="tsc-si-bar"><view class="tsc-si-fill fill-blue" :style="{ width: (t.handoverQualityScore||0)*20+'%' }"></view></view>
                <text class="tsc-si-num">{{ (t.handoverQualityScore||0).toFixed(1) }}</text>
              </view>
              <view class="tsc-score-item">
                <text class="tsc-si-label">响应速度</text>
                <view class="tsc-si-bar"><view class="tsc-si-fill fill-green" :style="{ width: (t.responseTimeScore||0)*20+'%' }"></view></view>
                <text class="tsc-si-num">{{ (t.responseTimeScore||0).toFixed(1) }}</text>
              </view>
              <view v-if="t.comments" class="tsc-comments">
                <text class="tsc-comments-label">评语：</text>
                <text class="tsc-comments-text">{{ t.comments }}</text>
              </view>
            </view>

            <!-- 评分操作按钮 -->
            <view class="tsc-actions">
              <view class="tsc-btn tsc-btn-score" @click="openTeamScoreForm(t)">
                <text class="tsc-btn-text">{{ t.overallScore ? '修改评分' : '评分' }}</text>
              </view>
              <view class="tsc-btn tsc-btn-logs" @click="openSubPage('TEAM_LOGS'); teamDetailId = t.teamId || t.id">
                <text class="tsc-btn-text-sec">服务日志</text>
              </view>
              <view class="tsc-btn tsc-btn-handover" @click="openSubPage('TEAM_HANDOVERS'); teamDetailId = t.teamId || t.id">
                <text class="tsc-btn-text-sec">交班记录</text>
              </view>
            </view>
          </view>
        </template>

        <!-- 班组评分表单弹窗 -->
        <view v-if="showTeamScoreModal" class="ts-modal-mask" @click="showTeamScoreModal = false">
          <view class="ts-modal" @click.stop>
            <view class="ts-modal-header">
              <text class="ts-modal-title">{{ scoringTeam?.teamName }} - 评分</text>
              <text class="ts-modal-close" @click="showTeamScoreModal = false">✕</text>
            </view>
            <scroll-view scroll-y class="ts-modal-body">
              <view class="ts-form-group" v-for="dim in scoreDimensions" :key="dim.key">
                <text class="ts-form-label">{{ dim.label }}</text>
                <view class="ts-star-row">
                  <view v-for="s in 5" :key="s" class="ts-star" @click="teamScoreForm[dim.key] = s">
                    <text :class="['ts-star-icon', teamScoreForm[dim.key] >= s ? 'ts-star-active' : '']">★</text>
                  </view>
                  <text class="ts-star-val">{{ teamScoreForm[dim.key] || '-' }}/5</text>
                </view>
              </view>
              <view class="ts-form-group">
                <text class="ts-form-label">评语</text>
                <textarea class="ts-textarea" v-model="teamScoreForm.comments" placeholder="请输入整体评价..." :maxlength="500" />
              </view>
              <view class="ts-form-group">
                <text class="ts-form-label">改进建议</text>
                <textarea class="ts-textarea" v-model="teamScoreForm.suggestions" placeholder="请输入改进建议（可选）..." :maxlength="500" />
              </view>
            </scroll-view>
            <view class="ts-modal-footer">
              <view class="ts-btn-cancel" @click="showTeamScoreModal = false"><text class="ts-btn-cancel-text">取消</text></view>
              <view class="ts-btn-submit" :class="{ disabled: teamScoreSubmitting }" @click="submitTeamScore">
                <text class="ts-btn-submit-text">{{ teamScoreSubmitting ? '提交中...' : '提交评分' }}</text>
              </view>
            </view>
          </view>
        </view>

        <template v-if="activeTab === 'mine'">
          <view class="mine-header">
            <view class="mine-user-row">
              <view class="mine-avatar">
                <text class="mine-avatar-text">{{ (userInfo.name || '质检').slice(0, 1) }}</text>
              </view>
              <view class="mine-user-info">
                <text class="mine-user-name">{{ userInfo.name || '张质检' }}</text>
                <text class="mine-user-role">质检经理 · INS-001</text>
              </view>
            </view>
          </view>

          <view class="mine-stats-card">
            <view class="mine-stat-item">
              <text class="mine-stat-num">{{ wsStats.approvedCount }}</text>
              <text class="mine-stat-label">本月通过</text>
            </view>
            <view class="mine-stat-item">
              <text class="mine-stat-num">{{ qcStats.pendingAudit }}</text>
              <text class="mine-stat-label">待办审核</text>
            </view>
            <view class="mine-stat-item">
              <text class="mine-stat-num">{{ reviews.length }}</text>
              <text class="mine-stat-label">评价数</text>
            </view>
          </view>

          <view class="mine-tools-card">
            <text class="mine-tools-title">常用工具</text>
            <view class="mine-tools-grid">
              <view class="mine-tool-item" @click="openSubPage('SATISFACTION')">
                <view class="mine-tool-icon blue-bg"><image class="mine-tool-img" src="/static/manager/shortcut-quality.png" mode="aspectFit" /></view>
                <text class="mine-tool-text">满意度明细</text>
              </view>
              <view class="mine-tool-item" @click="openSubPage('FEE_QUERY')">
                <view class="mine-tool-icon green-bg"><image class="mine-tool-img" src="/static/manager/tool-finance.png" mode="aspectFit" /></view>
                <text class="mine-tool-text">费用查询</text>
              </view>
              <view class="mine-tool-item" @click="openSubPage('REPORTS')">
                <view class="mine-tool-icon orange-bg"><image class="mine-tool-img" src="/static/manager/tool-contract.png" mode="aspectFit" /></view>
                <text class="mine-tool-text">报表导出</text>
              </view>
              <view class="mine-tool-item" @click="openSubPage('STANDARDS')">
                <view class="mine-tool-icon purple-bg"><image class="mine-tool-img" src="/static/manager/tool-help.png" mode="aspectFit" /></view>
                <text class="mine-tool-text">服务标准</text>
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
            <view class="mine-settings-item" @click="openSubPage('BIND_CARD')">
              <text class="mine-settings-label">我的银行卡</text>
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

    <template v-else>
      <view class="detail-page">
        <scroll-view scroll-y class="detail-scroll" :style="{ height: `calc(100vh - ${navBarTotalHeight}px)` }" :show-scrollbar="false" :lower-threshold="120" @scrolltolower="onDetailScrollToLower">
          <template v-if="currentView === 'logDetail' && selectedLog">
            <!-- 订单信息 -->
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
                <text class="meta">服务：{{ selectedLog.serviceName || '护理服务' }}</text>
                <text class="meta">服务天数：{{ selectedLog.days ? selectedLog.days + '天' : '-' }}</text>
                <text v-if="selectedLog.startDate" class="meta detail-grid-full">服务开始时间：{{ formatOrderDate(selectedLog.startDate) }}</text>
                <text v-if="selectedLog.endDate" class="meta detail-grid-full">服务结束时间：{{ formatOrderDate(selectedLog.endDate) }}</text>
                <view v-if="logContactPhone" class="detail-grid-full qc-contact-phone" @click="callNurse(logContactPhone)">
                  <image class="qc-contact-phone-icon" src="/static/manager/icon-phone.png" mode="aspectFit" />
                  <text class="qc-contact-phone-text">{{ logContactPhone }}</text>
                </view>
                <view v-if="selectedLog.patientCondition || selectedLog.orderNotes || selectedLog.dispatchRemark" class="detail-grid-full condition-inline">
                  <view v-if="selectedLog.patientCondition" class="condition-item">
                    <text class="condition-tag dispatch">患者病况</text>
                    <text class="condition-text">{{ selectedLog.patientCondition }}</text>
                  </view>
                  <view v-if="selectedLog.orderNotes" class="condition-item">
                    <text class="condition-tag dispatch">下单备注</text>
                    <text class="condition-text">{{ selectedLog.orderNotes }}</text>
                  </view>
                  <view v-if="selectedLog.dispatchRemark" class="condition-item">
                    <text class="condition-tag dispatch">指派备注</text>
                    <text class="condition-text">{{ selectedLog.dispatchRemark }}</text>
                  </view>
                </view>
              </view>
              <view class="nurse-info-card" @click="openNurseFromLog(selectedLog)">
                <view class="nurse-info-body">
                  <text class="nurse-info-label">{{ selectedLog.nurseName }}</text>
                  <view class="nurse-info-phone" @click.stop="callNurse(selectedLog.nursePhone)">
                    <image class="nurse-info-phone-icon" src="/static/manager/icon-phone.png" mode="aspectFit" />
                    <text class="nurse-info-phone-text">{{ selectedLog.nursePhone || '暂无电话' }}</text>
                  </view>
                </view>
                <image class="nurse-info-arrow" src="/static/manager/icon-arrow-right.png" mode="aspectFit" />
              </view>
            </view>

            <!-- 护理日志 -->
            <view class="box">
              <view class="box-head-row">
                <text class="box-title">护理日志</text>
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

            <!-- 下发整改要求 -->
            <view class="box">
              <view class="collapse-header" @click="taskExpanded = !taskExpanded">
                <text class="box-title">下发整改要求</text>
                <text class="collapse-arrow" :class="{ 'collapse-arrow-up': taskExpanded }">›</text>
              </view>
              <view v-if="taskExpanded" class="collapse-body">
                <textarea v-model="taskText" class="ta" placeholder="例如：夜间增加一次翻身拍背，重点监测生命体征" />
                <view class="btn wide" @click="submitTask">下发任务并通知护工</view>
              </view>
              <!-- 整改记录列表 -->
              <view v-if="logTasks.length > 0" class="rectification-list">
                <view class="rectification-collapse-header" @click="logTasksExpanded = !logTasksExpanded">
                  <view class="rectification-title-row">
                    <text class="box-title" style="margin-bottom:0;">整改记录</text>
                    <text class="collapse-arrow" :class="{ 'collapse-arrow-up': logTasksExpanded }">›</text>
                  </view>
                  <view class="rectification-count-row">
                    <view class="rectification-count-chip pending">待处理 {{ logTasks.filter(t => t.status !== 'COMPLETED').length }}</view>
                    <view class="rectification-count-chip done">已完成 {{ logTasks.filter(t => t.status === 'COMPLETED').length }}</view>
                  </view>
                </view>
                <view v-if="logTasksExpanded">
                  <view v-for="(task, idx) in logTasks" :key="task.id" :class="['rectification-item', task.status === 'COMPLETED' ? 'rectification-item-done' : '']">
                    <view class="rectification-header">
                      <text class="rectification-index">#{{ logTasks.length - idx }}</text>
                      <text class="rectification-time">{{ formatDateTime(task.createdAt) }}</text>
                    </view>
                    <text class="rectification-content">{{ task.content }}</text>
                    <view class="rectification-status-row">
                      <view class="rectification-tag-group">
                        <text :class="['rectification-tag', task.viewedAt ? 'rectification-tag-viewed' : 'rectification-tag-unviewed']">{{ task.viewedAt ? '已查看' : '未查看' }}</text>
                        <text :class="['rectification-tag', task.status === 'COMPLETED' ? 'rectification-tag-done' : 'rectification-tag-pending']">{{ task.status === 'COMPLETED' ? '已完成' : '未完成' }}</text>
                      </view>
                      <text v-if="task.viewedAt" class="rectification-viewed-time">查看于 {{ formatDateTime(task.viewedAt) }}</text>
                    </view>
                    <view v-if="task.nurseReply" class="rectification-reply">
                      <text class="rectification-reply-label">护工回复：</text>
                      <text class="rectification-reply-text">{{ task.nurseReply }}</text>
                    </view>
                    <text v-if="task.completedAt" class="rectification-completed-time">完成于 {{ formatDateTime(task.completedAt) }}</text>
                  </view>
                </view>
              </view>
              <view v-else-if="logTasksLoading" class="rectification-loading">
                <text class="rectification-loading-text">加载中...</text>
              </view>
            </view>
            <view class="btn-row" v-if="['PENDING_AUDIT','PENDING'].includes(selectedLog.status)">
              <view class="btn reject" :class="{ disabled: auditSubmitting }" @click="audit(selectedLog, 'REJECTED')">{{ auditSubmitting ? '处理中...' : '驳回' }}</view>
              <view class="btn pass" :class="{ disabled: auditSubmitting }" @click="audit(selectedLog, 'APPROVED')">{{ auditSubmitting ? '处理中...' : '通过' }}</view>
            </view>
          </template>

          <template v-if="currentView === 'orderDetail' && selectedOrder">
            <view class="box">
              <view class="box-head-row">
                <text class="box-title">订单信息</text>
                <text class="box-order-no">{{ selectedOrder.orderNo || selectedOrder.id }}</text>
              </view>
              <view class="detail-grid">
                <text class="meta">姓名：{{ selectedOrder.patientName || '-' }}</text>
                <text class="meta">性别：{{ selectedOrder.patientGender || '-' }}</text>
                <text class="meta">年龄：{{ selectedOrder.patientAge || '-' }}</text>
                <text class="meta">医院：{{ selectedOrder.hospitalName || '-' }}</text>
                <text class="meta">科室：{{ selectedOrder.departmentName || '-' }}</text>
                <text class="meta">床位：{{ selectedOrder.bedNumber ? `${selectedOrder.bedNumber}床` : '-' }}</text>
                <text class="meta">服务：{{ selectedOrder.serviceName || '护理服务' }}</text>
                <text class="meta">服务天数：{{ selectedOrder.days ? selectedOrder.days + '天' : '-' }}</text>
                <text v-if="selectedOrder.startDate" class="meta detail-grid-full">服务开始时间：{{ formatOrderDate(selectedOrder.startDate) }}</text>
                <text v-if="selectedOrder.endDate" class="meta detail-grid-full">服务结束时间：{{ formatOrderDate(selectedOrder.endDate) }}</text>
                <view v-if="selectedOrder.contactPhone" class="detail-grid-full qc-contact-phone" @click="callNurse(selectedOrder.contactPhone)">
                  <image class="qc-contact-phone-icon" src="/static/manager/icon-phone.png" mode="aspectFit" />
                  <text class="qc-contact-phone-text">{{ selectedOrder.contactPhone }}</text>
                </view>
                <view v-if="selectedOrder.patientCondition || selectedOrder.notes || selectedOrder.managerNotes || selectedOrder.dispatchRequirements" class="detail-grid-full condition-inline">
                  <view v-if="selectedOrder.patientCondition" class="condition-item">
                    <text class="condition-tag dispatch">患者病况</text>
                    <text class="condition-text">{{ selectedOrder.patientCondition }}</text>
                  </view>
                  <view v-if="selectedOrder.notes" class="condition-item">
                    <text class="condition-tag dispatch">下单备注</text>
                    <text class="condition-text">{{ selectedOrder.notes }}</text>
                  </view>
                  <view v-if="selectedOrder.managerNotes || selectedOrder.dispatchRequirements" class="condition-item">
                    <text class="condition-tag dispatch">指派备注</text>
                    <text class="condition-text">{{ selectedOrder.managerNotes || selectedOrder.dispatchRequirements }}</text>
                  </view>
                </view>
              </view>
              <view class="nurse-info-card" @click="openNurseDetail({ id: selectedOrder.nurseId, name: selectedOrder.nurseName }, 'orderDetail')">
                <view class="nurse-info-body">
                  <text class="nurse-info-label">{{ selectedOrder.nurseName || '-' }}</text>
                  <view class="nurse-info-phone" @click.stop="callNurse(selectedOrder.nursePhone)">
                    <image class="nurse-info-phone-icon" src="/static/manager/icon-phone.png" mode="aspectFit" />
                    <text class="nurse-info-phone-text">{{ selectedOrder.nursePhone || '暂无电话' }}</text>
                  </view>
                </view>
                <image class="nurse-info-arrow" src="/static/manager/icon-arrow-right.png" mode="aspectFit" />
              </view>
            </view>

            <view class="box">
              <view class="box-head-row box-head-clickable" @click="orderLogExpanded = !orderLogExpanded">
                <view class="box-head-left">
                  <text class="box-title">护理日志</text>
                  <text class="meta">共 {{ orderDetailLogs.length }} 条</text>
                </view>
                <image class="box-toggle-arrow" :class="{ expanded: orderLogExpanded }" src="/static/manager/icon-arrow-right.png" mode="aspectFit" />
              </view>
              <view v-if="orderLogExpanded">
                <view v-if="orderDetailLogsLoading" class="empty" style="margin:0;">加载中...</view>
                <view v-else-if="orderDetailLogs.length === 0" class="empty" style="margin:0;">暂无护理日志</view>
                <view v-for="log in orderDetailLogs" :key="log.id" class="log-box" :class="log.isAbnormal ? 'log-box-abnormal' : ''" @click="openLogDetail(log)">
                  <view class="log-box-head">
                    <text class="log-box-title">{{ formatDateTime(log.serviceTime) }}</text>
                    <text :class="['log-task-tag', log.status === 'REJECTED' ? 'log-task-tag-abnormal' : log.status === 'APPROVED' ? 'log-task-tag-approved' : '']">{{ mapLogStatus(log.status) }}</text>
                  </view>
                  <text class="log-content ellipsis-1">{{ log.content || '暂无内容' }}</text>
                  <view class="go-row">
                    <text class="go-order">{{ log.careItems || '日常护理' }}{{ log.nurseName ? ' · ' + log.nurseName : '' }}</text>
                    <text class="go">查看详情 ></text>
                  </view>
                </view>
              </view>
            </view>

            <!-- 用户评价 -->
            <view class="box" v-if="selectedOrder.status === 'COMPLETED' && orderDetailReviews.length > 0">
              <view class="box-head-row">
                <text class="box-title">用户评价</text>
              </view>
              <view v-for="(rv, idx) in orderDetailReviews" :key="rv.id" class="qc-review-block" :class="{ 'qc-review-block-border': idx > 0 }">
                <view class="qc-review-head">
                  <view class="qc-review-type-row">
                    <text class="qc-review-type-tag" v-if="rv.type === 'APPEND'">追评</text>
                    <view class="qc-review-stars">
                      <view v-for="s in 5" :key="s" class="qc-review-star-wrap">
                        <view class="qc-review-star-half qc-review-star-half-l"><text class="qc-review-star-c" :class="{ active: (rv.rating || 5) >= s - 0.5 }">★</text></view>
                        <view class="qc-review-star-half qc-review-star-half-r"><text class="qc-review-star-c" :class="{ active: (rv.rating || 5) >= s }">★</text></view>
                      </view>
                    </view>
                    <text class="qc-review-rating-label">{{ getQcReviewRatingLabel(rv.rating || 5) }}</text>
                  </view>
                  <text class="qc-review-time">{{ formatDateTime(rv.createdAt) }}</text>
                </view>
                <text class="qc-review-comment" v-if="rv.comment">{{ rv.comment }}</text>
                <view class="qc-review-tags" v-if="rv.tags && rv.tags.length">
                  <text v-for="tag in rv.tags" :key="tag" class="qc-review-tag">{{ tag }}</text>
                </view>
              </view>
            </view>
          </template>

          <template v-if="currentView === 'nurseDetail' && selectedNurse">
            <!-- 个人信息卡片 -->
            <view class="profile-card">
              <view class="profile-banner" />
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

            <!-- 技能标签 -->
            <view class="section-box" v-if="toSkills(selectedNurse.skills).length > 0">
              <text class="section-label">技能标签</text>
              <view class="skills-wrap">
                <text class="skill-chip" v-for="(skill, i) in toSkills(selectedNurse.skills)" :key="i">{{ skill }}</text>
              </view>
            </view>

            <!-- 拨打电话 -->
            <view class="section-box" v-if="selectedNurse.phone">
              <view class="btn wide" @click="callNurse(selectedNurse.phone)">拨打电话</view>
            </view>

            <!-- 历史订单 -->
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
                  <text :class="['order-badge', getNurseOrderStatusClass(order.status)]">{{ nurseStatusNameMap[order.status] || order.status }}</text>
                </view>
              </view>
            </view>
          </template>

          <template v-if="currentView === 'listView'">
            <view v-if="reviewList.length === 0 && !listLoading" class="empty">暂无匹配数据</view>
            <view v-if="reviewList.length === 0 && listLoading" class="empty">加载中...</view>
            <view v-for="item in reviewList" :key="item.id" class="log-card" @click="openLogDetail(item)">
              <view class="log-top">
                <text class="log-name">{{ item.serviceName ? `${item.serviceName} · ` : '' }}{{ item.nurseName || '未分配护工' }}</text>
                <text :class="['tag', item.status === 'APPROVED' ? 'done' : item.status === 'REJECTED' ? 'pending' : 'pending']">{{ mapLogStatus(item.status) }}</text>
              </view>
              <view class="log-grid">
                <text class="meta">姓名：{{ item.patientName || '-' }}</text>
                <text class="meta">性别：{{ item.patientGender || '-' }}</text>
                <text class="meta">年龄：{{ item.patientAge || '-' }}</text>
                <text class="meta">医院：{{ item.hospitalName || '-' }}</text>
                <text class="meta">科室：{{ item.departmentName || '-' }}</text>
                <text class="meta">床位：{{ item.bedNumber ? `${item.bedNumber}床` : '-' }}</text>
              </view>
              <view class="log-box" :class="item.isAbnormal ? 'log-box-abnormal' : ''">
                <view class="log-box-head">
                  <text class="log-box-title">{{ formatDateTime(item.serviceTime) }}</text>
                  <text :class="['log-task-tag', item.isAbnormal ? 'log-task-tag-abnormal' : '']">{{ item.careItems || '日常护理' }}</text>
                </view>
                <text class="log-content ellipsis-1">{{ item.content || '暂无内容' }}</text>
              </view>
              <view v-if="['PENDING_AUDIT','PENDING'].includes(item.status)" class="log-card-actions">
                <view class="btn reject btn-sm" @click.stop="audit(item, 'REJECTED')">驳回</view>
                <view class="btn pass btn-sm" @click.stop="audit(item, 'APPROVED')">通过</view>
              </view>
            </view>
            <view v-if="reviewList.length > 0" class="load-more-tip">
              {{ listHasMore ? (listLoading ? '加载更多中...' : '上滑加载更多') : '没有更多了' }}
            </view>
          </template>

          <template v-if="currentView === 'PENDING_REVIEW'">
            <view v-if="completedOrders.length === 0" class="empty">暂无待评价订单</view>
            <view class="box" v-for="order in completedOrders" :key="order.id">
              <view class="box-head-row">
                <text class="box-title" style="margin-bottom:0;">{{ order.serviceName || '护理服务' }}</text>
                <text class="order-badge status-orange">待评价</text>
              </view>
              <view class="sub-detail-rows">
                <view class="sub-detail-row">
                  <text class="sub-detail-label">订单号</text>
                  <text class="sub-detail-value mono">{{ order.orderNo || order.id }}</text>
                </view>
                <view class="sub-detail-row">
                  <text class="sub-detail-label">患者</text>
                  <text class="sub-detail-value">{{ order.patientName || '-' }}{{ order.patientGender ? ' · ' + order.patientGender : '' }}</text>
                </view>
              </view>
            </view>
          </template>

          <template v-if="currentView === 'LEAVE_APPROVAL'">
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
                <view class="btn reject" style="margin-top:0;" @click="mockApprove(l, 'REJECTED')">拒绝</view>
                <view class="btn pass" style="margin-top:0;" @click="mockApprove(l, 'APPROVED')">批准</view>
              </view>
            </view>
          </template>

          <template v-if="currentView === 'NURSE_AUTH'">
            <view v-if="nurses.length === 0" class="empty">暂无待认证护工</view>
            <view class="box" v-for="n in nurses.slice(0, 6)" :key="n.id">
              <view class="box-head-row">
                <view style="display:flex;align-items:center;gap:16rpx;">
                  <view class="nurse-avatar-circle" style="width:72rpx;height:72rpx;">
                    <text class="nurse-avatar-char" style="font-size:28rpx;">{{ (n.name || '护').slice(0, 1) }}</text>
                  </view>
                  <view>
                    <text class="box-title" style="margin-bottom:0;">{{ n.name }}</text>
                    <text class="meta" style="margin-top:2rpx;">工号：{{ n.id }}</text>
                  </view>
                </view>
              </view>
              <view class="sub-detail-rows">
                <view class="sub-detail-row">
                  <text class="sub-detail-label">证件</text>
                  <text class="sub-detail-value">身份证 / 护工证（已上传）</text>
                </view>
              </view>
              <view class="sub-btn-row">
                <view class="btn reject" style="margin-top:0;">退回</view>
                <view class="btn pass" style="margin-top:0;">通过</view>
              </view>
            </view>
          </template>

          <template v-if="currentView === 'COMPLAINT'">
            <view v-if="complaints.length === 0" class="empty">暂无投诉记录</view>
            <view class="box" v-for="c in complaints" :key="c.id">
              <view class="box-head-row">
                <view class="complaint-type-tag">{{ c.complaintType || c.type || '服务投诉' }}</view>
                <text :class="['order-badge', c.status === 'PENDING' ? 'status-red' : 'status-green']">{{ c.status === 'PENDING' ? '待处理' : '已处理' }}</text>
              </view>
              <view class="sub-detail-rows">
                <view class="sub-detail-row">
                  <text class="sub-detail-label">投诉对象</text>
                  <text class="sub-detail-value">{{ c.targetName || c.target || '-' }}</text>
                </view>
                <view class="sub-detail-row">
                  <text class="sub-detail-label">内容</text>
                  <text class="sub-detail-value">{{ c.description || c.desc || '-' }}</text>
                </view>
              </view>
              <view v-if="c.status === 'PENDING'" style="margin-top:16rpx;">
                <view class="btn wide" style="margin-top:0;" @click="markComplaint(c)">标记已处理</view>
              </view>
            </view>
          </template>

          <template v-if="currentView === 'SCHEDULE'">
            <view class="box">
              <text class="box-title">排班管理</text>
              <view class="schedule-overview">
                <view class="schedule-stat">
                  <text class="schedule-stat-num green">{{ idleNurseCount }}</text>
                  <text class="schedule-stat-label">在岗空闲</text>
                </view>
                <view class="schedule-stat">
                  <text class="schedule-stat-num orange">{{ busyNurseCount }}</text>
                  <text class="schedule-stat-label">服务中</text>
                </view>
              </view>
              <view class="calendar"><view class="day" v-for="d in 31" :key="d">{{ d }}</view></view>
            </view>
          </template>

          <template v-if="currentView === 'TRAINING'">
            <view v-if="trainings.length === 0" class="empty">暂无培训记录</view>
            <view class="box" v-for="t in trainings" :key="t.id">
              <view class="box-head-row">
                <text class="box-title" style="margin-bottom:0;">{{ t.title || '护理技能培训' }}</text>
              </view>
              <view class="sub-detail-rows">
                <view class="sub-detail-row">
                  <text class="sub-detail-label">讲师</text>
                  <text class="sub-detail-value">{{ t.teacher || '护理部' }}</text>
                </view>
                <view class="sub-detail-row">
                  <text class="sub-detail-label">进度</text>
                  <view class="progress-bar-wrap">
                    <view class="progress-bar-fill" :style="{ width: (t.progress || 80) + '%' }" />
                  </view>
                  <text class="sub-detail-value" style="width:60rpx;text-align:right;">{{ t.progress || 80 }}%</text>
                </view>
              </view>
            </view>
          </template>

          <template v-if="currentView === 'FEE_QUERY'">
            <view class="fee-cards">
              <view class="fee-card fee-card-total">
                <text class="fee-card-num">¥{{ feeSummary.total }}</text>
                <text class="fee-card-label">本月服务费</text>
              </view>
              <view class="fee-card fee-card-settled">
                <text class="fee-card-num">¥{{ feeSummary.settled }}</text>
                <text class="fee-card-label">已结算</text>
              </view>
              <view class="fee-card fee-card-pending">
                <text class="fee-card-num">¥{{ feeSummary.pending }}</text>
                <text class="fee-card-label">待结算</text>
              </view>
            </view>
          </template>

          <template v-if="currentView === 'STANDARDS'">
            <view class="box">
              <text class="box-title">晨间护理标准</text>
              <view class="standard-list">
                <view class="standard-item"><text class="standard-num">1</text><text class="standard-text">测量并记录体温、血压、心率</text></view>
                <view class="standard-item"><text class="standard-num">2</text><text class="standard-text">协助患者洗漱更衣</text></view>
                <view class="standard-item"><text class="standard-num">3</text><text class="standard-text">病区环境整理及安全检查</text></view>
              </view>
            </view>
            <view class="box">
              <text class="box-title">夜间巡视标准</text>
              <view class="standard-list">
                <view class="standard-item"><text class="standard-num">1</text><text class="standard-text">每2小时巡视一次</text></view>
                <view class="standard-item"><text class="standard-num">2</text><text class="standard-text">管路、床栏、防跌倒检查</text></view>
                <view class="standard-item"><text class="standard-num">3</text><text class="standard-text">异常情况即时上报</text></view>
              </view>
            </view>
          </template>

          <template v-if="currentView === 'SMART_DISPATCH'">
            <view class="box">
              <text class="box-title">智能派单中心</text>
              <view class="schedule-overview">
                <view class="schedule-stat">
                  <text class="schedule-stat-num orange">{{ pendingAssignOrders.length }}</text>
                  <text class="schedule-stat-label">待干预订单</text>
                </view>
                <view class="schedule-stat">
                  <text class="schedule-stat-num green">{{ idleNurseCount }}</text>
                  <text class="schedule-stat-label">空闲护工</text>
                </view>
              </view>
              <view class="btn wide">系统匹配派单</view>
            </view>
          </template>

          <template v-if="currentView === 'HANDOVER'">
            <view v-if="handovers.length === 0" class="empty">暂无交接班记录</view>
            <view class="box" v-for="h in handovers" :key="h.id">
              <view class="box-head-row">
                <text class="box-title" style="margin-bottom:0;">{{ h.departmentName || '外科' }}</text>
                <text class="order-badge status-blue">{{ h.shiftType || '早交晚' }}</text>
                <text class="order-badge" :class="h.status === 'CONFIRMED' ? 'status-green' : h.status === 'SUBMITTED' ? 'status-orange' : 'status-gray'">
                  {{ h.status === 'CONFIRMED' ? '已签收' : h.status === 'SUBMITTED' ? '待审核' : '草稿' }}
                </text>
              </view>
              <view class="sub-detail-rows">
                <view class="sub-detail-row">
                  <text class="sub-detail-label">交班人</text>
                  <text class="sub-detail-value">{{ (h.outgoingNurseNames || []).join('、') || '-' }}</text>
                </view>
                <view class="sub-detail-row">
                  <text class="sub-detail-label">接班人</text>
                  <text class="sub-detail-value">{{ (h.incomingNurseNames || []).join('、') || '-' }}</text>
                </view>
                <view class="sub-detail-row" v-if="h.keyIssues">
                  <text class="sub-detail-label">重点事项</text>
                  <text class="sub-detail-value">{{ h.keyIssues }}</text>
                </view>
                <view class="sub-detail-row" v-if="h.teamName">
                  <text class="sub-detail-label">所属班组</text>
                  <text class="sub-detail-value">{{ h.teamName }}</text>
                </view>
              </view>
              <!-- 审核操作按钮 -->
              <view v-if="h.status === 'SUBMITTED'" class="handover-actions">
                <view class="action-btn-sm action-reject" @click.stop="handleHandoverReject(h)">
                  <text class="action-btn-sm-text">不合格</text>
                </view>
                <view class="action-btn-sm action-approve" @click.stop="handleHandoverApprove(h)">
                  <text class="action-btn-sm-text">审核通过</text>
                </view>
              </view>
            </view>
          </template>

          <template v-if="currentView === 'DAILY_TASKS'">
            <view class="box">
              <text class="box-title">每日工作清单</text>
              <view class="task" v-for="(t, i) in dailyTasks" :key="i">
                <checkbox :checked="t.checked" @click="toggleDaily(i)" />
                <text>{{ t.label }}</text>
              </view>
              <view class="btn wide">确认下发任务</view>
            </view>
          </template>

          <template v-if="currentView === 'IOT'">
            <view class="box">
              <text class="box-title">物联中控</text>
              <view class="sub-detail-rows">
                <view class="sub-detail-row">
                  <text class="sub-detail-label">门禁网关</text>
                  <text class="sub-detail-value" style="color:#22c55e;font-weight:600;">在线</text>
                </view>
                <view class="sub-detail-row">
                  <text class="sub-detail-label">手环网关</text>
                  <text class="sub-detail-value" style="color:#22c55e;font-weight:600;">在线</text>
                </view>
                <view class="sub-detail-row">
                  <text class="sub-detail-label">护士站呼叫</text>
                  <text class="sub-detail-value" style="color:#f97316;font-weight:600;">2 条待处理</text>
                </view>
              </view>
              <view class="btn wide">一键同步设备状态</view>
            </view>
          </template>

          <template v-if="currentView === 'REPORTS'">
            <view class="box">
              <text class="box-title">报表导出</text>
              <view class="report-btn-list">
                <view class="btn wide">导出月度质检台账 ZIP</view>
                <view class="btn wide">导出排班考勤 Excel</view>
                <view class="btn wide">导出交接班 PDF</view>
              </view>
            </view>
          </template>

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
                <text class="form-label">所属区域</text>
                <input v-model="profileForm.area" class="form-input" placeholder="请输入所属区域" />
              </view>
              <view class="btn wide" @click="saveProfile">保存修改</view>
            </view>
          </template>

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
                  <text class="sub-detail-label">护工资质</text>
                  <text class="sub-detail-value" style="color:#22c55e;font-weight:600;">已认证</text>
                </view>
              </view>
            </view>
          </template>

          <template v-if="currentView === 'BIND_CARD'">
            <view class="box">
              <text class="box-title">银行卡管理</text>
              <view class="bank-card">
                <text class="bank-name">中国工商银行（储蓄卡）</text>
                <text class="bank-no">**** **** **** 8888</text>
              </view>
              <view class="btn wide">添加银行卡</view>
            </view>
          </template>

          <template v-if="currentView === 'SATISFACTION'">
            <view class="satisfaction-overview">
              <view class="satisfaction-stat">
                <text class="satisfaction-num">4.91</text>
                <text class="satisfaction-label">季度满意度</text>
              </view>
              <view class="satisfaction-stat">
                <text class="satisfaction-num">{{ reviews.length }}</text>
                <text class="satisfaction-label">有效评价</text>
              </view>
              <view class="satisfaction-stat">
                <text class="satisfaction-num red">{{ complaints.filter(c => c.status === 'PENDING').length }}</text>
                <text class="satisfaction-label">投诉工单</text>
              </view>
            </view>
            <view v-if="reviews.length === 0" class="empty">暂无评价记录</view>
            <view class="box" v-for="r in reviews" :key="r.id">
              <view class="box-head-row">
                <text class="box-title" style="margin-bottom:0;">{{ r.patientName || '患者' }}</text>
                <view class="review-rating">
                  <image class="star-icon" src="/static/manager/order-star.png" mode="aspectFit" />
                  <text class="rating-val">{{ r.rating || 5 }}</text>
                </view>
              </view>
              <text class="desc">{{ r.comment || '无评论' }}</text>
            </view>
          </template>

          <view class="bottom-space" />
        </scroll-view>
      </view>
    </template>

    <view class="tab-bar" v-if="currentView === 'main'">
      <view v-for="item in navItems" :key="item.id" :class="['tab-bar-item', activeTab === item.id && 'tab-active']" @click="switchTab(item.id)">
        <view class="tab-bar-icon" :style="tabIconStyle(activeTab === item.id, item.grayIcon)" />
        <text class="tab-bar-label">{{ item.label }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { onBackPress } from '@dcloudio/uni-app'
import { get, patch, post } from '../../utils/request.js'
import { getStatusLabel, getStatusClass, getStatusBorderColor as _getStatusBorderColor, getStatusBadgeStyle } from '../../utils/order-status.js'

const API_BASE = '/api/care'

const statusBarHeight = ref(0)
const NAV_BAR_HEIGHT = 44
const navBarTotalHeight = computed(() => statusBarHeight.value + NAV_BAR_HEIGHT)

const userInfo = ref({})
const activeTab = ref('audit')
const searchKey = ref('')
const nurseStatus = ref('')
const logs = ref([])
const orders = ref([])
const nurses = ref([])
const reviews = ref([])
const qcStats = ref({ totalOrders: 0, pendingAudit: 0, approved: 0, rejected: 0, completed: 0 })

const AUDIT_PAGE_SIZE = 15
const auditPageNo = ref(1)
const auditHasMore = ref(true)
const auditLoading = ref(false)
const auditLoadingMore = ref(false)

const ORDER_PAGE_SIZE = 15
const QC_ORDER_STATUSES = 'WAITING_NURSE_ACCEPT,PENDING_SERVICE,IN_SERVICE,COMPLETED,CANCELLED_USER_UNREFUNDED,CANCELLED_USER_REFUNDED,CANCELLED_NURSE'
const orderStatusFilter = ref('ALL')
const orderTabScrolledEnd = ref(false)
let maxOrderTabScroll = 0
const onOrderTabScroll = (e) => {
  const scrollLeft = e.detail.scrollLeft || 0
  if (scrollLeft > maxOrderTabScroll) maxOrderTabScroll = scrollLeft
  orderTabScrolledEnd.value = maxOrderTabScroll > 0 && (maxOrderTabScroll - scrollLeft < 10)
}
const qcOrderTabs = [
  { key: 'ALL', label: '全部' },
  { key: 'WAITING_NURSE_ACCEPT', label: '待接单' },
  { key: 'PENDING_SERVICE', label: '待服务' },
  { key: 'IN_SERVICE', label: '服务中' },
  { key: 'COMPLETED', label: '已完成' },
  { key: 'CANCELLED_USER_UNREFUNDED,CANCELLED_USER_REFUNDED,CANCELLED_NURSE', label: '订单取消' }
]
const orderPage = ref(1)
const orderLoading = ref(false)
const orderNoMore = ref(false)
let orderSearchTimer = null

const leaveRequests = ref([])
const complaints = ref([])
const trainings = ref([])
const handovers = ref([])
const taskText = ref('')
const taskExpanded = ref(false)
const logTasks = ref([])
const logTasksLoading = ref(false)
const logTasksExpanded = ref(false)
const auditSubmitting = ref(false)
const selectedLog = ref(null)
const selectedOrder = ref(null)
const selectedNurse = ref(null)
const currentView = ref('main')
const detailTitle = ref('详情')
const reviewList = ref([])
const listStatus = ref('')
const listPageNo = ref(1)
const listHasMore = ref(false)
const listLoading = ref(false)
const dailyTasks = ref([{ label: '晨间护理（洗漱/整理床铺）', checked: true }, { label: '晚间护理（协助入眠）', checked: true }, { label: '翻身拍背（至少2次）', checked: false }, { label: '家属探视沟通记录', checked: true }])
const feeSummary = ref({ total: 32600, settled: 26800, pending: 5800 })
const profileForm = ref({ name: '张质检', phone: '13800008888', area: '住院部A栋', idNo: '420***********3210' })
const nurseHistoryOrders = ref([])
const orderDetailLogs = ref([])
const orderDetailLogsLoading = ref(false)
const orderLogExpanded = ref(false)
const orderDetailReviews = ref([])
const qcRatingLabels = ['非常差', '较差', '一般', '满意', '非常满意']
const getQcReviewRatingLabel = (r) => {
  if (r <= 1) return '非常差'
  if (r <= 1.5) return '差'
  if (r <= 2) return '较差'
  if (r <= 2.5) return '不太满意'
  if (r <= 3) return '一般'
  if (r <= 3.5) return '还行'
  if (r <= 4) return '满意'
  if (r <= 4.5) return '很满意'
  return '非常满意'
}
const wsStats = ref({ monthlyAuditCount: 0, approvedCount: 0, rejectedCount: 0, passRate: 0, pendingCount: 0 })
const previousView = ref('main')

const teamList = ref([])
const teamScoreLoading = ref(false)
const teamMonthOffset = ref(0)
const showTeamScoreModal = ref(false)
const scoringTeam = ref(null)
const teamScoreSubmitting = ref(false)
const teamDetailId = ref('')
const teamScoreForm = ref({
  serviceQualityScore: 0,
  handoverQualityScore: 0,
  responseTimeScore: 0,
  comments: '',
  suggestions: ''
})
const scoreDimensions = [
  { key: 'serviceQualityScore', label: '服务质量' },
  { key: 'handoverQualityScore', label: '交班质量' },
  { key: 'responseTimeScore', label: '响应速度' }
]
const teamScoreMonth = computed(() => {
  const now = new Date()
  const d = new Date(now.getFullYear(), now.getMonth() + teamMonthOffset.value, 1)
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`
})

const nurseStatusNameMap = new Proxy({}, { get: (_, key) => getStatusLabel(key) })
const getNurseOrderStatusClass = (status) => getStatusClass(status)

const navTitle = computed(() => {
  if (currentView.value === 'main') return '质检经理工作台'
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
    detailTitle.value = previousView.value === 'orderDetail' ? '订单详情' : '服务日志详情'
    return
  }
  if (currentView.value === 'logDetail' && previousView.value === 'orderDetail') {
    currentView.value = 'orderDetail'
    detailTitle.value = '订单详情'
    return
  }
  if (currentView.value !== 'main') {
    currentView.value = 'main'
    loadLogs({ reset: true })
    loadQcStats()
    loadWsStats()
    return
  }
  const pages = getCurrentPages()
  if (pages.length > 1) {
    uni.navigateBack()
  }
}

const workspaceTools = [
  { key: 'LEAVE_APPROVAL', label: '请假审批', icon: '/static/manager/shortcut-team.png', color: 'blue-bg' },
  { key: 'NURSE_AUTH', label: '护工认证', icon: '/static/manager/tool-staff.png', color: 'green-bg' },
  { key: 'COMPLAINT', label: '投诉处理', icon: '/static/manager/shortcut-complaint.png', color: 'red-bg' },
  { key: 'SCHEDULE', label: '排班管理', icon: '/static/manager/shortcut-schedule.png', color: 'yellow-bg' },
  { key: 'TRAINING', label: '培训考核', icon: '/static/nurse/icon-training.png', color: 'purple-bg' },
  { key: 'FEE_QUERY', label: '费用查询', icon: '/static/manager/tool-finance.png', color: 'teal-bg' },
  { key: 'STANDARDS', label: '服务标准', icon: '/static/manager/tool-help.png', color: 'indigo-bg' },
  { key: 'SMART_DISPATCH', label: '智能派单', icon: '/static/manager/dispatch-active.png', color: 'blue-bg' },
  { key: 'HANDOVER', label: '交接班表', icon: '/static/manager/tool-contract.png', color: 'orange-bg' },
  { key: 'DAILY_TASKS', label: '工作清单', icon: '/static/nurse/icon-log.png', color: 'green-bg' },
  { key: 'IOT', label: '物联中控', icon: '/static/manager/icon-qrcode.png', color: 'purple-bg' },
  { key: 'REPORTS', label: '报表导出', icon: '/static/manager/tool-contract.png', color: 'red-bg' }
]

const navItems = [
  { id: 'audit', label: '审核', grayIcon: '/static/manager/home-gray.png', activeIcon: '/static/manager/home-active.png' },
  { id: 'orders', label: '订单', grayIcon: '/static/tabbar/order-gray.png', activeIcon: '/static/tabbar/order-active.png' },
  { id: 'nurses', label: '护工', grayIcon: '/static/manager/nurses-gray.png', activeIcon: '/static/manager/nurses-active.png' },
  { id: 'teams', label: '班组', grayIcon: '/static/manager/shortcut-team.png', activeIcon: '/static/manager/shortcut-team.png' },
  { id: 'workspace', label: '工作区', grayIcon: '/static/manager/dispatch-gray.png', activeIcon: '/static/manager/dispatch-active.png' },
  { id: 'mine', label: '我的', grayIcon: '/static/manager/mine-gray.png', activeIcon: '/static/manager/mine-active.png' }
]

const subPageTitleMap = {
  PENDING_REVIEW: '待评价订单',
  PROFILE_EDIT: '个人信息',
  IDENTITY_AUTH: '身份认证',
  BIND_CARD: '银行卡管理',
  SATISFACTION: '满意度明细'
}

const pendingLogs = computed(() => logs.value.filter((l) => ['PENDING', 'PENDING_AUDIT'].includes(l.status)))
const approvedCount = computed(() => logs.value.filter((l) => l.status === 'APPROVED').length)
const completedOrders = computed(() => orders.value.filter((o) => o.status === 'COMPLETED'))
const pendingAssignOrders = computed(() => orders.value.filter((o) => o.status === 'PENDING_ASSIGN'))
const idleNurseCount = computed(() => nurses.value.filter((n) => n.status === 'IDLE').length)
const busyNurseCount = computed(() => nurses.value.filter((n) => n.status === 'BUSY').length)

const filteredPending = computed(() => pendingLogs.value)

const filteredOrders = computed(() => orders.value)

const logContactPhone = computed(() => {
  if (!selectedLog.value?.orderId) return ''
  const order = orders.value.find(o => o.id === selectedLog.value.orderId)
  return order?.contactPhone || ''
})

const filteredNurses = computed(() => {
  const key = searchKey.value.trim()
  return nurses.value.filter((n) => {
    const statusOk = !nurseStatus.value || n.status === nurseStatus.value
    const keyOk = !key || (`${n.name || ''}${toSkills(n.skills).join('')}`).includes(key)
    return statusOk && keyOk
  })
})

onMounted(async () => {
  const sysInfo = uni.getSystemInfoSync()
  statusBarHeight.value = sysInfo.statusBarHeight || 0

  const stored = uni.getStorageSync('userInfo')
  if (stored) {
    try { userInfo.value = JSON.parse(stored) } catch (e) {}
  }
  await loadAll()
})

onBackPress(() => {
  if (currentView.value !== 'main') {
    currentView.value = 'main'
    return true
  }
  return false
})

const loadAll = async () => {
  await Promise.all([loadQcStats(), loadLogs(), loadOrders(), loadNurses(), loadReviews(), loadLeaves(), loadComplaints(), loadTrainings(), loadHandovers(), loadWsStats()])
}

const loadQcStats = async () => {
  try {
    const res = await get(`${API_BASE}/qc/stats`, null, { showLoading: false, showError: false })
    if (res && typeof res === 'object') {
      qcStats.value = {
        totalOrders: Number(res.totalOrders) || 0,
        pendingAudit: Number(res.pendingAudit) || 0,
        approved: Number(res.approved) || 0,
        rejected: Number(res.rejected) || 0,
        completed: Number(res.completed) || 0
      }
    }
  } catch (e) {}
}

const mapLogItem = (l) => {
  const birthDate = l.order?.birthDate || l.birthDate
  let patientAge = l.order?.patientAge || l.patientAge || ''
  if (!patientAge && birthDate) {
    const d = new Date(birthDate)
    if (!Number.isNaN(d.getTime())) {
      patientAge = new Date().getFullYear() - d.getFullYear()
    }
  }
  return {
    id: l.id,
    orderId: l.orderId || '',
    orderNo: l.order?.orderNo || l.orderNo || '',
    patientName: l.order?.patientName || l.patientName || '未知患者',
    patientGender: l.order?.patientGender || l.patientGender || l.order?.gender || l.gender || '',
    patientAge,
    hospitalName: l.order?.hospitalName || l.hospitalName || '',
    departmentName: l.order?.departmentName || l.departmentName || '',
    bedNumber: l.order?.bedNumber || l.bedNumber || '',
    patientCondition: l.order?.patientCondition || '',
    orderNotes: l.order?.notes || '',
    dispatchRemark: l.order?.dispatchRequirements || l.order?.managerNotes || '',
    serviceName: l.order?.serviceName || l.serviceName || '',
    days: l.order?.days || l.days || '',
    startDate: l.order?.startDate || l.startDate || '',
    endDate: l.order?.endDate || l.endDate || '',
    nurseName: l.nurseName || l.nurse?.name || l.order?.nurse?.name || '未知护工',
    nurseId: l.nurseId || l.nurse?.id,
    nursePhone: l.nursePhone || l.nurse?.phone || l.order?.nurse?.phone || '',
    serviceTime: l.serviceDate || l.createdAt || '',
    careItems: l.careItems || '',
    content: l.content || '',
    isAbnormal: Boolean(l.isAbnormal),
    status: l.auditStatus || l.status || 'PENDING_AUDIT'
  }
}

const loadLogs = async ({ reset = false } = {}) => {
  if (auditLoading.value || auditLoadingMore.value) return

  if (reset) {
    auditPageNo.value = 1
    auditHasMore.value = true
    logs.value = []
  }

  if (!auditHasMore.value && !reset) return

  const pageNo = reset ? 1 : auditPageNo.value
  if (pageNo === 1) auditLoading.value = true
  else auditLoadingMore.value = true

  try {
    const params = {
      pageNo,
      pageSize: AUDIT_PAGE_SIZE,
      keyword: searchKey.value.trim() || undefined,
      status: 'PENDING_AUDIT'
    }
    const res = await get(`${API_BASE}/logs`, params, { showLoading: false, showError: false })

    const records = Array.isArray(res) ? res : (Array.isArray(res?.records) ? res.records : [])
    const mapped = records.map(mapLogItem)

    if (pageNo === 1) logs.value = mapped
    else logs.value = [...logs.value, ...mapped]

    const totalPages = Number(res?.totalPages || res?.pages || 0)
    const total = Number(res?.total || 0)
    if (totalPages > 0) auditHasMore.value = pageNo < totalPages
    else if (total > 0) auditHasMore.value = logs.value.length < total
    else auditHasMore.value = mapped.length === AUDIT_PAGE_SIZE

    if (auditHasMore.value) auditPageNo.value = pageNo + 1
  } catch (e) {
    if (pageNo > 1) auditHasMore.value = false
  } finally {
    auditLoading.value = false
    auditLoadingMore.value = false
  }
}

const loadOrders = async (reset = true) => {
  if (orderLoading.value) return
  if (!reset && orderNoMore.value) return
  orderLoading.value = true
  if (reset) {
    orderPage.value = 1
    orderNoMore.value = false
  }
  try {
    const params = { page: orderPage.value, pageSize: ORDER_PAGE_SIZE }
    params.statuses = orderStatusFilter.value !== 'ALL' ? orderStatusFilter.value : QC_ORDER_STATUSES
    if (searchKey.value.trim()) params.q = searchKey.value.trim()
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
const onOrderSearch = () => {
  clearTimeout(orderSearchTimer)
  orderSearchTimer = setTimeout(() => loadOrders(true), 300)
}
const setOrderStatusFilter = (key) => {
  orderStatusFilter.value = key
  loadOrders(true)
}

const loadNurses = async () => {
  try {
    const res = await get(`${API_BASE}/staff/nurses`, null, { showLoading: false, showError: false })
    if (Array.isArray(res)) nurses.value = res
  } catch (e) { nurses.value = [] }
}

const loadReviews = async () => {
  try {
    const res = await get(`${API_BASE}/reviews`, null, { showLoading: false, showError: false })
    if (Array.isArray(res)) reviews.value = res
  } catch (e) {}
}

const loadLeaves = async () => {
  try {
    const res = await get(`${API_BASE}/leave-requests`, null, { showLoading: false, showError: false })
    leaveRequests.value = Array.isArray(res) ? res : []
  } catch (e) {}
}

const loadComplaints = async () => {
  try {
    const res = await get(`${API_BASE}/quality-inspections`, null, { showLoading: false, showError: false })
    complaints.value = Array.isArray(res) ? res.filter((q) => q.type === 'COMPLAINT' || q.complaintType) : []
  } catch (e) {}
}

const loadTrainings = async () => {
  try {
    const res = await get(`${API_BASE}/staff/trainings`, null, { showLoading: false, showError: false })
    trainings.value = Array.isArray(res) ? res : []
  } catch (e) {}
}

const loadHandovers = async () => {
  try {
    const res = await get(`${API_BASE}/handovers`, null, { showLoading: false, showError: false })
    handovers.value = Array.isArray(res) ? res : []
  } catch (e) {}
}

const handleHandoverApprove = async (h) => {
  try {
    const userInfo = (() => { try { return JSON.parse(uni.getStorageSync('userInfo') || '{}') } catch { return {} } })()
    await patch(`${API_BASE}/handovers/${h.id}/confirm`, {
      confirmedBy: userInfo.id || '',
      confirmedByName: userInfo.name || '质检员'
    })
    uni.showToast({ title: '审核通过', icon: 'success' })
    loadHandovers()
  } catch (e) {
    uni.showToast({ title: '操作失败', icon: 'none' })
  }
}

const handleHandoverReject = async (h) => {
  uni.showModal({
    title: '标记不合格',
    content: '确认将该交班记录标记为不合格？',
    success: async (res) => {
      if (!res.confirm) return
      uni.showToast({ title: '已标记不合格', icon: 'none' })
    }
  })
}

const loadWsStats = async () => {
  try {
    const res = await get(`${API_BASE}/qc/workspace-stats`, null, { showLoading: false, showError: false })
    if (res && typeof res === 'object') {
      wsStats.value = {
        monthlyAuditCount: Number(res.monthlyAuditCount) || 0,
        approvedCount: Number(res.approvedCount) || 0,
        rejectedCount: Number(res.rejectedCount) || 0,
        passRate: Number(res.passRate) || 0,
        pendingCount: Number(res.pendingCount) || 0
      }
    }
  } catch (e) {}
}

const loadNurseHistoryOrders = async (nurseId) => {
  try {
    const res = await get(`${API_BASE}/orders/by-nurse`, { nurseId }, { showLoading: false, showError: false })
    if (Array.isArray(res)) nurseHistoryOrders.value = res
  } catch (e) {}
}

const switchTab = async (tab) => {
  activeTab.value = tab
  searchKey.value = ''
  if (tab === 'audit') await loadLogs({ reset: true })
  if (tab === 'orders') { orderStatusFilter.value = 'ALL'; loadOrders(true) }
  if (tab === 'teams') loadTeamScores()
}

async function loadTeamScores() {
  teamScoreLoading.value = true
  try {
    const res = await get(`${API_BASE}/qc/team-scores`, { month: teamScoreMonth.value }, { showLoading: false, showError: false })
    teamList.value = Array.isArray(res) ? res : (Array.isArray(res?.records) ? res.records : [])
  } catch {
    teamList.value = []
  } finally {
    teamScoreLoading.value = false
  }
}

function openTeamScoreForm(team) {
  scoringTeam.value = team
  teamScoreForm.value = {
    serviceQualityScore: team.serviceQualityScore || 0,
    handoverQualityScore: team.handoverQualityScore || 0,
    responseTimeScore: team.responseTimeScore || 0,
    comments: team.comments || '',
    suggestions: team.suggestions || ''
  }
  showTeamScoreModal.value = true
}

async function submitTeamScore() {
  const f = teamScoreForm.value
  if (!f.serviceQualityScore || !f.handoverQualityScore || !f.responseTimeScore) {
    uni.showToast({ title: '请完成所有维度评分', icon: 'none' })
    return
  }
  teamScoreSubmitting.value = true
  try {
    const overallScore = ((f.serviceQualityScore + f.handoverQualityScore + f.responseTimeScore) / 3)
    await post(`${API_BASE}/qc/team-scores`, {
      teamId: scoringTeam.value.teamId || scoringTeam.value.id,
      teamName: scoringTeam.value.teamName,
      scoreMonth: teamScoreMonth.value,
      overallScore: Math.round(overallScore * 10) / 10,
      serviceQualityScore: f.serviceQualityScore,
      handoverQualityScore: f.handoverQualityScore,
      responseTimeScore: f.responseTimeScore,
      comments: f.comments,
      suggestions: f.suggestions,
      qcUserId: userInfo.value.id,
      qcUserName: userInfo.value.name
    })
    uni.showToast({ title: '评分提交成功', icon: 'success' })
    showTeamScoreModal.value = false
    loadTeamScores()
  } catch (e) {
    uni.showToast({ title: e?.message || '提交失败', icon: 'none' })
  } finally {
    teamScoreSubmitting.value = false
  }
}
const setNurseStatus = (val) => { nurseStatus.value = val }
let auditSearchTimer = null
const onAuditSearchInput = () => {
  if (activeTab.value !== 'audit') return
  if (auditSearchTimer) clearTimeout(auditSearchTimer)
  auditSearchTimer = setTimeout(() => {
    loadLogs({ reset: true })
  }, 300)
}
const onMainScrollToLower = async () => {
  if (currentView.value !== 'main') return
  if (activeTab.value === 'audit') await loadLogs()
  else if (activeTab.value === 'orders') loadMoreOrders()
}
const openSubPage = (key) => {
  currentView.value = key
  detailTitle.value = workspaceTools.find((t) => t.key === key)?.label || subPageTitleMap[key] || key
}
const openLogDetail = (log) => {
  previousView.value = currentView.value
  selectedLog.value = log
  detailTitle.value = '服务日志详情'
  currentView.value = 'logDetail'
  loadLogTasks(log.id)
}
const openOrderDetail = (order) => {
  selectedOrder.value = order
  detailTitle.value = '订单详情'
  currentView.value = 'orderDetail'
  orderDetailLogs.value = []
  orderDetailReviews.value = []
  orderLogExpanded.value = false
  loadOrderLogs(order)
  loadOrderReviews(order.id)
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
const loadOrderReviews = async (orderId) => {
  if (!orderId) return
  try {
    const res = await get(`${API_BASE}/reviews/order/${orderId}`, {}, { showLoading: false, showError: false })
    orderDetailReviews.value = Array.isArray(res) ? res : []
  } catch { orderDetailReviews.value = [] }
}
const openNurseDetail = (nurse, fromView = 'main') => {
  previousView.value = fromView
  selectedNurse.value = nurse
  detailTitle.value = '护工详情'
  currentView.value = 'nurseDetail'
  nurseHistoryOrders.value = []
  if (nurse.id) loadNurseHistoryOrders(nurse.id)
}

const openNurseFromLog = (log) => {
  const found = nurses.value.find((n) => n.id === log.nurseId)
  const nurse = found || { id: log.nurseId, name: log.nurseName }
  openNurseDetail(nurse, 'logDetail')
}
const openList = (type) => {
  if (type === 'pending') {
    listStatus.value = 'PENDING_AUDIT'
    detailTitle.value = '待审核日志'
    reviewList.value = [...logs.value]
    listPageNo.value = auditPageNo.value
    listHasMore.value = auditHasMore.value
  } else if (type === 'audited') {
    listStatus.value = 'APPROVED,REJECTED'
    detailTitle.value = '已审核日志'
    reviewList.value = []
    listPageNo.value = 1
    listHasMore.value = true
    loadListLogs()
  } else if (type === 'rejected') {
    listStatus.value = 'REJECTED'
    detailTitle.value = '已驳回日志'
    reviewList.value = []
    listPageNo.value = 1
    listHasMore.value = true
    loadListLogs()
  }
  currentView.value = 'listView'
}

const loadListLogs = async () => {
  if (listLoading.value || !listHasMore.value) return
  listLoading.value = true
  try {
    const res = await get(`${API_BASE}/logs`, {
      pageNo: listPageNo.value,
      pageSize: AUDIT_PAGE_SIZE,
      status: listStatus.value
    }, { showLoading: false, showError: false })
    const records = Array.isArray(res) ? res : (Array.isArray(res?.records) ? res.records : [])
    const mapped = records.map(mapLogItem)
    reviewList.value = [...reviewList.value, ...mapped]
    const totalPages = Number(res?.totalPages || res?.pages || 0)
    const total = Number(res?.total || 0)
    if (totalPages > 0) listHasMore.value = listPageNo.value < totalPages
    else if (total > 0) listHasMore.value = reviewList.value.length < total
    else listHasMore.value = mapped.length === AUDIT_PAGE_SIZE
    if (listHasMore.value) listPageNo.value++
  } catch (e) {
    listHasMore.value = false
  } finally {
    listLoading.value = false
  }
}

const onDetailScrollToLower = () => {
  if (currentView.value === 'listView') loadListLogs()
}

const audit = async (item, status) => {
  if (auditSubmitting.value) return
  auditSubmitting.value = true
  uni.showLoading({ title: status === 'APPROVED' ? '审核通过中...' : '驳回中...', mask: true })
  try {
    await patch(`${API_BASE}/logs/${item.id}/audit`, { auditStatus: status }, { showLoading: false })
    uni.hideLoading()
    uni.showToast({ title: status === 'APPROVED' ? '审核通过' : '已驳回', icon: 'none' })
    await Promise.all([loadLogs({ reset: true }), loadQcStats(), loadWsStats()])
    if (previousView.value === 'orderDetail' && selectedOrder.value) {
      loadOrderLogs(selectedOrder.value)
      currentView.value = 'orderDetail'
      detailTitle.value = '订单详情'
    } else if (currentView.value === 'listView' || previousView.value === 'listView') {
      reviewList.value = reviewList.value.filter(i => i.id !== item.id)
      currentView.value = 'listView'
    } else {
      currentView.value = 'main'
    }
  } catch (e) {
    uni.hideLoading()
    uni.showToast({ title: '审核失败', icon: 'none' })
  } finally {
    auditSubmitting.value = false
  }
}

const submitTask = async () => {
  if (!taskText.value.trim() || !selectedLog.value) return
  try {
    await post(`${API_BASE}/inspector/tasks`, {
      orderId: selectedLog.value.orderId,
      serviceLogId: selectedLog.value.id,
      nurseId: selectedLog.value.nurseId,
      taskDescription: taskText.value.trim()
    }, { showLoading: false, showError: false })
    uni.showToast({ title: '已下发任务', icon: 'none' })
    taskText.value = ''
    loadLogTasks(selectedLog.value.id)
  } catch (e) { uni.showToast({ title: '下发失败', icon: 'none' }) }
}

const loadLogTasks = async (logId) => {
  if (!logId) return
  logTasksLoading.value = true
  try {
    const res = await get(`${API_BASE}/inspector/tasks`, { serviceLogId: logId }, { showLoading: false, showError: false })
    logTasks.value = Array.isArray(res) ? res : []
  } catch (e) { logTasks.value = [] }
  logTasksLoading.value = false
}

const TAB_ACTIVE_COLOR = '#3b82f6'
const TAB_INACTIVE_COLOR = '#8b93a6'

const mapOrderStatus = (s) => getStatusLabel(s)
const getOrderStatusClass = (status) => getStatusClass(status)
const getStatusBorderColor = (status) => _getStatusBorderColor(status)
const mapLogStatus = (s) => ({ PENDING_AUDIT: '待审核', PENDING: '待审核', APPROVED: '已通过', REJECTED: '已驳回' }[s] || s)
const toSkills = (skills) => Array.isArray(skills) ? skills : (typeof skills === 'string' && skills ? skills.split(',').map((s) => s.trim()).filter(Boolean) : [])
const tabTextStyle = (active) => ({ color: active ? TAB_ACTIVE_COLOR : TAB_INACTIVE_COLOR })
const tabIconStyle = (active, icon) => ({
  backgroundColor: active ? TAB_ACTIVE_COLOR : TAB_INACTIVE_COLOR,
  WebkitMaskImage: `url(${icon})`,
  maskImage: `url(${icon})`
})
const callNurse = (phone) => { if (phone) uni.makePhoneCall({ phoneNumber: phone }) }
const handleScan = () => uni.scanCode({ success: () => uni.showToast({ title: '扫码成功', icon: 'none' }) })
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
  const y = t.getFullYear()
  const m = String(t.getMonth() + 1).padStart(2, '0')
  const day = String(t.getDate()).padStart(2, '0')
  const hh = String(t.getHours()).padStart(2, '0')
  const mm = String(t.getMinutes()).padStart(2, '0')
  return `${y}-${m}-${day} ${hh}:${mm}`
}
const toggleDaily = (idx) => { dailyTasks.value[idx].checked = !dailyTasks.value[idx].checked }
const saveProfile = () => uni.showToast({ title: '保存成功', icon: 'none' })
const markComplaint = (c) => { c.status = 'RESOLVED'; uni.showToast({ title: '已处理', icon: 'none' }) }
const mockApprove = (l, status) => { l.status = status; uni.showToast({ title: status === 'APPROVED' ? '已批准' : '已拒绝', icon: 'none' }) }

const logout = () => {
  uni.showModal({ title: '提示', content: '确定要退出登录吗？', success: (res) => { if (!res.confirm) return; uni.removeStorageSync('token'); uni.removeStorageSync('userInfo'); uni.reLaunch({ url: '/pages/login/login' }) } })
}
</script>

<style scoped>
.page { --qc-primary: #3b82f6; --qc-primary-soft: #dbe9ff; min-height: 100vh; background: #f4f6f9; display: flex; flex-direction: column; }

/* ========== Navbar ========== */
.custom-navbar { position: sticky; top: 0; z-index: 999; background: #fff; box-shadow: 0 1rpx 6rpx rgba(0, 0, 0, 0.06); }
.navbar-inner { display: flex; align-items: center; justify-content: space-between; height: 44px; padding: 0 12rpx; }
.navbar-back { width: 80rpx; height: 44px; display: flex; align-items: center; justify-content: center; }
.navbar-back-placeholder { width: 80rpx; }
.back-arrow { width: 20rpx; height: 20rpx; border-left: 4rpx solid #333; border-bottom: 4rpx solid #333; transform: rotate(45deg); margin-left: 12rpx; }
.navbar-title { flex: 1; text-align: center; font-size: 34rpx; font-weight: 600; color: #1f2937; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* ========== Main Scroll ========== */
.main-scroll { padding-bottom: 138rpx; box-sizing: border-box; }

/* ========== Home Header (Audit Tab) ========== */
.home-header { padding: 24rpx 28rpx; }
.home-user-row { display: flex; align-items: center; justify-content: space-between; }
.home-user-left { display: flex; align-items: center; gap: 20rpx; }
.home-avatar { width: 88rpx; height: 88rpx; border-radius: 50%; background: #dbeafe; display: flex; align-items: center; justify-content: center; }
.home-avatar-text { font-size: 36rpx; font-weight: bold; color: #3b82f6; }
.home-user-info { display: flex; flex-direction: column; }
.home-user-name { font-size: 34rpx; font-weight: bold; color: #1f2937; display: block; }
.home-user-sub { font-size: 22rpx; color: #6b7280; display: block; margin-top: 4rpx; }
.home-actions { display: flex; gap: 16rpx; }
.icon-btn { width: 64rpx; height: 64rpx; border-radius: 50%; background: #f3f4f6; display: flex; align-items: center; justify-content: center; }
.action-icon-img { width: 36rpx; height: 36rpx; }

/* ========== Stats Cards ========== */
.stats-cards { display: flex; gap: 16rpx; padding: 0 28rpx 24rpx; }
.stat-card-mini { flex: 1; text-align: center; padding: 24rpx 8rpx; background: #fff; border-radius: 20rpx; box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06); transition: transform .15s; }
.stat-card-mini:active { transform: scale(0.96); }
.stat-mini-num { font-size: 44rpx; font-weight: bold; display: block; margin-bottom: 6rpx; }
.stat-mini-num.indigo { color: #6366f1; }
.stat-mini-num.green { color: #22c55e; }
.stat-mini-num.blue { color: #3b82f6; }
.stat-mini-num.orange { color: #f97316; }
.stat-mini-label { font-size: 22rpx; color: #6b7280; display: block; }

/* ========== Search ========== */
.search-wrap { margin: 0 24rpx 14rpx; }
.search, .input { background: #fff; border-radius: 18rpx; height: 76rpx; padding: 0 24rpx; font-size: 26rpx; margin-bottom: 12rpx; box-shadow: 0 8rpx 20rpx rgba(15, 23, 42, 0.03); }
.search-placeholder { color: #bbb; font-size: 26rpx; }
.section-title { margin: 4rpx 24rpx 14rpx; font-size: 28rpx; font-weight: 700; color: #1f2937; }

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
.order-tab-active { color: #fff; background: var(--qc-primary); box-shadow: 0 2rpx 8rpx rgba(59, 130, 246, 0.3); font-weight: 600; }
.order-tab-arrow { width: 24rpx; height: 24rpx; flex-shrink: 0; opacity: 0.3; margin-left: 4rpx; transition: opacity 0.3s ease, transform 0.3s ease; }
.order-tab-arrow-hide { opacity: 0; transform: translateX(8rpx); pointer-events: none; }

/* ========== Common ========== */
.ta { margin-top: 12rpx; background: #f9fbff; border-radius: 16rpx; min-height: 176rpx; font-size: 26rpx; padding: 20rpx; border: 1rpx solid #e7ecf5; }
.empty { margin: 0 24rpx 16rpx; background: #fff; border-radius: 16rpx; padding: 40rpx 36rpx; text-align: center; color: #9ca3af; font-size: 24rpx; }
.load-more-tip { margin: 4rpx 24rpx 18rpx; text-align: center; color: #9aa3b2; font-size: 22rpx; }

/* ========== Cards ========== */
.log-card, .nurse-card, .box { background: #fff; border-radius: 20rpx; margin: 0 24rpx 16rpx; padding: 24rpx; box-shadow: 0 8rpx 24rpx rgba(15, 23, 42, 0.04); }
.order-card { background: #fff; border-radius: 20rpx; margin: 0 24rpx 16rpx; padding: 28rpx 24rpx; border-left: 6rpx solid #e5e7eb; box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.08); }
.order-card-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16rpx; }
.order-card-title { font-size: 30rpx; font-weight: 600; color: #1f2937; flex: 1; margin-right: 16rpx; }
.order-detail-rows { display: flex; flex-direction: column; gap: 14rpx; margin-bottom: 22rpx; }
.detail-row { display: flex; align-items: center; gap: 12rpx; }
.detail-icon-img { width: 30rpx; height: 30rpx; flex-shrink: 0; }
.detail-text { font-size: 26rpx; color: #374151; flex: 1; }
.detail-text-secondary { font-size: 24rpx; color: #6b7280; flex: 1; }
.detail-text-muted { font-size: 22rpx; color: #9ca3af; flex: 1; }
.order-card-footer { display: flex; align-items: center; justify-content: space-between; padding-top: 12rpx; }
.action-btn { padding: 12rpx 28rpx; border-radius: 12rpx; }
.action-btn-outline { background: #fff; border: 2rpx solid #e5e7eb; }
.action-btn-text { font-size: 24rpx; font-weight: 600; color: #6b7280; }
.card-body { display: flex; align-items: stretch; }
.card-content { flex: 1; min-width: 0; }
.card-arrow-col { display: flex; align-items: center; padding-left: 8rpx; flex-shrink: 0; }
.card-arrow { width: 24rpx; height: 24rpx; opacity: 0.25; }
.footer-label { font-size: 22rpx; color: #9ca3af; display: block; margin-bottom: 4rpx; }
.footer-price { font-size: 26rpx; font-weight: bold; color: #f97316; }

/* ========== Log Cards ========== */
.log-top, .nurse-row { display: flex; justify-content: space-between; align-items: center; }
.log-name, .nurse-name { font-size: 28rpx; color: #111827; font-weight: 600; line-height: 1.35; }
.log-sub, .meta, .nurse-meta, .line { display: block; margin-top: 8rpx; color: #6b7280; font-size: 22rpx; line-height: 1.5; }
.log-grid { margin-top: 10rpx; display: grid; grid-template-columns: 1fr 1fr; gap: 6rpx 12rpx; }
.desc { display: block; margin-top: 10rpx; color: #4b5563; font-size: 24rpx; line-height: 1.62; }
.log-content { display: block; margin-top: 10rpx; color: #1e293b; font-size: 26rpx; font-weight: 500; line-height: 1.7; }
.log-box { margin-top: 12rpx; padding: 16rpx 18rpx 16rpx 22rpx; border-radius: 12rpx; background: #f0f6ff; border: 1rpx solid #dbeafe; border-left: 6rpx solid var(--qc-primary); }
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
.go { color: var(--qc-primary); font-size: 22rpx; text-align: right; font-weight: 500; }

/* ========== Tags ========== */
.tag { min-width: 92rpx; text-align: center; font-size: 20rpx; line-height: 32rpx; padding: 0 16rpx; border-radius: 999rpx; font-weight: 600; box-sizing: border-box; }
.tag.pending { background: #ffedd5; color: #ea580c; }
.tag.done { background: #dcfce7; color: #15803d; }
.tag.serving { background: #dbeafe; color: #2563eb; }
.order-badge { font-size: 20rpx; padding: 4rpx 16rpx; border-radius: 20rpx; flex-shrink: 0; }
.order-badge.status-yellow { background: #fef3c7; color: #d97706; }
.order-badge.status-orange { background: #ffedd5; color: #ea580c; }
.order-badge.status-blue { background: #dbeafe; color: #2563eb; }
.order-badge.status-green { background: #dcfce7; color: #16a34a; }
.order-badge.status-teal { background: #ccfbf1; color: #0d9488; }
.order-badge.status-indigo { background: #eef2ff; color: #4338ca; }
.order-badge.status-red { background: #fee2e2; color: #dc2626; }
.order-badge.status-purple { background: #f3e8ff; color: #7e22ce; }
.order-badge.status-brown { background: #fef3c7; color: #92400e; }
.order-badge.status-yellow { background: #fef3c7; color: #d97706; }
.order-badge.status-gray { background: #f3f4f6; color: #6b7280; }
.order-badge.status-red { background: #fee2e2; color: #dc2626; }
.order-badge.status-purple { background: #f3e8ff; color: #7e22ce; }
.order-badge.status-brown { background: #fef3c7; color: #92400e; }
.order-badge.status-gray { background: #f3f4f6; color: #6b7280; }

/* ========== Nurse Filter & List ========== */
.nurse-filter-box { padding: 12rpx 24rpx; display: flex; flex-direction: column; gap: 16rpx; }
.nurse-search-wrap { display: flex; align-items: center; background: #fff; border-radius: 20rpx; padding: 0 24rpx; height: 72rpx; box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06); }
.nurse-search-input { flex: 1; font-size: 26rpx; color: #333; padding: 0 16rpx; height: 72rpx; }
.nurse-search-placeholder { color: #bbb; font-size: 26rpx; }
.nurse-search-clear { font-size: 28rpx; color: #bbb; padding: 0 8rpx; }
.nurse-filter-tabs { display: flex; background: #fff; border-radius: 20rpx; padding: 6rpx; box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06); }
.nurse-filter-tab { flex: 1; text-align: center; padding: 14rpx; font-size: 24rpx; font-weight: 500; color: #6b7280; border-radius: 12rpx; transition: all .2s; }
.nurse-filter-tab.active { background: var(--qc-primary); color: #fff; box-shadow: 0 2rpx 8rpx rgba(59, 130, 246, 0.3); font-weight: 600; }
.nurse-manage-list { padding: 0 24rpx 24rpx; display: flex; flex-direction: column; gap: 16rpx; }
.nurse-manage-card { display: flex; align-items: center; gap: 20rpx; border: 2rpx solid #f3f4f6; border-radius: 20rpx; background: #fff; padding: 24rpx; box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.08); }
.nurse-avatar-wrap { position: relative; flex-shrink: 0; }
.nurse-avatar-circle { width: 88rpx; height: 88rpx; border-radius: 50%; background: linear-gradient(135deg, var(--qc-primary), #60a5fa); display: flex; align-items: center; justify-content: center; }
.nurse-avatar-char { font-size: 36rpx; color: #fff; font-weight: bold; }
.nurse-status-dot { position: absolute; bottom: 2rpx; right: 2rpx; width: 22rpx; height: 22rpx; border-radius: 50%; border: 4rpx solid #fff; }
.dot-green { background: #22c55e; }
.dot-orange { background: #f97316; }
.nurse-manage-info { flex: 1; min-width: 0; }
.nurse-manage-name-row { display: flex; align-items: center; gap: 10rpx; margin-bottom: 8rpx; }
.nurse-manage-name { font-size: 28rpx; font-weight: bold; color: #1f2937; }
.nurse-hospital-tag { font-size: 20rpx; color: var(--qc-primary); background: var(--qc-primary-soft); padding: 2rpx 10rpx; border-radius: 6rpx; max-width: 200rpx; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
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

/* ========== Workspace Tab ========== */
.ws-header { padding: 20rpx 28rpx 8rpx; }
.ws-title { font-size: 34rpx; font-weight: bold; color: #1f2937; display: block; }
.ws-subtitle { font-size: 22rpx; color: #6b7280; display: block; margin-top: 4rpx; }
.ws-stats-card { margin: 16rpx 28rpx 0; background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); border-radius: 20rpx; padding: 28rpx 32rpx; box-shadow: 0 8rpx 24rpx rgba(37, 99, 235, 0.25); }
.ws-stats-title { font-size: 24rpx; color: rgba(255, 255, 255, 0.85); display: block; }
.ws-stats-big-num { font-size: 56rpx; font-weight: bold; color: #fff; display: block; margin: 8rpx 0 20rpx; letter-spacing: 2rpx; }
.ws-stats-row { display: flex; align-items: center; background: rgba(255, 255, 255, 0.15); border-radius: 14rpx; padding: 18rpx 0; backdrop-filter: blur(8rpx); }
.ws-stats-item { flex: 1; text-align: center; }
.ws-stats-item-num { font-size: 34rpx; font-weight: bold; color: #fff; display: block; }
.ws-stats-item-num.green { color: #86efac; }
.ws-stats-item-num.orange { color: #fdba74; }
.ws-stats-item-label { font-size: 22rpx; color: rgba(255, 255, 255, 0.8); display: block; margin-top: 4rpx; }
.ws-stats-divider { width: 2rpx; height: 50rpx; background: rgba(255, 255, 255, 0.25); }
.ws-tools-card { margin: 20rpx 28rpx 0; background: #fff; border-radius: 20rpx; padding: 24rpx 0; box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06); }
.ws-tool-grid { display: flex; flex-wrap: wrap; gap: 24rpx; padding: 0 24rpx; }
.ws-tool { width: calc(25% - 18rpx); text-align: center; }
.ws-tool-icon { width: 96rpx; height: 96rpx; border-radius: 24rpx; margin: 0 auto 12rpx; display: flex; align-items: center; justify-content: center; transition: transform .15s; }
.ws-tool-icon:active { transform: scale(0.92); }
.ws-tool-img { width: 44rpx; height: 44rpx; }
.ws-tool-label { font-size: 22rpx; color: #374151; font-weight: 500; line-height: 1.3; }
.blue-bg { background: #dbeafe; }
.green-bg { background: #dcfce7; }
.red-bg { background: #fee2e2; }
.yellow-bg { background: #fef3c7; }
.purple-bg { background: #ede9fe; }
.orange-bg { background: #ffedd5; }
.teal-bg { background: #ccfbf1; }
.indigo-bg { background: #e0e7ff; }

/* ========== Mine Tab ========== */
.mine-header { background: linear-gradient(180deg, #3b82f6, #2563eb); padding: 28rpx 28rpx 120rpx; }
.mine-header-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 36rpx; }
.mine-header-title { font-size: 38rpx; font-weight: bold; color: #fff; }
.mine-user-row { display: flex; align-items: center; gap: 24rpx; }
.mine-avatar { width: 112rpx; height: 112rpx; border-radius: 50%; border: 4rpx solid #fff; background: #dbeafe; display: flex; align-items: center; justify-content: center; }
.mine-avatar-text { font-size: 44rpx; font-weight: bold; color: #2563eb; }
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
.tab-active .tab-bar-label { color: #3b82f6; font-weight: 600; }

.bottom-space { height: 44rpx; }

/* ========== Detail Page ========== */
.detail-page { background: #f4f6f9; }
.detail-scroll { box-sizing: border-box; }
.box-title { display: block; font-size: 28rpx; font-weight: 700; color: #1f2937; margin-bottom: 14rpx; }
.box-head-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14rpx; }
.box-head-row .box-title { margin-bottom: 0; }
.box-order-no { font-size: 22rpx; color: #9ca3af; font-weight: 500; }
.box-nurse-name { font-size: 22rpx; color: var(--qc-primary); font-weight: 500; }
.detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6rpx 12rpx; background: rgba(235, 243, 255, 0.6); padding: 20rpx 24rpx; border-radius: 12rpx; }
.detail-grid-full { grid-column: 1 / -1; }
.qc-contact-phone { display: inline-flex; align-items: center; gap: 8rpx; margin-top: 8rpx; padding: 8rpx 18rpx; background: #f0fdf4; border-radius: 10rpx; align-self: flex-start; }
.qc-contact-phone-icon { width: 28rpx; height: 28rpx; flex-shrink: 0; }
.qc-contact-phone-text { font-size: 24rpx; color: #16a34a; font-weight: 600; }
.condition-inline { display: flex; flex-direction: column; gap: 8rpx; margin-top: 8rpx; padding-top: 12rpx; border-top: 1rpx solid rgba(0,0,0,0.05); }
.nurse-info-card { display: flex; align-items: center; margin-top: 16rpx; padding: 20rpx 24rpx; background: rgba(255, 248, 238, 0.8); border-radius: 12rpx; }
.nurse-info-body { flex: 1; display: flex; align-items: center; justify-content: space-between; }
.nurse-info-label { font-size: 26rpx; color: #374151; font-weight: 500; }
.nurse-info-phone { display: flex; align-items: center; gap: 8rpx; }
.nurse-info-phone-icon { width: 28rpx; height: 28rpx; flex-shrink: 0; }
.nurse-info-phone-text { font-size: 24rpx; color: #2563eb; }
.nurse-info-arrow { width: 24rpx; height: 24rpx; opacity: 0.25; flex-shrink: 0; }
.condition-section { margin-top: 16rpx; padding-top: 16rpx; border-top: 1rpx solid #f1f5f9; }
.condition-label { display: block; font-size: 24rpx; font-weight: 600; color: #374151; margin-bottom: 10rpx; }
.condition-item { margin-bottom: 10rpx; }
.condition-tag { display: inline-block; font-size: 20rpx; padding: 2rpx 12rpx; border-radius: 6rpx; background: #eff6ff; color: #3b82f6; font-weight: 500; margin-bottom: 4rpx; }
.condition-tag.dispatch { background: #fef3c7; color: #d97706; }
.condition-text { display: block; font-size: 24rpx; color: #4b5563; line-height: 1.6; margin-top: 4rpx; }
.empty-text { color: #9ca3af; }

/* ========== Buttons ========== */
.btn-row { margin: 0 24rpx 12rpx; display: flex; gap: 12rpx; }
.btn { flex: 1; height: 78rpx; border-radius: 14rpx; text-align: center; line-height: 78rpx; font-size: 26rpx; font-weight: 600; margin-top: 12rpx; }
.log-card-order-no { font-size: 20rpx; color: #b0b7c3; display: block; margin-bottom: 8rpx; }
.log-card-actions { display: flex; gap: 16rpx; margin-top: 16rpx; padding-top: 16rpx; border-top: 1rpx solid #f0f0f0; }
.btn-sm { height: 60rpx; line-height: 60rpx; font-size: 24rpx; border-radius: 12rpx; margin-top: 0; }
.btn.reject { background: #fee2e2; color: #dc2626; border: 1rpx solid #fecaca; }
.btn.pass { background: linear-gradient(135deg, #0ea5e9, #38bdf8); color: #fff; box-shadow: 0 6rpx 16rpx rgba(14, 165, 233, 0.3); }
.btn.disabled { opacity: 0.5; pointer-events: none; }
.btn.wide { background: linear-gradient(135deg, #3372ec, #4b86f6); color: #fff; box-shadow: 0 10rpx 24rpx rgba(51, 114, 236, 0.28); }
.collapse-header { display: flex; justify-content: space-between; align-items: center; }
.collapse-arrow { font-size: 36rpx; color: #9ca3af; font-weight: bold; transform: rotate(90deg); transition: transform 0.2s; }
.collapse-arrow-up { transform: rotate(-90deg); }
.collapse-body { margin-top: 16rpx; }

/* ========== Rectification List ========== */
.rectification-list { margin-top: 24rpx; padding-top: 20rpx; border-top: 2rpx solid #f1f5f9; }
.rectification-collapse-header { display: flex; flex-direction: column; gap: 12rpx; }
.rectification-title-row { display: flex; justify-content: space-between; align-items: center; }
.rectification-count-row { display: flex; gap: 12rpx; }
.rectification-count-chip { font-size: 22rpx; font-weight: 600; padding: 6rpx 16rpx; border-radius: 10rpx; }
.rectification-count-chip.pending { background: #fef2f2; color: #dc2626; }
.rectification-count-chip.done { background: #f0fdf4; color: #16a34a; }
.rectification-item { padding: 20rpx; margin-top: 16rpx; background: #f8fafc; border-radius: 14rpx; border: 2rpx solid #f1f5f9; border-left: 6rpx solid #3b82f6; }
.rectification-item-done { background: #f0fdf4; border-color: #dcfce7; border-left-color: #22c55e; opacity: 0.85; }
.rectification-item:last-child { margin-bottom: 0; }
.rectification-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10rpx; }
.rectification-index { font-size: 22rpx; font-weight: 700; color: #3b82f6; }
.rectification-time { font-size: 22rpx; color: #94a3b8; }
.rectification-content { display: block; font-size: 26rpx; color: #1e293b; line-height: 1.65; margin-bottom: 14rpx; }
.rectification-status-row { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8rpx; }
.rectification-tag-group { display: flex; gap: 10rpx; }
.rectification-tag { font-size: 20rpx; padding: 4rpx 14rpx; border-radius: 999rpx; font-weight: 500; }
.rectification-tag-viewed { background: #dbeafe; color: #2563eb; }
.rectification-tag-unviewed { background: #fef3c7; color: #d97706; }
.rectification-tag-done { background: #dcfce7; color: #16a34a; }
.rectification-tag-pending { background: #fee2e2; color: #dc2626; }
.rectification-viewed-time { font-size: 20rpx; color: #94a3b8; }
.rectification-reply { margin-top: 12rpx; padding: 14rpx 16rpx; background: #eff6ff; border-radius: 10rpx; }
.rectification-reply-label { font-size: 22rpx; color: #6b7280; font-weight: 500; }
.rectification-reply-text { font-size: 24rpx; color: #374151; line-height: 1.6; }
.rectification-completed-time { display: block; margin-top: 8rpx; font-size: 20rpx; color: #16a34a; }
.rectification-loading { padding: 20rpx 0; text-align: center; }
.rectification-loading-text { font-size: 22rpx; color: #9ca3af; }

/* ========== Sub Page Misc ========== */
.calendar { margin-top: 12rpx; display: flex; flex-wrap: wrap; gap: 8rpx; }
.day { width: calc(14.285% - 7rpx); background: #f3f4f6; border-radius: 8rpx; text-align: center; padding: 9rpx 0; font-size: 20rpx; color: #4b5563; }
.task { display: flex; align-items: center; gap: 10rpx; margin-top: 10rpx; font-size: 24rpx; color: #374151; }

/* ========== Nurse Profile Card ========== */
.profile-card { background: #fff; border-radius: 20rpx; margin: 24rpx 24rpx 16rpx; overflow: hidden; box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.04); }
.profile-banner { height: 140rpx; background: linear-gradient(135deg, var(--qc-primary), #2563eb); }
.profile-body { display: flex; flex-direction: column; align-items: center; padding: 0 28rpx 28rpx; margin-top: -70rpx; }
.profile-avatar-lg { width: 140rpx; height: 140rpx; border-radius: 50%; background: linear-gradient(135deg, var(--qc-primary), #60a5fa); border: 8rpx solid #fff; display: flex; align-items: center; justify-content: center; }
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
.clickable { text-decoration: underline; text-underline-offset: 4rpx; }

/* ========== Sub Page Detail Rows ========== */
.sub-detail-rows { display: flex; flex-direction: column; gap: 14rpx; margin-top: 16rpx; }
.sub-detail-row { display: flex; align-items: flex-start; gap: 16rpx; }
.sub-detail-label { font-size: 24rpx; color: #9ca3af; width: 120rpx; flex-shrink: 0; }
.sub-detail-value { font-size: 24rpx; color: #374151; flex: 1; }
.sub-detail-value.mono { font-family: monospace; letter-spacing: 1rpx; }
.handover-actions { display: flex; gap: 12rpx; justify-content: flex-end; margin-top: 16rpx; padding-top: 12rpx; border-top: 1rpx solid #f3f4f6; }
.action-btn-sm { padding: 10rpx 28rpx; border-radius: 10rpx; }
.action-btn-sm-text { font-size: 24rpx; font-weight: 600; }
.action-approve { background: #dcfce7; }
.action-approve .action-btn-sm-text { color: #16a34a; }
.action-reject { background: #fee2e2; }
.action-reject .action-btn-sm-text { color: #dc2626; }
.sub-btn-row { display: flex; gap: 12rpx; margin-top: 16rpx; padding-top: 16rpx; border-top: 2rpx solid #f3f4f6; }

/* ========== Complaint Type Tag ========== */
.complaint-type-tag { font-size: 22rpx; background: #fff7ed; color: #ea580c; padding: 4rpx 16rpx; border-radius: 20rpx; }

/* ========== Schedule Overview ========== */
.schedule-overview { display: flex; gap: 16rpx; margin-bottom: 20rpx; }
.schedule-stat { flex: 1; text-align: center; padding: 20rpx; background: #f9fafb; border-radius: 14rpx; }
.schedule-stat-num { font-size: 40rpx; font-weight: bold; color: #1f2937; display: block; }
.schedule-stat-num.green { color: #22c55e; }
.schedule-stat-num.orange { color: #f97316; }
.schedule-stat-num.red { color: #ef4444; }
.schedule-stat-label { font-size: 22rpx; color: #6b7280; display: block; margin-top: 4rpx; }

/* ========== Progress Bar ========== */
.progress-bar-wrap { flex: 1; height: 16rpx; background: #f3f4f6; border-radius: 8rpx; overflow: hidden; }
.progress-bar-fill { height: 100%; background: linear-gradient(90deg, #3b82f6, #60a5fa); border-radius: 8rpx; }

/* ========== Fee Cards ========== */
.fee-cards { padding: 0 24rpx; display: flex; flex-direction: column; gap: 16rpx; }
.fee-card { border-radius: 20rpx; padding: 28rpx 24rpx; color: #fff; }
.fee-card-total { background: linear-gradient(135deg, #1890ff, #36cfc9); }
.fee-card-settled { background: linear-gradient(135deg, #11998e, #38ef7d); }
.fee-card-pending { background: linear-gradient(135deg, #fa8c16, #fadb14); }
.fee-card-num { font-size: 44rpx; font-weight: bold; display: block; }
.fee-card-label { font-size: 24rpx; opacity: 0.9; display: block; margin-top: 4rpx; }

/* ========== Standards List ========== */
.standard-list { display: flex; flex-direction: column; gap: 12rpx; }
.standard-item { display: flex; align-items: center; gap: 16rpx; padding: 16rpx; background: #f9fafb; border-radius: 12rpx; }
.standard-num { width: 44rpx; height: 44rpx; border-radius: 50%; background: #dbeafe; color: #3b82f6; font-size: 24rpx; font-weight: bold; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.standard-text { font-size: 24rpx; color: #374151; flex: 1; line-height: 1.5; }

/* ========== Report Buttons ========== */
.report-btn-list { display: flex; flex-direction: column; gap: 8rpx; }

/* ========== Form Group ========== */
.form-group { margin-bottom: 20rpx; }
.form-label { font-size: 24rpx; color: #6b7280; display: block; margin-bottom: 8rpx; }
.form-input { width: 100%; border: 2rpx solid #e5e7eb; border-radius: 14rpx; padding: 0 24rpx; height: 80rpx; font-size: 26rpx; box-sizing: border-box; background: #f9fafb; }

/* ========== Bank Card ========== */
.bank-card { padding: 24rpx; background: linear-gradient(135deg, #1f2937, #374151); border-radius: 16rpx; margin-bottom: 16rpx; }
.bank-name { display: block; font-size: 26rpx; color: #e5e7eb; margin-bottom: 16rpx; }
.bank-no { display: block; font-size: 36rpx; color: #fff; font-weight: bold; letter-spacing: 4rpx; }

/* ========== Satisfaction ========== */
.satisfaction-overview { display: flex; gap: 12rpx; padding: 0 24rpx 16rpx; }
.satisfaction-stat { flex: 1; text-align: center; padding: 20rpx 8rpx; background: #fff; border-radius: 16rpx; box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06); }
.satisfaction-num { font-size: 36rpx; font-weight: bold; color: #1f2937; display: block; }
.satisfaction-num.red { color: #ef4444; }
.satisfaction-label { font-size: 22rpx; color: #6b7280; display: block; margin-top: 4rpx; }

/* ========== Review Rating ========== */
.review-rating { display: flex; align-items: center; gap: 4rpx; font-size: 24rpx; color: #f97316; background: #fff7ed; padding: 4rpx 12rpx; border-radius: 8rpx; }

/* ========== Collapsible Log & Review ========== */
.box-head-clickable { cursor: pointer; }
.box-head-left { display: flex; align-items: center; gap: 12rpx; flex: 1; }
.box-head-left .box-title { margin-bottom: 0; }
.box-toggle-arrow { width: 28rpx; height: 28rpx; opacity: 0.35; flex-shrink: 0; transform: rotate(90deg); transition: transform 0.25s ease; }
.box-toggle-arrow.expanded { transform: rotate(270deg); }

.qc-review-block { padding-bottom: 20rpx; }
.qc-review-block-border { margin-top: 20rpx; padding-top: 20rpx; border-top: 2rpx solid #f3f4f6; }
.qc-review-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12rpx; }
.qc-review-type-row { display: flex; align-items: center; gap: 10rpx; }
.qc-review-type-tag { font-size: 20rpx; color: #ea580c; background: #fff7ed; padding: 2rpx 12rpx; border-radius: 8rpx; }
.qc-review-stars { display: flex; gap: 2rpx; }
.qc-review-star-wrap { position: relative; width: 28rpx; height: 28rpx; }
.qc-review-star-half { position: absolute; top: 0; height: 100%; overflow: hidden; }
.qc-review-star-half-l { left: 0; width: 50%; }
.qc-review-star-half-r { right: 0; width: 50%; }
.qc-review-star-half-r .qc-review-star-c { margin-left: -100%; }
.qc-review-star-c { font-size: 28rpx; color: #e5e7eb; display: block; width: 28rpx; line-height: 1; }
.qc-review-star-c.active { color: #f59e0b; }
.qc-review-rating-label { font-size: 22rpx; color: #f59e0b; font-weight: 600; }
.qc-review-time { font-size: 22rpx; color: #9ca3af; }
.qc-review-comment { font-size: 26rpx; color: #374151; line-height: 1.6; display: block; margin-bottom: 12rpx; }
.qc-review-tags { display: flex; flex-wrap: wrap; gap: 10rpx; }
.qc-review-tag { font-size: 22rpx; color: #6b7280; background: #f3f4f6; padding: 6rpx 16rpx; border-radius: 8rpx; }

/* ========== 班组评分 Tab ========== */
.team-score-header { padding: 20rpx 8rpx 16rpx; }
.team-score-title { display: block; font-size: 34rpx; font-weight: 700; color: #1f2937; }
.team-score-sub { display: block; font-size: 24rpx; color: #9ca3af; margin-top: 4rpx; }
.empty-tip-sm { font-size: 24rpx; color: #9ca3af; }
.team-month-nav { display: flex; align-items: center; justify-content: space-between; }
.tm-btn { width: 52rpx; height: 52rpx; border-radius: 50%; background: #f3f4f6; display: flex; align-items: center; justify-content: center; }
.tm-btn:active { background: #e5e7eb; }
.tm-btn-text { font-size: 34rpx; color: #6b7280; font-weight: 700; }
.tm-label { font-size: 28rpx; font-weight: 600; color: #1f2937; }

.team-score-card { transition: all 0.2s; }
.tsc-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16rpx; }
.tsc-name { display: block; font-size: 30rpx; font-weight: 700; color: #1f2937; }
.tsc-hospital { display: block; font-size: 22rpx; color: #9ca3af; margin-top: 4rpx; }
.tsc-score-badge { background: linear-gradient(135deg, #f59e0b, #ea580c); border-radius: 16rpx; padding: 12rpx 20rpx; text-align: center; }
.tsc-score-num { display: block; font-size: 32rpx; font-weight: 700; color: #fff; }
.tsc-score-label { display: block; font-size: 18rpx; color: rgba(255,255,255,0.8); }

.tsc-scores { margin-bottom: 16rpx; }
.tsc-score-item { display: flex; align-items: center; gap: 12rpx; margin-bottom: 10rpx; }
.tsc-si-label { font-size: 22rpx; color: #6b7280; width: 120rpx; flex-shrink: 0; }
.tsc-si-bar { flex: 1; height: 16rpx; background: #f3f4f6; border-radius: 8rpx; overflow: hidden; }
.tsc-si-fill { height: 100%; background: linear-gradient(90deg, #f59e0b, #ea580c); border-radius: 8rpx; transition: width 0.3s; }
.tsc-si-fill.fill-blue { background: linear-gradient(90deg, #3b82f6, #1d4ed8); }
.tsc-si-fill.fill-green { background: linear-gradient(90deg, #22c55e, #16a34a); }
.tsc-si-num { font-size: 22rpx; font-weight: 600; color: #374151; width: 60rpx; text-align: right; }

.tsc-comments { margin-top: 12rpx; padding: 12rpx; background: #f9fafb; border-radius: 12rpx; }
.tsc-comments-label { font-size: 22rpx; color: #9ca3af; }
.tsc-comments-text { font-size: 24rpx; color: #374151; }

.tsc-actions { display: flex; gap: 12rpx; padding-top: 16rpx; border-top: 1rpx solid #f3f4f6; }
.tsc-btn { flex: 1; height: 68rpx; border-radius: 14rpx; display: flex; align-items: center; justify-content: center; }
.tsc-btn:active { transform: scale(0.97); }
.tsc-btn-score { background: linear-gradient(135deg, #f59e0b, #ea580c); }
.tsc-btn-text { font-size: 26rpx; font-weight: 600; color: #fff; }
.tsc-btn-logs { background: #eff6ff; }
.tsc-btn-handover { background: #f0fdf4; }
.tsc-btn-text-sec { font-size: 24rpx; font-weight: 600; color: #6b7280; }

/* 评分弹窗 */
.ts-modal-mask { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); z-index: 2000; display: flex; align-items: center; justify-content: center; }
.ts-modal { width: 88%; max-height: 80vh; background: #fff; border-radius: 24rpx; overflow: hidden; display: flex; flex-direction: column; }
.ts-modal-header { display: flex; justify-content: space-between; align-items: center; padding: 24rpx; border-bottom: 1rpx solid #f3f4f6; }
.ts-modal-title { font-size: 30rpx; font-weight: 700; color: #1f2937; }
.ts-modal-close { font-size: 34rpx; color: #9ca3af; padding: 8rpx; }
.ts-modal-body { flex: 1; overflow-y: auto; padding: 24rpx; }
.ts-form-group { margin-bottom: 24rpx; }
.ts-form-label { display: block; font-size: 26rpx; color: #374151; font-weight: 600; margin-bottom: 12rpx; }
.ts-star-row { display: flex; align-items: center; gap: 8rpx; }
.ts-star { padding: 8rpx; }
.ts-star-icon { font-size: 40rpx; color: #e5e7eb; transition: color 0.15s; }
.ts-star-active { color: #f59e0b; }
.ts-star-val { font-size: 24rpx; color: #6b7280; margin-left: 8rpx; }
.ts-textarea { width: 100%; height: 160rpx; background: #f9fafb; border: 2rpx solid #f3f4f6; border-radius: 12rpx; padding: 16rpx; box-sizing: border-box; font-size: 26rpx; color: #374151; }
.ts-modal-footer { display: flex; gap: 16rpx; padding: 24rpx; border-top: 1rpx solid #f3f4f6; }
.ts-btn-cancel { flex: 1; height: 80rpx; border-radius: 16rpx; background: #f3f4f6; display: flex; align-items: center; justify-content: center; }
.ts-btn-cancel-text { font-size: 28rpx; font-weight: 600; color: #6b7280; }
.ts-btn-submit { flex: 2; height: 80rpx; border-radius: 16rpx; background: linear-gradient(135deg, #f59e0b, #ea580c); display: flex; align-items: center; justify-content: center; }
.ts-btn-submit:active { transform: scale(0.97); }
.ts-btn-submit.disabled { opacity: 0.6; pointer-events: none; }
.ts-btn-submit-text { font-size: 28rpx; font-weight: 700; color: #fff; }
</style>
