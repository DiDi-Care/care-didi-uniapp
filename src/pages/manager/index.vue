<template>
  <view class="page">
    <view class="main-content">

      <!-- ========== TAB: 工作台 ========== -->
      <template v-if="activeTab === 'home'">
        <view class="tab-page">
          <!-- 顶部用户信息 -->
          <view class="home-header">
            <view class="home-user-row">
              <view class="home-user-left">
                <view class="home-avatar">
                  <text class="home-avatar-text">{{ userInfo.name ? userInfo.name[0] : '经' }}</text>
                </view>
                <view class="home-user-info">
                  <text class="home-user-name">{{ userInfo.name || '项目经理' }}</text>
                  <text class="home-user-sub">欢迎回来，又是充满机遇的一天！</text>
                </view>
              </view>
              <view class="home-actions">
                <view class="icon-btn" @click="handleScanQr">
                  <image class="action-icon-img" src="/static/manager/icon-scan.png" mode="aspectFit" />
                </view>
                <view class="icon-btn" @click="handleGenQr">
                  <image class="action-icon-img" src="/static/manager/icon-qrcode.png" mode="aspectFit" />
                </view>
              </view>
            </view>
          </view>

          <!-- 统计卡片 -->
          <view class="stats-cards">
            <view class="stat-card-mini" @click="activeTab = 'dispatch'; dispatchStatusFilter = 'PENDING_ASSIGN'">
              <text class="stat-mini-num indigo">{{ pendingAssignCount }}</text>
              <text class="stat-mini-label">待派单</text>
            </view>
            <view class="stat-card-mini" @click="activeTab = 'dispatch'; dispatchStatusFilter = 'IN_SERVICE'">
              <text class="stat-mini-num green">{{ inServiceCount }}</text>
              <text class="stat-mini-label">服务中</text>
            </view>
            <view class="stat-card-mini" @click="goIdleNurses">
              <text class="stat-mini-num blue">{{ idleNurseCount }}</text>
              <text class="stat-mini-label">空闲护工</text>
            </view>
            <view class="stat-card-mini">
              <text class="stat-mini-num orange">{{ satisfactionRate }}%</text>
              <text class="stat-mini-label">客户满意度</text>
            </view>
          </view>

          <!-- 快捷入口 -->
          <!-- 订单调度 -->
          <view class="section-box">
            <view class="section-header-row">
              <text class="section-label">订单调度</text>
              <text class="section-link" @click="activeTab = 'dispatch'; dispatchStatusFilter = 'PENDING_ASSIGN'">查看全部 →</text>
            </view>
            <view class="dispatch-preview-list">
              <view v-if="pendingOrders.slice(0,4).length === 0" class="empty-msg">
                <text class="empty-msg-text">暂无待指派订单</text>
              </view>
              <view
                v-for="order in pendingOrders.slice(0,4)"
                :key="order.id"
                class="dpi-card"
                :style="{ borderLeftColor: getStatusBorderColor(order.status) }"
                @click="openOrderDetail(order)"
              >
                <view class="card-body">
                  <view class="card-content">
                    <view class="dpi-card-top">
                      <text class="dpi-service-name">{{ order.serviceName || '护理服务' }}</text>
                      <text v-if="order.careMode === 'TEAM'" class="dpi-status-tag dpi-tag-team">免陪照护</text>
                      <text :class="['dpi-status-tag', getOrderStatusClass(order.status)]">{{ statusNameMap[order.status] || order.status }}</text>
                    </view>
                    <view class="dpi-card-mid">
                      <view class="dpi-patient-row">
                        <image class="dpi-icon-img" src="/static/manager/order-patient.png" mode="aspectFit" />
                        <text class="dpi-patient">{{ order.patientName || '患者' }}{{ order.patientGender ? ' · ' + order.patientGender : '' }}{{ order.patientAge ? ' · ' + order.patientAge + '岁' : '' }}</text>
                      </view>
                    </view>
                    <view class="dpi-card-notes" v-if="order.patientCondition || order.notes">
                      <image class="dpi-icon-img" src="/static/manager/order-notes.png" mode="aspectFit" />
                      <text class="dpi-notes-text">{{ order.patientCondition || order.notes }}</text>
                    </view>
                    <view class="dpi-card-time">
                      <image class="dpi-icon-img" src="/static/manager/order-date.png" mode="aspectFit" />
                      <text class="dpi-time-text">{{ formatOrderDate(order.startDate) }}</text>
                      <text class="dpi-time-sep"> ~ </text>
                      <text class="dpi-time-text">{{ formatOrderDate(order.endDate) }}</text>
                    </view>
                    <view class="dpi-card-bot">
                      <image class="dpi-icon-img" src="/static/manager/order-location.png" mode="aspectFit" />
                      <text class="dpi-hospital">{{ order.hospitalName || order.hospital || '未知医院' }}{{ order.departmentName ? ' · ' + order.departmentName : '' }}{{ order.bedNumber ? ' · ' + order.bedNumber + '床' : '' }}</text>
                    </view>
                    <view class="order-card-footer">
                      <view>
                        <text class="footer-label">订单金额</text>
                        <text class="footer-price">¥{{ order.totalPrice || order.price || 0 }}</text>
                      </view>
                      <view class="dispatch-btn" @click.stop="openDispatchModal(order)" v-if="order.status === 'PENDING_ASSIGN'">
                        <text class="dispatch-btn-text">{{ order.careMode === 'TEAM' ? '指派班组' : '指派护工' }}</text>
                      </view>
                    </view>
                  </view>
                  <view class="card-arrow-col">
                    <image class="card-arrow" src="/static/manager/icon-arrow-right.png" mode="aspectFit" />
                  </view>
                </view>
              </view>
            </view>
          </view>
        </view>
      </template>

      <!-- ========== TAB: 派单 ========== -->
      <template v-if="activeTab === 'dispatch'">

        <!-- 派单 - 订单列表 -->
        <template v-if="dispatchView === 'ORDER_LIST'">
          <view class="tab-page">
            <view class="sticky-header">
              <text class="sticky-title">订单调度</text>
            </view>

            <!-- 搜索栏 + Tab -->
            <view class="dispatch-filter-box">
              <view class="dispatch-search-bar">
                <view class="dispatch-search-wrap">
                  <image class="search-icon-img" src="/static/images/icon-search.png" mode="aspectFit" />
                  <input
                    v-model="dispatchSearchKey"
                    class="dispatch-search-input"
                    placeholder="搜索订单号/服务项/姓名/医院/科室/床位/护工"
                    placeholder-class="dispatch-search-placeholder"
                    @input="onDispatchSearch"
                  />
                  <text v-if="dispatchSearchKey" class="dispatch-search-clear" @click="dispatchSearchKey = ''">✕</text>
                </view>
              </view>
              <view class="dispatch-tabs">
                <view class="dispatch-tab dispatch-tab-pinned" :class="{ 'dispatch-tab-active': dispatchStatusFilter === 'ALL' }" @click="dispatchStatusFilter = 'ALL'">全部</view>
                <scroll-view scroll-x class="dispatch-tabs-scroll" @scroll="onDispatchTabScroll">
                  <view class="dispatch-tabs-scroll-inner">
                    <view v-for="tab in dispatchTabs.slice(1)" :key="tab.key" class="dispatch-tab" :class="{ 'dispatch-tab-active': dispatchStatusFilter === tab.key }" @click="dispatchStatusFilter = tab.key">{{ tab.label }}</view>
                  </view>
                </scroll-view>
                <image class="dispatch-tab-arrow" :class="{ 'dispatch-tab-arrow-hide': dispatchTabScrolledEnd }" src="/static/manager/icon-arrow-right.png" mode="aspectFit" />
              </view>
            </view>

            <scroll-view
              scroll-y
              :show-scrollbar="false"
              class="dispatch-list"
              @scrolltolower="loadMoreDispatchOrders"
            >
              <view v-if="filteredDispatchOrders.length === 0 && !dispatchLoading" class="empty-center">
                <text class="empty-icon-big">📋</text>
                <text class="empty-label">暂无{{ dispatchStatusFilter === 'ALL' ? '' : dispatchTabs.find(t=>t.key===dispatchStatusFilter)?.label }}订单</text>
              </view>
              <view v-for="order in filteredDispatchOrders" :key="order.id" class="order-card" :style="{ borderLeftColor: getStatusBorderColor(order.status) }" @click="openOrderDetail(order)">
                <view class="card-body">
                  <view class="card-content">
                    <view class="order-card-top">
                      <text class="order-card-title">{{ order.serviceName || '护理服务' }}</text>
                      <text v-if="order.careMode === 'TEAM'" class="order-badge order-badge-team">免陪照护</text>
                      <text :class="['order-badge', getOrderStatusClass(order.status)]">{{ statusNameMap[order.status] || '待指派' }}</text>
                    </view>
                    <view class="order-detail-rows">
                      <view class="detail-row">
                        <image class="detail-icon-img" src="/static/manager/order-patient.png" mode="aspectFit" />
                        <text class="detail-text">{{ order.patientName || '未知' }}{{ order.patientGender ? ' · ' + order.patientGender : '' }}{{ order.patientAge ? ' · ' + order.patientAge + '岁' : '' }}</text>
                      </view>
                      <view class="detail-row" v-if="order.patientCondition || order.notes">
                        <image class="detail-icon-img" src="/static/manager/order-notes.png" mode="aspectFit" />
                        <text class="detail-text condition-text">{{ order.patientCondition || order.notes }}</text>
                      </view>
                      <view class="detail-row" v-if="order.startDate">
                        <image class="detail-icon-img" src="/static/manager/order-date.png" mode="aspectFit" />
                        <text class="detail-text-secondary">{{ formatOrderDate(order.startDate) }} ~ {{ formatOrderDate(order.endDate) }}</text>
                      </view>
                      <view class="detail-row">
                        <image class="detail-icon-img" src="/static/manager/order-location.png" mode="aspectFit" />
                        <text class="detail-text-muted">{{ order.hospitalName || order.hospital || '' }}{{ order.departmentName || order.department ? ' · ' + (order.departmentName || order.department) : '' }}{{ order.bedNumber ? ' · ' + order.bedNumber + '床' : '' }}</text>
                      </view>
                    </view>
                    <view class="order-card-footer">
                      <view>
                        <text class="footer-label">订单金额</text>
                        <text class="footer-price">¥{{ order.totalPrice || order.price || 0 }}</text>
                      </view>
                      <view class="dispatch-btn" @click.stop="openDispatchModal(order)" v-if="order.status === 'PENDING_ASSIGN'">
                        <text class="dispatch-btn-text">{{ order.careMode === 'TEAM' ? '指派班组' : '指派护工' }}</text>
                      </view>
                    </view>
                  </view>
                  <view class="card-arrow-col">
                    <image class="card-arrow" src="/static/manager/icon-arrow-right.png" mode="aspectFit" />
                  </view>
                </view>
              </view>

              <!-- 加载状态 -->
              <view class="list-footer">
                <text v-if="dispatchLoading" class="footer-text">加载中...</text>
                <text v-else-if="dispatchNoMore" class="footer-text">— 已加载全部 —</text>
              </view>
            </scroll-view>
          </view>
        </template>

        <!-- 派单 - 选择班组（免陪照护） -->
        <template v-if="dispatchView === 'SELECT_TEAM'">
          <view class="tab-page">
            <view class="sticky-header">
              <view class="back-btn" @click="dispatchView = 'ORDER_LIST'"><text class="back-arrow">←</text></view>
              <text class="sticky-title">选择班组</text>
            </view>

            <!-- 订单简要 -->
            <view class="team-order-summary" v-if="selectedOrder">
              <text class="tos-label">{{ selectedOrder.patientName || '患者' }} · {{ selectedOrder.hospitalName || '' }} · {{ selectedOrder.bedNumber ? selectedOrder.bedNumber + '床' : '' }}</text>
            </view>

            <view v-if="availableTeams.length === 0" class="empty-msg"><text class="empty-msg-text">暂无可用班组</text></view>
            <view v-else class="team-select-list">
              <view v-for="t in availableTeams" :key="t.id"
                :class="['team-select-card', selectedTeam?.id === t.id ? 'team-select-active' : '']"
                @click="selectedTeam = selectedTeam?.id === t.id ? null : t">
                <view class="tsc-left">
                  <view class="tsc-avatar"><text class="tsc-avatar-text">{{ (t.teamName || '组')[0] }}</text></view>
                  <view class="tsc-info">
                    <view class="tsc-row1">
                      <text class="tsc-name">{{ t.teamName }}</text>
                      <text class="tsc-pattern">{{ t.shiftPattern === 'THREE_SHIFT' ? '三班制' : '两班制' }}</text>
                    </view>
                    <view class="tsc-row2">
                      <text class="tsc-meta">组长：{{ t.teamLeaderName || '-' }}</text>
                      <text class="tsc-meta">{{ t.memberCount }}人</text>
                    </view>
                    <view class="tsc-row3">
                      <text class="tsc-loc">{{ t.hospitalName || '-' }} · {{ t.departmentName || '-' }}</text>
                    </view>
                    <view class="tsc-capacity-bar">
                      <view class="tsc-bar-bg">
                        <view class="tsc-bar-fill" :style="{ width: Math.min(100, (t.currentPatientCount / t.maxPatients) * 100) + '%' }"></view>
                      </view>
                      <text class="tsc-bar-text">{{ t.currentPatientCount }}/{{ t.maxPatients }}患者</text>
                    </view>
                  </view>
                </view>
                <view v-if="selectedTeam?.id === t.id" class="tsc-check"><text class="tsc-check-text">✓</text></view>
              </view>
            </view>

            <!-- 底部确认 -->
            <view class="bottom-fixed-bar">
              <view class="confirm-dispatch-btn" :class="{ 'btn-disabled': !selectedTeam }" @click="handleTeamDispatchDirect">
                <text class="confirm-dispatch-text">{{ submitting ? '派单中...' : selectedTeam ? '确认派单到 ' + selectedTeam.teamName : '请选择班组' }}</text>
              </view>
            </view>
          </view>
        </template>

        <!-- 派单 - 选择护工 -->
        <template v-if="dispatchView === 'SELECT_NURSE'">
          <view class="tab-page">
            <view class="sticky-header">
              <view class="back-btn" @click="dispatchView = 'ORDER_LIST'"><text class="back-arrow">←</text></view>
              <text class="sticky-title">选择护工</text>
            </view>
            <view class="search-box">
              <view class="search-input-wrap">
                <image class="search-icon-img" src="/static/images/icon-search.png" mode="aspectFit" />
                <input class="search-input" v-model="nurseSearchQuery" placeholder="搜索姓名 / 技能" @input="handleNurseSearch" />
              </view>
            </view>
            <view class="nurse-select-list">
              <view v-for="nurse in filteredNurses" :key="nurse.id" class="nurse-select-card">
                <view class="nurse-avatar-wrap">
                  <view class="nurse-avatar-circle">
                    <text class="nurse-avatar-char">{{ nurse.name ? nurse.name[0] : '护' }}</text>
                  </view>
                  <view :class="['nurse-status-dot', nurse.canTakeMore ? 'dot-green' : 'dot-orange']"></view>
                </view>
                <view class="nurse-select-info">
                  <view class="nurse-name-row">
                    <text class="nurse-select-name">{{ nurse.name }}</text>
                    <view class="nurse-rating-tag">
                      <image class="star-icon" src="/static/manager/order-star.png" mode="aspectFit" />
                      <text class="rating-val">{{ nurse.rating || 4.8 }}</text>
                    </view>
                  </view>
                  <view class="nurse-meta-row">
                    <image class="nurse-meta-icon" src="/static/manager/order-location.png" mode="aspectFit" />
                    <text class="nurse-meta-text">{{ nurse.distance || nurse.hospitalName || '' }}</text>
                  </view>
                  <view class="nurse-skills-row">
                    <text class="skill-chip" v-for="(skill, i) in parseSkills(nurse.skills).slice(0, 3)" :key="i">{{ skill }}</text>
                  </view>
                  <view class="nurse-load-row">
                    <text class="nurse-load-text">已有单数：{{ nurse.activeOrderCount || 0 }}</text>
                    <text class="nurse-load-dot">·</text>
                    <text class="nurse-load-text">还能接：{{ nurse.receivableOrderCount || 0 }}</text>
                  </view>

                </view>
                <view class="phone-call-btn" @click.stop="makeCall(nurse.phone)">
                  <image class="phone-icon" src="/static/manager/icon-phone.png" mode="aspectFit" />
                </view>
                <view class="nurse-select-right">
                  <view class="select-nurse-btn" @click="handleSelectNurse(nurse)">
                    <text class="select-nurse-btn-text">指派</text>
                  </view>
                </view>
              </view>
              <view v-if="filteredNurses.length === 0" class="empty-center">
                <text class="empty-label">暂无可用护工</text>
              </view>
            </view>
          </view>
        </template>

        <!-- 派单 - 派单配置 -->
        <template v-if="dispatchView === 'CONFIG'">
          <view class="tab-page">
            <view class="sticky-header">
              <view class="back-btn" @click="dispatchView = isTeamDispatch ? 'SELECT_TEAM' : 'SELECT_NURSE'"><text class="back-arrow">←</text></view>
              <text class="sticky-title">{{ isTeamDispatch ? '确认班组派单' : '派单配置' }}</text>
            </view>
            <view class="config-content">
              <!-- 信息卡片 -->
              <view class="config-info-card">
                <view class="config-row">
                  <text class="config-label">服务单号</text>
                  <text class="config-value mono">{{ selectedOrder?.orderNo || (selectedOrder?.id ? selectedOrder.id.slice(-8).toUpperCase() : '--') }}</text>
                </view>
                <view class="config-row">
                  <text class="config-label">服务项目</text>
                  <text class="config-value">{{ selectedOrder?.serviceName || '护理服务' }}</text>
                </view>
                <view class="config-row">
                  <text class="config-label">服务对象</text>
                  <text class="config-value">{{ selectedOrder?.patientName || '未知' }}{{ selectedOrder?.patientGender ? ' · ' + selectedOrder.patientGender : '' }}{{ selectedOrder?.patientAge ? ' · ' + selectedOrder.patientAge + '岁' : '' }}</text>
                </view>
                <view class="config-row" v-if="selectedOrder?.patientCondition || selectedOrder?.notes">
                  <text class="config-label">病情描述</text>
                  <text class="config-value config-value-wrap">{{ selectedOrder?.patientCondition || selectedOrder?.notes }}</text>
                </view>
                <view class="config-row" v-if="selectedOrder?.hospitalName || selectedOrder?.hospital">
                  <text class="config-label">就诊医院</text>
                  <text class="config-value">{{ selectedOrder?.hospitalName || selectedOrder?.hospital }}</text>
                </view>
                <view class="config-row" v-if="selectedOrder?.departmentName || selectedOrder?.department">
                  <text class="config-label">科室</text>
                  <text class="config-value">{{ selectedOrder?.departmentName || selectedOrder?.department }}</text>
                </view>
                <view class="config-row" v-if="selectedOrder?.bedNumber">
                  <text class="config-label">床号</text>
                  <text class="config-value">{{ selectedOrder.bedNumber }}床</text>
                </view>
                <view class="config-row" v-if="isTeamDispatch">
                  <text class="config-label">指派班组</text>
                  <text class="config-value indigo">{{ selectedTeam?.teamName }}（{{ selectedTeam?.memberCount }}人）</text>
                </view>
                <view class="config-row" v-else>
                  <text class="config-label">指派护工</text>
                  <text class="config-value indigo">{{ selectedNurse?.name }}</text>
                </view>
              </view>
              <!-- 表单 -->
              <view class="config-form-card">
                <view class="form-group">
                  <view class="form-label-row">
                    <text class="form-label">护工佣金 (¥)</text>
                  </view>
                  <input class="form-input big" :value="dispatchConfig.commission" @input="dispatchConfig.commission = $event.detail.value" type="number" placeholder="请输入佣金金额" />
                  <text class="form-hint">订单总额 ¥{{ selectedOrder?.totalPrice || 0 }}，默认 80%</text>
                </view>
                <view class="form-group">
                  <text class="form-label">护理需求/备注</text>
                  <textarea class="form-textarea" v-model="dispatchConfig.requirements" placeholder="请输入具体的护理要求..." />
                </view>
                <view class="form-group">
                  <text class="form-label">定制护理日志任务</text>
                  <view class="task-check-list">
                    <view class="task-check-item" v-for="task in STANDARD_LOG_TASKS" :key="task" @click="toggleTask(task)">
                      <view :class="['task-checkbox', dispatchConfig.tasks.includes(task) && 'checked']">
                        <text v-if="dispatchConfig.tasks.includes(task)" class="check-mark">✓</text>
                      </view>
                      <text class="task-check-text">{{ task }}</text>
                    </view>
                  </view>
                </view>
              </view>
            </view>
            <view class="bottom-fixed-bar">
              <view class="confirm-dispatch-btn" @click="handleConfirmDispatch">
                <text class="confirm-dispatch-text">{{ submitting ? '派单中...' : '确认派单' }}</text>
              </view>
            </view>
          </view>
        </template>

        <!-- 订单详情 -->
        <template v-if="dispatchView === 'ORDER_DETAIL' && detailOrder">
          <view class="tab-page">
            <view class="sticky-header">
              <view class="back-btn" @click="goBackFromDetail"><text class="back-arrow">←</text></view>
              <text class="sticky-title">订单详情</text>
            </view>
            <scroll-view scroll-y class="detail-scroll" :show-scrollbar="false">
              <view class="detail-box">
                <view class="detail-box-head">
                  <text class="detail-box-title">订单信息</text>
                  <text class="detail-box-no">{{ detailOrder.orderNo || detailOrder.id }}</text>
                </view>
                <view class="mgr-detail-grid">
                  <text class="mgr-meta">姓名：{{ detailOrder.patientName || '-' }}</text>
                  <text class="mgr-meta">性别：{{ detailOrder.patientGender || '-' }}</text>
                  <text class="mgr-meta">年龄：{{ detailOrder.patientAge || '-' }}</text>
                  <text class="mgr-meta">医院：{{ detailOrder.hospitalName || detailOrder.hospital || '-' }}</text>
                  <text class="mgr-meta">科室：{{ detailOrder.departmentName || detailOrder.department || '-' }}</text>
                  <text class="mgr-meta">床位：{{ detailOrder.bedNumber ? detailOrder.bedNumber + '床' : '-' }}</text>
                  <text class="mgr-meta">服务：{{ detailOrder.serviceName || '护理服务' }}</text>
                  <text class="mgr-meta">服务天数：{{ detailOrder.days ? detailOrder.days + '天' : '-' }}</text>
                  <text v-if="detailOrder.startDate" class="mgr-meta mgr-meta-full">服务开始时间：{{ formatOrderDate(detailOrder.startDate) }}</text>
                  <text v-if="detailOrder.endDate" class="mgr-meta mgr-meta-full">服务结束时间：{{ formatOrderDate(detailOrder.endDate) }}</text>
                  <view v-if="detailOrder.contactPhone" class="mgr-meta-full mgr-contact-phone" @click="makeCall(detailOrder.contactPhone)">
                    <image class="mgr-contact-phone-icon" src="/static/manager/icon-phone.png" mode="aspectFit" />
                    <text class="mgr-contact-phone-text">{{ detailOrder.contactPhone }}</text>
                  </view>
                  <view v-if="detailOrder.patientCondition || detailOrder.notes || detailOrder.managerNotes || detailOrder.dispatchRequirements" class="mgr-meta-full mgr-condition-inline">
                    <view v-if="detailOrder.patientCondition" class="mgr-condition-item">
                      <text class="mgr-condition-tag">患者病况</text>
                      <text class="mgr-condition-text">{{ detailOrder.patientCondition }}</text>
                    </view>
                    <view v-if="detailOrder.notes" class="mgr-condition-item">
                      <text class="mgr-condition-tag">下单备注</text>
                      <text class="mgr-condition-text">{{ detailOrder.notes }}</text>
                    </view>
                    <view v-if="detailOrder.managerNotes || detailOrder.dispatchRequirements" class="mgr-condition-item">
                      <text class="mgr-condition-tag">指派备注</text>
                      <text class="mgr-condition-text">{{ detailOrder.managerNotes || detailOrder.dispatchRequirements }}</text>
                    </view>
                  </view>
                </view>
                <view v-if="detailOrder.nurseName" class="mgr-nurse-card" @click="goNurseFromDetail(detailOrder)">
                  <view class="mgr-nurse-body">
                    <text class="mgr-nurse-name">{{ detailOrder.nurseName }}</text>
                    <view class="mgr-nurse-phone" @click.stop="makeCall(detailOrder.nursePhone)">
                      <image class="mgr-nurse-phone-icon" src="/static/manager/icon-phone.png" mode="aspectFit" />
                      <text class="mgr-nurse-phone-text">{{ detailOrder.nursePhone || '暂无电话' }}</text>
                    </view>
                  </view>
                  <image class="mgr-nurse-arrow" src="/static/manager/icon-arrow-right.png" mode="aspectFit" />
                </view>
                <view v-if="detailOrder.status === 'PENDING_ASSIGN'" class="detail-dispatch-row">
                  <view class="dispatch-btn" @click.stop="openDispatchModal(detailOrder)">
                    <text class="dispatch-btn-text">指派护工</text>
                  </view>
                </view>
                <view class="detail-dispatch-row" style="margin-top: 20rpx; display: flex; gap: 20rpx; justify-content: space-between;">
                  <view class="dispatch-btn" style="flex: 1; background-color: #f3f4f6; border: 1px solid #e5e7eb;" @click.stop="openModifyOrder">
                    <text class="dispatch-btn-text" style="color: #4f46e5;">修改订单</text>
                  </view>
                  <view class="dispatch-btn" style="flex: 1; background-color: #fef2f2; border: 1px solid #fee2e2;" @click.stop="handleTerminateOrder">
                    <text class="dispatch-btn-text" style="color: #dc2626;">挂起/结束订单</text>
                  </view>
                </view>
              </view>


              <view class="detail-box">
                <view class="detail-box-head detail-box-head-clickable" @click="mgrLogExpanded = !mgrLogExpanded">
                  <view class="detail-box-head-left">
                    <text class="detail-box-title">护理日志</text>
                    <text class="mgr-meta">共 {{ detailOrderLogs.length }} 条</text>
                  </view>
                  <image class="detail-box-toggle-arrow" :class="{ expanded: mgrLogExpanded }" src="/static/manager/icon-arrow-right.png" mode="aspectFit" />
                </view>
                <view v-if="mgrLogExpanded">
                  <view v-if="detailOrderLogsLoading" class="empty-msg"><text class="empty-msg-text">加载中...</text></view>
                  <view v-else-if="detailOrderLogs.length === 0" class="empty-msg"><text class="empty-msg-text">暂无护理日志</text></view>
                  <view v-for="log in detailOrderLogs" :key="log.id" class="mgr-log-box" :class="log.isAbnormal ? 'mgr-log-abnormal' : ''" @click="openLogDetail(log)">
                    <view class="mgr-log-head">
                      <text class="mgr-log-time">{{ formatLogTime(log.serviceTime) }}</text>
                      <text :class="['mgr-log-tag', log.status === 'REJECTED' ? 'mgr-log-tag-red' : log.status === 'APPROVED' ? 'mgr-log-tag-green' : '']">{{ logStatusName(log.status) }}</text>
                    </view>
                    <text class="mgr-log-content">{{ log.content || '暂无内容' }}</text>
                    <view class="mgr-log-foot">
                      <text class="mgr-log-care">{{ log.careItems || '日常护理' }}{{ log.nurseName ? ' · ' + log.nurseName : '' }}</text>
                      <text class="mgr-log-go">查看详情 ></text>
                    </view>
                  </view>
                </view>
              </view>

              <!-- 用户评价 -->
              <view class="detail-box" v-if="detailOrder.status === 'COMPLETED' && mgrOrderReviews.length > 0">
                <view class="detail-box-head">
                  <text class="detail-box-title">用户评价</text>
                </view>
                <view v-for="(rv, idx) in mgrOrderReviews" :key="rv.id" class="mgr-review-block" :class="{ 'mgr-review-block-border': idx > 0 }">
                  <view class="mgr-review-head">
                    <view class="mgr-review-type-row">
                      <text class="mgr-review-type-tag" v-if="rv.type === 'APPEND'">追评</text>
                      <view class="mgr-review-stars">
                        <view v-for="s in 5" :key="s" class="mgr-review-star-wrap">
                          <view class="mgr-review-star-half mgr-review-star-half-l"><text class="mgr-review-star-c" :class="{ active: (rv.rating || 5) >= s - 0.5 }">★</text></view>
                          <view class="mgr-review-star-half mgr-review-star-half-r"><text class="mgr-review-star-c" :class="{ active: (rv.rating || 5) >= s }">★</text></view>
                        </view>
                      </view>
                      <text class="mgr-review-rating-label">{{ getMgrReviewRatingLabel(rv.rating || 5) }}</text>
                    </view>
                    <text class="mgr-review-time">{{ formatLogTime(rv.createdAt) }}</text>
                  </view>
                  <text class="mgr-review-comment" v-if="rv.comment">{{ rv.comment }}</text>
                  <view class="mgr-review-tags" v-if="rv.tags && rv.tags.length">
                    <text v-for="tag in rv.tags" :key="tag" class="mgr-review-tag">{{ tag }}</text>
                  </view>
                </view>
              </view>
            </scroll-view>
          </view>
        </template>

        <!-- 服务日志详情 -->
        <template v-if="dispatchView === 'ORDER_MODIFY' && editingOrder">
          <view class="tab-page">
            <view class="sticky-header">
              <view class="back-btn" @click="dispatchView = 'ORDER_DETAIL'"><text class="back-arrow">←</text></view>
              <text class="sticky-title">修改订单信息</text>
              <view class="header-action-text" @click="handleModifyOrder" :style="{ opacity: isSavingOrder ? '0.5' : '1', color: '#4f46e5', fontWeight: 'bold', position: 'absolute', right: '30rpx' }">保存</view>
            </view>
            <scroll-view scroll-y class="detail-scroll" :show-scrollbar="false">
              <view class="detail-box" style="padding: 30rpx;">
                <view class="mgr-form-rows">
                  <view class="mgr-form-item">
                    <text class="mgr-form-label">患者姓名</text>
                    <input class="mgr-form-input" v-model="editingOrder.patientName" placeholder="输入姓名" />
                  </view>
                  <view style="display: flex; gap: 20rpx;">
                    <view class="mgr-form-item" style="flex: 1;">
                      <text class="mgr-form-label">年龄</text>
                      <input type="number" class="mgr-form-input" v-model="editingOrder.patientAge" placeholder="年龄" />
                    </view>
                    <view class="mgr-form-item" style="flex: 1;">
                      <text class="mgr-form-label">性别 (男/女)</text>
                      <input class="mgr-form-input" v-model="editingOrder.patientGender" placeholder="性别" />
                    </view>
                  </view>
                  <view class="mgr-form-item">
                    <text class="mgr-form-label">病情描述</text>
                    <textarea class="mgr-form-input" style="height: 120rpx; padding: 10rpx;" v-model="editingOrder.patientCondition" placeholder="病情简述"></textarea>
                  </view>
                  <view class="mgr-form-item">
                    <text class="mgr-form-label">服务项目</text>
                    <input class="mgr-form-input" v-model="editingOrder.serviceName" placeholder="服务项目名称" />
                  </view>
                  <view class="mgr-form-item">
                    <text class="mgr-form-label">就诊医院</text>
                    <input class="mgr-form-input" v-model="editingOrder.hospital" placeholder="医院名" />
                  </view>
                  <view style="display: flex; gap: 20rpx;">
                    <view class="mgr-form-item" style="flex: 1;">
                      <text class="mgr-form-label">科室</text>
                      <input class="mgr-form-input" v-model="editingOrder.department" placeholder="科室" />
                    </view>
                    <view class="mgr-form-item" style="flex: 1;">
                      <text class="mgr-form-label">床位号</text>
                      <input class="mgr-form-input" v-model="editingOrder.bedNumber" placeholder="床位号" />
                    </view>
                  </view>
                  <view style="display: flex; gap: 20rpx;">
                    <view class="mgr-form-item" style="flex: 1;">
                      <text class="mgr-form-label">价格(元)</text>
                      <input type="number" class="mgr-form-input" style="color: #ff9800; font-weight: bold;" v-model="editingOrder.totalPrice" placeholder="价格" />
                    </view>
                    <view class="mgr-form-item" style="flex: 1;">
                      <text class="mgr-form-label">服务天数</text>
                      <input type="number" class="mgr-form-input" v-model="editingOrder.days" placeholder="服务天数" />
                    </view>
                  </view>
                </view>
              </view>
            </scroll-view>
          </view>
        </template>

        <!-- 服务日志详情 -->

        <template v-if="dispatchView === 'LOG_DETAIL' && detailLog">
          <view class="tab-page">
            <view class="sticky-header">
              <view class="back-btn" @click="dispatchView = 'ORDER_DETAIL'"><text class="back-arrow">←</text></view>
              <text class="sticky-title">服务日志详情</text>
            </view>
            <scroll-view scroll-y class="detail-scroll" :show-scrollbar="false">
              <view class="detail-box">
                <view class="detail-box-head">
                  <text class="detail-box-title">订单信息</text>
                  <text class="detail-box-no">{{ detailLog.orderNo || '-' }}</text>
                </view>
                <view class="mgr-detail-grid">
                  <text class="mgr-meta">姓名：{{ detailLog.patientName || '-' }}</text>
                  <text class="mgr-meta">性别：{{ detailLog.patientGender || '-' }}</text>
                  <text class="mgr-meta">年龄：{{ detailLog.patientAge || '-' }}</text>
                  <text class="mgr-meta">医院：{{ detailLog.hospitalName || '-' }}</text>
                  <text class="mgr-meta">科室：{{ detailLog.departmentName || '-' }}</text>
                  <text class="mgr-meta">床位：{{ detailLog.bedNumber ? detailLog.bedNumber + '床' : '-' }}</text>
                  <text class="mgr-meta">服务：{{ detailLog.serviceName || '护理服务' }}</text>
                  <text class="mgr-meta">服务天数：{{ detailLog.days ? detailLog.days + '天' : '-' }}</text>
                  <text v-if="detailLog.startDate" class="mgr-meta mgr-meta-full">服务开始时间：{{ formatOrderDate(detailLog.startDate) }}</text>
                  <text v-if="detailLog.endDate" class="mgr-meta mgr-meta-full">服务结束时间：{{ formatOrderDate(detailLog.endDate) }}</text>
                  <view v-if="detailOrder && detailOrder.contactPhone" class="mgr-meta-full mgr-contact-phone" @click="makeCall(detailOrder.contactPhone)">
                    <image class="mgr-contact-phone-icon" src="/static/manager/icon-phone.png" mode="aspectFit" />
                    <text class="mgr-contact-phone-text">{{ detailOrder.contactPhone }}</text>
                  </view>
                  <view v-if="detailLog.patientCondition || detailLog.orderNotes || detailLog.dispatchRemark" class="mgr-meta-full mgr-condition-inline">
                    <view v-if="detailLog.patientCondition" class="mgr-condition-item">
                      <text class="mgr-condition-tag">患者病况</text>
                      <text class="mgr-condition-text">{{ detailLog.patientCondition }}</text>
                    </view>
                    <view v-if="detailLog.orderNotes" class="mgr-condition-item">
                      <text class="mgr-condition-tag">下单备注</text>
                      <text class="mgr-condition-text">{{ detailLog.orderNotes }}</text>
                    </view>
                    <view v-if="detailLog.dispatchRemark" class="mgr-condition-item">
                      <text class="mgr-condition-tag">指派备注</text>
                      <text class="mgr-condition-text">{{ detailLog.dispatchRemark }}</text>
                    </view>
                  </view>
                </view>
                <view v-if="detailLog.nurseName" class="mgr-nurse-card">
                  <view class="mgr-nurse-body">
                    <text class="mgr-nurse-name">{{ detailLog.nurseName }}</text>
                    <view class="mgr-nurse-phone" @click.stop="makeCall(detailLog.nursePhone)">
                      <image class="mgr-nurse-phone-icon" src="/static/manager/icon-phone.png" mode="aspectFit" />
                      <text class="mgr-nurse-phone-text">{{ detailLog.nursePhone || '暂无电话' }}</text>
                    </view>
                  </view>
                </view>
              </view>

              <view class="detail-box">
                <view class="detail-box-head">
                  <text class="detail-box-title">护理日志</text>
                </view>
                <view class="mgr-log-box" :class="detailLog.isAbnormal ? 'mgr-log-abnormal' : ''">
                  <view class="mgr-log-head">
                    <text class="mgr-log-time">{{ formatLogTime(detailLog.serviceTime) }}</text>
                    <view style="display:flex;gap:8rpx;">
                      <text :class="['mgr-log-tag', detailLog.status === 'REJECTED' ? 'mgr-log-tag-red' : detailLog.status === 'APPROVED' ? 'mgr-log-tag-green' : '']">{{ logStatusName(detailLog.status) }}</text>
                      <text :class="['mgr-log-tag', detailLog.isAbnormal ? 'mgr-log-tag-red' : '']">{{ detailLog.careItems || '日常护理' }}</text>
                    </view>
                  </view>
                  <text class="mgr-log-content" style="-webkit-line-clamp:unset;">{{ detailLog.content || '暂无内容' }}</text>
                </view>
              </view>
            </scroll-view>
          </view>
        </template>
      </template>

      <!-- ========== TAB: 护工管理 ========== -->
      <template v-if="activeTab === 'nurses'">

        <!-- 护工详情 -->
        <template v-if="nurseView === 'NURSE_PROFILE' && selectedNurseDetail">
          <view class="tab-page">
            <view class="sticky-header">
              <view class="back-btn" @click="nurseView = 'LIST'"><text class="back-arrow">←</text></view>
              <text class="sticky-title">护工详情</text>
            </view>
            <!-- 个人信息 -->
            <view class="profile-card">
              <view class="profile-banner"></view>
              <view class="profile-body">
                <view class="profile-avatar-lg">
                  <text class="profile-avatar-char">{{ selectedNurseDetail.name ? selectedNurseDetail.name[0] : '护' }}</text>
                </view>
                <text class="profile-name">{{ selectedNurseDetail.name }}</text>
                <text class="profile-id">{{ selectedNurseDetail.id }} | {{ selectedNurseDetail.phone }}</text>
                <view class="profile-stats-row">
                  <view class="profile-stat-item">
                    <text class="profile-stat-num">{{ selectedNurseDetail.rating || 4.8 }}</text>
                    <text class="profile-stat-label">评分</text>
                  </view>
                  <view class="profile-stat-item">
                    <text class="profile-stat-num">{{ selectedNurseDetail.ordersCompleted || selectedNurseDetail.completedOrders || 0 }}</text>
                    <text class="profile-stat-label">服务单</text>
                  </view>
                  <view class="profile-stat-item">
                    <text :class="['profile-stat-num', selectedNurseDetail.status === 'IDLE' ? 'green' : 'red']">{{ selectedNurseDetail.status === 'IDLE' ? '空闲' : '服务中' }}</text>
                    <text class="profile-stat-label">状态</text>
                  </view>
                </view>
              </view>
            </view>
            <view class="section-box" v-if="parseSkills(selectedNurseDetail.skills).length > 0">
              <text class="section-label">技能标签</text>
              <view class="skills-wrap">
                <text class="skill-chip" v-for="(skill, i) in parseSkills(selectedNurseDetail.skills)" :key="i">{{ skill }}</text>
              </view>
            </view>

            <!-- 拨打电话 -->
            <view class="section-box" v-if="selectedNurseDetail.phone">
              <view class="profile-call-btn" @click="callNurse(selectedNurseDetail)">拨打电话</view>
            </view>

            <!-- 历史订单服务审查 -->
            <view class="section-box">
              <text class="section-label">历史订单服务审查</text>
              <view v-if="nurseHistoryOrders.length === 0" class="empty-center" style="padding: 40rpx 0;">
                <text class="empty-label">暂无历史订单</text>
              </view>
              <view v-else class="history-order-list">
                <view class="history-order-item" v-for="order in nurseHistoryOrders" :key="order.id">
                  <view class="history-order-left">
                    <text class="history-service-name">{{ order.serviceName || '护理服务' }}</text>
                    <view class="history-order-meta">
                      <image class="dpi-icon-img" src="/static/manager/order-patient.png" mode="aspectFit" />
                      <text class="history-meta-text">{{ order.patientName || '未知患者' }}{{ order.patientGender ? ' · ' + order.patientGender : '' }}</text>
                    </view>
                    <view class="history-order-meta">
                      <image class="dpi-icon-img" src="/static/manager/order-date.png" mode="aspectFit" />
                      <text class="history-meta-text">{{ formatOrderDate(order.startDate) }}{{ order.endDate ? ' ~ ' + formatOrderDate(order.endDate) : '' }}</text>
                    </view>
                  </view>
                  <text :class="['order-badge', getOrderStatusClass(order.status)]">{{ statusNameMap[order.status] || order.status }}</text>
                </view>
              </view>
            </view>
          </view>
        </template>

        <!-- 护工列表 -->
        <template v-else>
          <view class="tab-page">
            <view class="nurse-list-header">
              <text class="nurse-list-title">护工管理</text>
            </view>
            <view class="nurse-filter-box">
              <view class="search-input-wrap">
                <image class="search-icon-img" src="/static/images/icon-search.png" mode="aspectFit" />
                <input class="search-input" v-model="nurseListQuery" placeholder="搜索护工姓名/标签" placeholder-class="dispatch-search-placeholder" @input="handleNurseListSearch" />
              </view>
              <view class="filter-tabs">
                <text :class="['filter-tab', nurseStatusFilter === '' && 'active']" @click="setNurseStatusFilter('')">全部</text>
                <text :class="['filter-tab', nurseStatusFilter === 'IDLE' && 'active']" @click="setNurseStatusFilter('IDLE')">空闲</text>
                <text :class="['filter-tab', nurseStatusFilter === 'BUSY' && 'active']" @click="setNurseStatusFilter('BUSY')">服务中</text>
              </view>
            </view>
            <view class="nurse-manage-list">
              <view class="nurse-manage-card" v-for="nurse in filteredManagerNurses" :key="nurse.id" @click="openNurseProfile(nurse)">
                <view class="nurse-avatar-wrap">
                  <view class="nurse-avatar-circle">
                    <text class="nurse-avatar-char">{{ nurse.name ? nurse.name[0] : '护' }}</text>
                  </view>
                  <view :class="['nurse-status-dot', nurse.status === 'IDLE' ? 'dot-green' : 'dot-orange']"></view>
                </view>
                <view class="nurse-manage-info">
                  <view class="nurse-manage-name-row">
                    <text class="nurse-manage-name">{{ nurse.name }}</text>
                    <text class="nurse-hospital-tag" v-if="nurse.hospitalName">{{ nurse.hospitalName }}</text>
                  </view>
                  <view class="nurse-manage-meta">
                    <text class="nurse-level-tag">{{ nurse.level || nurse.type || '护工' }}</text>
                    <view class="nurse-rating-tag">
                      <image class="star-icon" src="/static/manager/order-star.png" mode="aspectFit" />
                      <text class="rating-val">{{ nurse.rating || 4.8 }}</text>
                    </view>
                    <text class="nurse-meta-sep">|</text>
                    <text class="nurse-meta-text">已完成 {{ nurse.ordersCompleted || nurse.completedOrders || 0 }} 单</text>
                  </view>
                  <view class="nurse-skills-row">
                    <text class="skill-chip" v-for="(skill, i) in parseSkills(nurse.skills).slice(0, 4)" :key="i">{{ skill }}</text>
                  </view>
                </view>
                <view class="nurse-manage-right">
                  <text :class="['status-badge', nurse.status === 'IDLE' ? 'badge-green' : 'badge-red']">{{ nurse.status === 'IDLE' ? '空闲' : '服务中' }}</text>
                  <view class="phone-btn" @click.stop="callNurse(nurse)">
                    <image class="phone-icon" src="/static/manager/icon-phone.png" mode="aspectFit" />
                  </view>
                </view>
                <image class="card-arrow" src="/static/manager/icon-arrow-right.png" mode="aspectFit" />
              </view>
            </view>
          </view>
        </template>
      </template>

      <!-- ========== TAB: 我的 ========== -->
      <template v-if="activeTab === 'mine'">
        <view class="tab-page">
          <view class="mine-header">
            <view class="mine-header-top">
              <text class="mine-header-title">我的</text>
              <view class="mine-header-actions">
                </view>
            </view>
            <view class="mine-user-row">
              <view class="mine-avatar">
                <text class="mine-avatar-text">{{ userInfo.name ? userInfo.name[0] : '经' }}</text>
              </view>
              <view class="mine-user-info">
                <text class="mine-user-name">{{ userInfo.name || '项目经理' }}</text>
                <text class="mine-user-role">高级区域主管</text>
              </view>
            </view>
          </view>

          <view class="mine-stats-card">
            <view class="mine-stat-item">
              <text class="mine-stat-num">{{ allNurses.length }}</text>
              <text class="mine-stat-label">护工</text>
            </view>
            <view class="mine-stat-item">
              <text class="mine-stat-num">{{ monthlyOrderCount }}</text>
              <text class="mine-stat-label">本月订单</text>
            </view>
            <view class="mine-stat-item">
              <text class="mine-stat-num">98%</text>
              <text class="mine-stat-label">满意度</text>
            </view>
          </view>

          <view class="mine-tools-card">
            <text class="mine-tools-title">常用工具</text>
            <view class="mine-tools-grid">
              <view class="mine-tool-item" @click="setSubPage('team-performance')">
                <view class="mine-tool-icon blue-bg"><image class="mine-tool-img" src="/static/manager/shortcut-team.png" mode="aspectFit" /></view>
                <text class="mine-tool-text">团队业绩</text>
              </view>
              <view class="mine-tool-item" @click="setSubPage('schedule-manager')">
                <view class="mine-tool-icon green-bg"><image class="mine-tool-img" src="/static/manager/shortcut-schedule.png" mode="aspectFit" /></view>
                <text class="mine-tool-text">排班管理</text>
              </view>
              <view class="mine-tool-item" @click="setSubPage('complaint-handle')">
                <view class="mine-tool-icon red-bg"><image class="mine-tool-img" src="/static/manager/shortcut-complaint.png" mode="aspectFit" /></view>
                <text class="mine-tool-text">投诉处理</text>
              </view>
              <view class="mine-tool-item" @click="setSubPage('quality-inspection')">
                <view class="mine-tool-icon yellow-bg"><image class="mine-tool-img" src="/static/manager/shortcut-quality.png" mode="aspectFit" /></view>
                <text class="mine-tool-text">质检巡查</text>
              </view>
              <!-- <view class="mine-tool-item" @click="activeTab = 'home'">
                <view class="mine-tool-icon purple-bg">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                </view>
                <text class="mine-tool-text">消息通知</text>
              </view> -->
              <view class="mine-tool-item" @click="openTeamManage">
                <view class="mine-tool-icon purple-bg"><image class="mine-tool-img" src="/static/manager/shortcut-team.png" mode="aspectFit" /></view>
                <text class="mine-tool-text">班组管理</text>
              </view>
            </view>
          </view>

          <!-- 设置列表 -->
          <view class="mine-settings-card">
            <view class="mine-settings-item" @click="">
              <text class="mine-settings-label">账号与安全</text>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"></path></svg>
            </view>
            <view class="mine-settings-item" @click="">
              <text class="mine-settings-label">帮助与反馈</text>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"></path></svg>
            </view>
            <view class="mine-settings-item" @click="">
              <text class="mine-settings-label">关于我们</text>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"></path></svg>
            </view>
            <view class="mine-settings-item mine-settings-logout" @click="handleLogout">
              <text class="mine-logout-text">退出登录</text>
            </view>
          </view>
        </view>
      </template>

    </view>

    <!-- ========== 底部 Tab Bar ========== -->
    <view class="tab-bar" v-if="!subPage">
      <view v-for="item in navItems" :key="item.id" :class="['tab-bar-item', activeTab === item.id && 'tab-active']" @click="handleTabChange(item.id)">
        <image class="tab-bar-icon-img" :src="activeTab === item.id ? item.activeIcon : item.grayIcon" mode="aspectFit" />
        <text class="tab-bar-label">{{ item.label }}</text>
      </view>
    </view>

    <!-- ========== 子页面：班组管理 ========== -->
    <view v-if="subPage === 'team-manage'" class="sub-page">
      <view class="sticky-header">
        <view class="back-btn" @click="subPage = null"><text class="back-arrow">←</text></view>
        <text class="sticky-title">班组管理</text>
      </view>
      <view class="tab-page" style="padding-top:0;">
        <!-- 创建按钮 -->
        <view class="mgr-create-team-btn" @click="mgrShowCreateTeam = !mgrShowCreateTeam">
          <text class="mgr-create-team-text">{{ mgrShowCreateTeam ? '收起' : '+ 创建新班组' }}</text>
        </view>

        <!-- 创建表单 -->
        <view v-if="mgrShowCreateTeam" class="mgr-team-form-card">
          <view class="mgr-form-rows">
            <view class="mgr-form-item">
              <text class="mgr-form-label">班组名称 *</text>
              <input class="mgr-form-input" v-model="mgrNewTeam.teamName" placeholder="如：内科A组" />
            </view>
            <view class="mgr-form-item">
              <text class="mgr-form-label">所属医院</text>
              <picker :range="mgrHospitalNames" @change="mgrOnHospitalChange">
                <view class="mgr-form-input mgr-picker">{{ mgrNewTeam.hospitalName || '请选择医院' }}</view>
              </picker>
            </view>
            <view class="mgr-form-item">
              <text class="mgr-form-label">科室</text>
              <input class="mgr-form-input" v-model="mgrNewTeam.departmentName" placeholder="如：内科" />
            </view>
            <view class="mgr-form-item">
              <text class="mgr-form-label">排班模式</text>
              <view class="mgr-sp-row">
                <view :class="['mgr-sp-btn', mgrNewTeam.shiftPattern === 'TWO_SHIFT' ? 'mgr-sp-active' : '']" @click="mgrNewTeam.shiftPattern = 'TWO_SHIFT'"><text class="mgr-sp-text">两班制</text></view>
                <view :class="['mgr-sp-btn', mgrNewTeam.shiftPattern === 'THREE_SHIFT' ? 'mgr-sp-active' : '']" @click="mgrNewTeam.shiftPattern = 'THREE_SHIFT'"><text class="mgr-sp-text">三班制</text></view>
              </view>
            </view>
            <view class="mgr-form-item">
              <text class="mgr-form-label">最大患者数</text>
              <input class="mgr-form-input" v-model="mgrNewTeam.maxPatients" type="number" placeholder="20" />
            </view>
            <view class="mgr-form-item">
              <text class="mgr-form-label">换班时间配置</text>
              <view class="mgr-shift-time-config">
                <view class="mgr-shift-row">
                  <text class="mgr-shift-label">白班</text>
                  <input class="mgr-shift-input" v-model="mgrNewTeam.dayShiftStart" placeholder="07:00" />
                  <text class="mgr-shift-sep">至</text>
                  <input class="mgr-shift-input" v-model="mgrNewTeam.dayShiftEnd" placeholder="19:00" />
                </view>
                <view class="mgr-shift-row">
                  <text class="mgr-shift-label">夜班</text>
                  <input class="mgr-shift-input" v-model="mgrNewTeam.nightShiftStart" placeholder="19:00" />
                  <text class="mgr-shift-sep">至</text>
                  <input class="mgr-shift-input" v-model="mgrNewTeam.nightShiftEnd" placeholder="07:00" />
                </view>
              </view>
            </view>
            <view class="mgr-form-item">
              <text class="mgr-form-label">班组长 *</text>
              <picker :range="mgrNurseNames" @change="mgrOnLeaderChange">
                <view class="mgr-form-input mgr-picker">{{ mgrNewTeam.teamLeaderName || '请选择班组长' }}</view>
              </picker>
            </view>
            <view class="mgr-form-item">
              <text class="mgr-form-label">班组成员（{{ mgrNewTeamMembers.length }}/{{ mgrNewTeam.maxMembers }}人，至少{{ mgrNewTeam.minMembers }}人）</text>
              <view class="mgr-member-chips">
                <view v-for="m in mgrNewTeamMembers" :key="m.id" class="mgr-member-chip">
                  <text class="mgr-chip-name">{{ m.name }}</text>
                  <text class="mgr-chip-remove" @click="mgrRemoveMember(m.id)">✕</text>
                </view>
                <view class="mgr-member-chip mgr-add-chip" @click="mgrShowMemberPicker = true"><text class="mgr-chip-name">+ 添加</text></view>
              </view>
            </view>
          </view>
          <view class="mgr-form-btns">
            <view class="mgr-btn-cancel" @click="mgrShowCreateTeam = false"><text class="mgr-btn-text">取消</text></view>
            <view class="mgr-btn-submit" @click="mgrHandleCreateTeam"><text class="mgr-btn-text" style="color:#fff;">{{ mgrCreatingTeam ? '创建中...' : '确认创建' }}</text></view>
          </view>
        </view>

        <!-- 班组列表 -->
        <view v-if="mgrTeams.length === 0 && !mgrShowCreateTeam" class="empty-center" style="padding:60rpx 0;">
          <text class="empty-label">暂无班组，请先创建</text>
        </view>
        <view v-for="t in mgrTeams" :key="t.id" class="mgr-team-card" @click="goTeamDetail(t)">
          <view class="mgr-team-header">
            <text class="mgr-team-name">{{ t.teamName }}</text>
            <text class="mgr-team-badge">{{ t.currentPatientCount }}/{{ t.maxPatients }}</text>
          </view>
          <view class="mgr-team-meta">
            <text class="mgr-team-meta-item">组长：{{ t.teamLeaderName || '-' }}</text>
            <text class="mgr-team-meta-item">成员：{{ t.memberCount }}人</text>
            <text class="mgr-team-meta-item">{{ t.shiftPattern === 'THREE_SHIFT' ? '三班制' : '两班制' }}</text>
          </view>
          <view class="mgr-team-detail-row">
            <text class="mgr-team-location">{{ t.hospitalName || '-' }} · {{ t.departmentName || '-' }}</text>
            <text class="mgr-team-arrow">›</text>
          </view>
        </view>
      </view>

      <!-- 添加成员弹窗 -->
      <view v-if="mgrShowMemberPicker" class="mgr-popup-mask" @click="mgrShowMemberPicker = false">
        <view class="mgr-popup-sheet" @click.stop>
          <text class="mgr-popup-title">选择护工</text>
          <scroll-view scroll-y style="max-height:50vh;">
            <view v-for="n in mgrAllNurses" :key="n.id" class="mgr-pick-item" @click="mgrAddMember(n)">
              <text class="mgr-pick-name">{{ n.name }}</text>
              <text class="mgr-pick-meta">{{ n.phone }} · {{ n.hospitalName || '' }}</text>
            </view>
            <view v-if="mgrAllNurses.length === 0" class="empty-center" style="padding:40rpx 0;"><text class="empty-label">暂无护工</text></view>
          </scroll-view>
        </view>
      </view>
    </view>

    <!-- ========== 子页面：团队业绩 ========== -->
    <view v-if="subPage === 'team-performance'" class="sub-page">
      <view class="sticky-header">
        <view class="back-btn" @click="subPage = null"><text class="back-arrow">←</text></view>
        <text class="sticky-title">团队业绩</text>
      </view>
      <scroll-view scroll-y class="sub-page-scroll">
        <!-- 财务概览 -->
        <view class="perf-overview">
          <view class="perf-card perf-card-blue">
            <text class="perf-num">¥{{ formatNum(financeOverview.totalRevenue) }}</text>
            <text class="perf-label">总营收</text>
          </view>
          <view class="perf-card perf-card-green">
            <text class="perf-num">¥{{ formatNum(financeOverview.monthRevenue) }}</text>
            <text class="perf-label">本月营收</text>
          </view>
          <view class="perf-card perf-card-orange">
            <text class="perf-num">{{ dashboardMetrics.totalOrders || 0 }}</text>
            <text class="perf-label">总订单</text>
          </view>
          <view class="perf-card perf-card-purple">
            <text class="perf-num">{{ dashboardMetrics.completedOrders || 0 }}</text>
            <text class="perf-label">已完成</text>
          </view>
        </view>

        <!-- 护工排行 -->
        <view class="sub-section">
          <text class="sub-section-title">护工业绩排行</text>
          <view class="ranking-card">
            <view class="ranking-header-row">
              <text class="rank-h rank-col">排名</text>
              <text class="rank-h name-col">姓名</text>
              <text class="rank-h orders-col">完成单</text>
              <text class="rank-h rating-col">评分</text>
            </view>
            <view class="ranking-row" v-for="nurse in nurseRankings" :key="nurse.rank">
              <view class="rank-col">
                <text :class="['rank-badge', nurse.rank <= 3 ? 'rank-top' + nurse.rank : '']">{{ nurse.rank }}</text>
              </view>
              <text class="name-col rank-name">{{ nurse.name }}</text>
              <text class="orders-col rank-val">{{ nurse.orders }}单</text>
              <text class="rating-col rank-rating">⭐{{ (nurse.rating || 5.0).toFixed(1) }}</text>
            </view>
            <view v-if="nurseRankings.length === 0" class="empty-center">
              <text class="empty-label">暂无数据</text>
            </view>
          </view>
        </view>

        <!-- 订单状态分布 -->
        <view class="sub-section">
          <text class="sub-section-title">订单状态分布</text>
          <view class="status-dist-card">
            <view class="dist-bar-item" v-for="item in statusDistribution" :key="item.name">
              <text class="dist-label">{{ statusNameMap[item.name] || item.name }}</text>
              <view class="dist-track">
                <view class="dist-fill" :style="{ width: getBarWidth(item.value, statusDistribution) + '%', background: getStatusColor(item.name) }"></view>
              </view>
              <text class="dist-val">{{ item.value }}</text>
            </view>
          </view>
        </view>

        <!-- 近7天趋势 -->
        <view class="sub-section">
          <text class="sub-section-title">近7天订单趋势</text>
          <view class="trend-card">
            <view class="trend-bars">
              <view class="trend-col" v-for="(item, idx) in orderTrends.slice(-7)" :key="idx">
                <view class="trend-bar-wrap">
                  <view class="trend-bar" :style="{ height: getTrendHeight(item.orders, orderTrends) + 'rpx' }"></view>
                </view>
                <text class="trend-label">{{ item.date }}</text>
                <text class="trend-val">{{ item.orders }}</text>
              </view>
            </view>
          </view>
        </view>

        <view style="height: 40rpx;"></view>
      </scroll-view>
    </view>

    <!-- ========== 子页面：排班管理 ========== -->
    <view v-if="subPage === 'schedule-manager'" class="sub-page">
      <view class="sticky-header">
        <view class="back-btn" @click="subPage = null"><text class="back-arrow">←</text></view>
        <text class="sticky-title">排班管理</text>
        <view class="icon-btn" @click="loadScheduleData"><text class="icon-text-sm">🔄</text></view>
      </view>
      <scroll-view scroll-y class="sub-page-scroll">
        <!-- 请假申请列表 -->
        <view class="sub-section">
          <text class="sub-section-title">请假申请</text>
          <view v-if="leaveRequests.length === 0" class="empty-center" style="padding: 60rpx;">
            <text class="empty-label">暂无请假申请</text>
          </view>
          <view class="leave-list" v-else>
            <view class="leave-card" v-for="lr in leaveRequests" :key="lr.id">
              <view class="leave-header">
                <text class="leave-nurse">{{ lr.nurseName || '护工' }}</text>
                <text :class="['leave-status', lr.status === 'PENDING' ? 'status-pending' : lr.status === 'APPROVED' ? 'status-approved' : 'status-rejected']">
                  {{ lr.status === 'PENDING' ? '待审批' : lr.status === 'APPROVED' ? '已批准' : '已拒绝' }}
                </text>
              </view>
              <view class="leave-body">
                <view class="leave-row">
                  <text class="leave-label">类型</text>
                  <text class="leave-val">{{ lr.leaveType || '事假' }}</text>
                </view>
                <view class="leave-row">
                  <text class="leave-label">时间</text>
                  <text class="leave-val">{{ formatDate(lr.startDate) }} ~ {{ formatDate(lr.endDate) }}（{{ lr.days || 1 }}天）</text>
                </view>
                <view class="leave-row" v-if="lr.reason">
                  <text class="leave-label">原因</text>
                  <text class="leave-val">{{ lr.reason }}</text>
                </view>
              </view>
              <view class="leave-actions" v-if="lr.status === 'PENDING'">
                <view class="leave-btn reject-btn" @click="handleLeaveAction(lr, 'REJECTED')">
                  <text class="leave-btn-text">拒绝</text>
                </view>
                <view class="leave-btn approve-btn" @click="handleLeaveAction(lr, 'APPROVED')">
                  <text class="leave-btn-text">批准</text>
                </view>
              </view>
            </view>
          </view>
        </view>

        <!-- 护工培训记录 -->
        <view class="sub-section">
          <text class="sub-section-title">培训记录</text>
          <view class="training-list">
            <view class="training-card" v-for="t in trainings" :key="t.id">
              <view class="training-left">
                <text class="training-title">{{ t.title }}</text>
                <text class="training-nurse">{{ t.nurseName }} · {{ t.type }}</text>
              </view>
              <view class="training-right">
                <text class="training-score">{{ t.score }}分</text>
                <text :class="['training-pass', t.passed ? 'pass-yes' : 'pass-no']">{{ t.passed ? '通过' : '未通过' }}</text>
              </view>
            </view>
          </view>
        </view>

        <view style="height: 40rpx;"></view>
      </scroll-view>
    </view>

    <!-- ========== 子页面：投诉处理 ========== -->
    <view v-if="subPage === 'complaint-handle'" class="sub-page">
      <view class="sticky-header">
        <view class="back-btn" @click="subPage = null"><text class="back-arrow">←</text></view>
        <text class="sticky-title">投诉处理</text>
        <view class="icon-btn" @click="loadComplaintData"><text class="icon-text-sm">🔄</text></view>
      </view>
      <scroll-view scroll-y class="sub-page-scroll">
        <view class="sub-section">
          <view v-if="complaints.length === 0" class="empty-center" style="padding: 100rpx;">
            <text class="empty-icon-big">✅</text>
            <text class="empty-label">暂无投诉记录</text>
          </view>
          <view class="complaint-list" v-else>
            <view class="complaint-card" v-for="c in complaints" :key="c.id">
              <view class="complaint-header">
                <view class="complaint-type-tag">{{ c.complaintType || c.type || '服务投诉' }}</view>
                <text :class="['complaint-status', c.status === 'PENDING' ? 'c-pending' : 'c-resolved']">
                  {{ c.status === 'PENDING' ? '待处理' : '已处理' }}
                </text>
              </view>
              <view class="complaint-body">
                <view class="complaint-row">
                  <text class="c-label">投诉对象</text>
                  <text class="c-val">{{ c.targetName || c.target || '未知' }}</text>
                </view>
                <view class="complaint-row">
                  <text class="c-label">投诉人</text>
                  <text class="c-val">{{ c.complainantName || c.patient || '患者家属' }}</text>
                </view>
                <view class="complaint-row">
                  <text class="c-label">内容</text>
                  <text class="c-val">{{ c.description || c.desc || '无详情' }}</text>
                </view>
                <view class="complaint-row">
                  <text class="c-label">时间</text>
                  <text class="c-val">{{ formatDate(c.createdAt || c.date) }}</text>
                </view>
              </view>
              <view class="complaint-actions" v-if="c.status === 'PENDING'">
                <view class="complaint-btn" @click="handleComplaintResolve(c)">
                  <text class="complaint-btn-text">标记已处理</text>
                </view>
              </view>
            </view>
          </view>
        </view>
        <view style="height: 40rpx;"></view>
      </scroll-view>
    </view>

    <!-- ========== 子页面：质检巡查 ========== -->
    <view v-if="subPage === 'quality-inspection'" class="sub-page">
      <view class="sticky-header">
        <view class="back-btn" @click="subPage = null"><text class="back-arrow">←</text></view>
        <text class="sticky-title">质检巡查</text>
        <view class="icon-btn" @click="loadQualityData"><text class="icon-text-sm">🔄</text></view>
      </view>
      <scroll-view scroll-y class="sub-page-scroll">
        <!-- 质检概览 -->
        <view class="qc-overview">
          <view class="qc-stat-item">
            <text class="qc-stat-num">{{ qualityInspections.length }}</text>
            <text class="qc-stat-label">总巡查</text>
          </view>
          <view class="qc-stat-item">
            <text class="qc-stat-num green">{{ qualityInspections.filter(q => q.score >= 90).length }}</text>
            <text class="qc-stat-label">优秀</text>
          </view>
          <view class="qc-stat-item">
            <text class="qc-stat-num orange">{{ qualityInspections.filter(q => q.score >= 70 && q.score < 90).length }}</text>
            <text class="qc-stat-label">合格</text>
          </view>
          <view class="qc-stat-item">
            <text class="qc-stat-num red">{{ qualityInspections.filter(q => q.score < 70).length }}</text>
            <text class="qc-stat-label">待改进</text>
          </view>
        </view>

        <!-- 质检记录列表 -->
        <view class="sub-section">
          <text class="sub-section-title">巡查记录</text>
          <view v-if="qualityInspections.length === 0" class="empty-center" style="padding: 80rpx;">
            <text class="empty-label">暂无质检记录</text>
          </view>
          <view class="qc-list" v-else>
            <view class="qc-card" v-for="qi in qualityInspections" :key="qi.id">
              <view class="qc-header">
                <text class="qc-location">{{ qi.hospitalName || qi.location || '未知医院' }}</text>
                <view :class="['qc-score-badge', qi.score >= 90 ? 'score-excellent' : qi.score >= 70 ? 'score-good' : 'score-poor']">
                  <text class="qc-score">{{ qi.score || '--' }}分</text>
                </view>
              </view>
              <view class="qc-body">
                <view class="qc-row">
                  <text class="qc-label">巡查员</text>
                  <text class="qc-val">{{ qi.inspectorName || qi.inspector || '未知' }}</text>
                </view>
                <view class="qc-row" v-if="qi.nurseName">
                  <text class="qc-label">护工</text>
                  <text class="qc-val">{{ qi.nurseName }}</text>
                </view>
                <view class="qc-row" v-if="qi.content">
                  <text class="qc-label">内容</text>
                  <text class="qc-val">{{ qi.content }}</text>
                </view>
                <view class="qc-row">
                  <text class="qc-label">时间</text>
                  <text class="qc-val">{{ formatDate(qi.createdAt || qi.date) }}</text>
                </view>
              </view>
            </view>
          </view>
        </view>

        <!-- 服务日志审核 -->
        <view class="sub-section">
          <text class="sub-section-title">待审核服务日志</text>
          <view v-if="pendingLogs.length === 0" class="empty-center" style="padding: 60rpx;">
            <text class="empty-label">暂无待审核日志</text>
          </view>
          <view class="log-list" v-else>
            <view class="log-card" v-for="log in pendingLogs" :key="log.id">
              <view class="log-header">
                <text class="log-nurse">{{ log.nurseName || '护工' }}</text>
                <text class="log-time">{{ formatDate(log.createdAt) }}</text>
              </view>
              <text class="log-content">{{ log.content || log.careItems || '日常护理' }}</text>
              <view class="log-actions">
                <view class="log-btn log-reject" @click="auditLog(log, 'REJECTED')">
                  <text class="log-btn-text">驳回</text>
                </view>
                <view class="log-btn log-approve" @click="auditLog(log, 'APPROVED')">
                  <text class="log-btn-text">通过</text>
                </view>
              </view>
            </view>
          </view>
        </view>

        <view style="height: 40rpx;"></view>
      </scroll-view>
    </view>

  </view>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { get, post, patch } from '../../utils/request.js'
import { getStatusLabel, getStatusClass, getStatusBorderColor as _getStatusBorderColor, getStatusBarColor } from '../../utils/order-status.js'

const API_BASE = '/api/care'

// ========== 用户信息 ==========
const userInfo = ref({})

// ========== Tab 状态 ==========
const activeTab = ref('home')
const subPage = ref(null)

const navItems = [
  { id: 'home', label: '工作台', icon: '🏠', grayIcon: '/static/manager/home-gray.png', activeIcon: '/static/manager/home-active.png' },
  { id: 'dispatch', label: '派单', icon: '📋', grayIcon: '/static/manager/dispatch-gray.png', activeIcon: '/static/manager/dispatch-active.png' },
  { id: 'nurses', label: '护工管理', icon: '👥', grayIcon: '/static/manager/nurses-gray.png', activeIcon: '/static/manager/nurses-active.png' },
  { id: 'mine', label: '我的', icon: '💼', grayIcon: '/static/manager/mine-gray.png', activeIcon: '/static/manager/mine-active.png' },
]

const subPageTitle = computed(() => {
  const map = { 'team-performance': '团队业绩', 'schedule-manager': '排班管理', 'complaint-handle': '投诉处理', 'quality-inspection': '质检巡查' }
  return map[subPage.value] || ''
})

// ========== 数据 ==========
const pendingOrders = ref([])
const allNurses = ref([])
const filteredNurses = ref([])
const dbMessages = ref([])
const financeOverview = ref({})
const dashboardMetrics = ref({})
const nurseRankings = ref([])
const statusDistribution = ref([])
const orderTrends = ref([])
const leaveRequests = ref([])
const trainings = ref([])
const complaints = ref([])
const qualityInspections = ref([])
const pendingLogs = ref([])

const statusNameMap = new Proxy({}, { get: (_, key) => getStatusLabel(key) })

const MOCK_MESSAGES = [
  { id: 'M1', title: '系统通知', content: '春节期间排班调整通知', time: '10:30', read: false, type: 'SYSTEM' },
  { id: 'M2', title: '新的投诉', content: '您有一条新的客户投诉待处理', time: '09:15', read: false, type: 'ALERT' },
  { id: 'M3', title: '审核通过', content: '护工李阿姨的请假申请已通过', time: '昨天', read: true, type: 'INFO' },
]

const STANDARD_LOG_TASKS = [
  '测量体温/血压', '翻身拍背', '协助进食/喂药', '更换床单/衣物', '口腔清洁', '大小便护理', '康复训练协助', '情绪安抚'
]

const displayMessages = computed(() => {
  return dbMessages.value.length > 0 ? dbMessages.value.slice(0, 5) : MOCK_MESSAGES
})

const idleNurseCount = computed(() => allNurses.value.filter(n => n.status === 'IDLE').length)
const inServiceCount = computed(() => dashboardMetrics.value.inServiceOrders ?? allNurses.value.filter(n => n.status === 'BUSY' || n.status === 'IN_SERVICE').length)
const satisfactionRate = computed(() => dashboardMetrics.value.satisfactionRate || 98)

const pendingAssignCount = computed(() => dashboardMetrics.value.pendingOrders ?? 0)

const monthlyOrderCount = computed(() => dashboardMetrics.value.monthlyOrders ?? 0)

// 最近4条订单（后端分页，不限状态）

const formatOrderDate = (dateStr) => {
  if (!dateStr) return '--'
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return '--'
  const pad = (n) => n.toString().padStart(2, '0')
  return `${d.getFullYear()}年${d.getMonth()+1}月${d.getDate()}日 ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const getOrderStatusClass = getStatusClass
const getStatusBorderColor = _getStatusBorderColor

// 扫码 / 生成二维码
const handleScanQr = () => {
  uni.scanCode({
    success: (res) => {
      uni.showModal({ title: '扫码结果', content: res.result, showCancel: false })
    },
    fail: () => {}
  })
}
const handleGenQr = () => {
  uni.showToast({ title: '生成二维码功能开发中', icon: 'none' })
}

// ========== 派单状态 ==========
const dispatchView = ref('ORDER_LIST')
const selectedOrder = ref(null)
const selectedNurse = ref(null)
const isTeamDispatch = ref(false)
const availableTeams = ref([])
const selectedTeam = ref(null)
const detailOrder = ref(null)
const detailLog = ref(null)
const detailOrderLogs = ref([])
const detailOrderLogsLoading = ref(false)
const mgrLogExpanded = ref(false)
const mgrOrderReviews = ref([])
const mgrRatingLabels = ['非常差', '较差', '一般', '满意', '非常满意']
const getMgrReviewRatingLabel = (r) => {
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
const detailPreviousView = ref('ORDER_LIST')
const nurseSearchQuery = ref('')

// 派单搜索 & 筛选
const dispatchSearchKey = ref('')
const dispatchStatusFilter = ref('ALL')
const MANAGER_ORDER_STATUSES = 'PENDING_ASSIGN,WAITING_NURSE_ACCEPT,IN_SERVICE,COMPLETED,CANCELLED_USER_UNREFUNDED,CANCELLED_USER_REFUNDED,CANCELLED_NURSE'
const dispatchTabScrolledEnd = ref(false)
let maxDispatchTabScroll = 0
const onDispatchTabScroll = (e) => {
  const scrollLeft = e.detail.scrollLeft || 0
  if (scrollLeft > maxDispatchTabScroll) maxDispatchTabScroll = scrollLeft
  dispatchTabScrolledEnd.value = maxDispatchTabScroll > 0 && (maxDispatchTabScroll - scrollLeft < 10)
}

const dispatchTabs = [
  { key: 'ALL', label: '全部' },
  { key: 'PENDING_ASSIGN', label: '待指派' },
  { key: 'WAITING_NURSE_ACCEPT', label: '待接单' },
  { key: 'IN_SERVICE', label: '服务中' },
  { key: 'COMPLETED', label: '已完成' },
  { key: 'CANCELLED_USER_UNREFUNDED,CANCELLED_USER_REFUNDED,CANCELLED_NURSE', label: '订单取消' }
]

// 派单列表分页状态
const dispatchOrders = ref([])
const dispatchPage = ref(1)
const dispatchLoading = ref(false)
const dispatchNoMore = ref(false)
const DISPATCH_PAGE_SIZE = 15
let searchTimer = null

const filteredDispatchOrders = computed(() => dispatchOrders.value)

const loadDispatchOrders = async (reset = true) => {
  if (dispatchLoading.value) return
  if (!reset && dispatchNoMore.value) return
  dispatchLoading.value = true
  if (reset) {
    dispatchPage.value = 1
    dispatchNoMore.value = false
  }
  try {
    const params = {
      page: dispatchPage.value,
      pageSize: DISPATCH_PAGE_SIZE,
    }
    if (dispatchStatusFilter.value !== 'ALL') params.statuses = dispatchStatusFilter.value
    else params.statuses = MANAGER_ORDER_STATUSES
    if (dispatchSearchKey.value.trim()) params.q = dispatchSearchKey.value.trim()

    const res = await get(`${API_BASE}/orders`, params, { showLoading: false, showError: false })
    const records = res?.records ?? (Array.isArray(res) ? res : [])
    if (reset) {
      dispatchOrders.value = records
    } else {
      dispatchOrders.value = [...dispatchOrders.value, ...records]
    }
    if (records.length < DISPATCH_PAGE_SIZE) dispatchNoMore.value = true
  } catch (e) {}
  dispatchLoading.value = false
}

const loadMoreDispatchOrders = () => {
  if (dispatchNoMore.value || dispatchLoading.value) return
  dispatchPage.value++
  loadDispatchOrders(false)
}

const onDispatchSearch = () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => loadDispatchOrders(true), 400)
}

// 筛选 Tab 切换时重置并重新请求
watch(dispatchStatusFilter, () => loadDispatchOrders(true))

// 切换到派单 Tab 时加载
watch(activeTab, (val) => {
  if (val === 'dispatch') loadDispatchOrders(true)
})
const submitting = ref(false)
const dispatchConfig = reactive({ commission: '', requirements: '', tasks: ['测量体温/血压', '翻身拍背', '协助进食/喂药'] })

// ========== 护工管理状态 ==========
const nurseView = ref('LIST')
const selectedNurseDetail = ref(null)
const nurseListQuery = ref('')
const nurseStatusFilter = ref('')
const managerNurseSearchResult = ref(null)

const filteredManagerNurses = computed(() => {
  return managerNurseSearchResult.value !== null ? managerNurseSearchResult.value : allNurses.value
})

// ========== 生命周期 ==========
onMounted(() => {
  const stored = uni.getStorageSync('userInfo')
  if (stored) {
    try { userInfo.value = JSON.parse(stored) } catch (e) {}
  }
  loadAllData()
})

const loadAllData = async () => {
  await Promise.all([
    loadPendingOrders(),
    fetchManagerNurses(),
    loadMessages(),
    loadFinanceOverview(),
    loadDashboardMetrics()
  ])
}

const refreshData = () => {
  uni.showToast({ title: '刷新中...', icon: 'loading', duration: 800 })
  loadAllData()
}

// ========== API 调用 ==========
const loadPendingOrders = async (query) => {
  try {
    const params = { statuses: 'PENDING_ASSIGN', page: 1, pageSize: 4 }
    if (query) params.q = query
    const res = await get(`${API_BASE}/orders`, params, { showLoading: false, showError: false })
    const records = res?.records || (Array.isArray(res) ? res : [])
    pendingOrders.value = records
  } catch (e) {
    pendingOrders.value = []
  }
}

const refreshPendingOrders = () => loadPendingOrders()

const fetchManagerNurses = async (q, status) => {
  try {
    const params = {}
    if (q) params.q = q
    if (status) params.status = status
    // 护工管理用 /staff/nurses 支持搜索和状态筛选，无参数时用 /nurses 获取全部
    const url = (q || status) ? `${API_BASE}/staff/nurses` : `${API_BASE}/nurses`
    const res = await get(url, params, { showLoading: false, showError: false })
    if (Array.isArray(res)) {
      const mapped = res.map(n => ({
        id: n.id, name: n.name, rating: n.rating || 4.8,
        ordersCompleted: n.completedOrders || 0, completedOrders: n.completedOrders || 0,
        status: n.status || 'IDLE', skills: n.skills || [],
        distance: n.hospitalName || '', phone: n.phone || '',
        level: n.type || '护工', hospitalName: n.hospitalName || '',
        avatar: n.avatar || ''
      }))
      if (q || status) {
        managerNurseSearchResult.value = mapped
      } else {
        managerNurseSearchResult.value = null
        allNurses.value = mapped
      }
    }
  } catch (e) { console.log('fetchManagerNurses fallback:', e) }
}

const loadMessages = async () => {
  try {
    const res = await get(`${API_BASE}/messages`, null, { showLoading: false, showError: false })
    if (Array.isArray(res) && res.length > 0) dbMessages.value = res
  } catch (e) {}
}

const loadFinanceOverview = async () => {
  try {
    const res = await get(`${API_BASE}/finance/overview`, null, { showLoading: false, showError: false })
    if (res) financeOverview.value = res
  } catch (e) {}
}

const loadDashboardMetrics = async () => {
  try {
    const res = await get(`${API_BASE}/dashboard/metrics`, null, { showLoading: false, showError: false })
    if (res) dashboardMetrics.value = res
  } catch (e) {}
}

// ========== 子页面数据加载 ==========
const loadTeamPerformanceData = async () => {
  try {
    const [rankRes, statusRes, trendRes] = await Promise.all([
      get(`${API_BASE}/stats/nurse-ranking`, null, { showLoading: false, showError: false }).catch(() => []),
      get(`${API_BASE}/stats/order-status-distribution`, null, { showLoading: false, showError: false }).catch(() => []),
      get(`${API_BASE}/stats/order-trends`, { days: 7 }, { showLoading: false, showError: false }).catch(() => [])
    ])
    if (Array.isArray(rankRes)) nurseRankings.value = rankRes
    if (Array.isArray(statusRes)) statusDistribution.value = statusRes
    if (Array.isArray(trendRes)) orderTrends.value = trendRes
  } catch (e) {}
}

const loadScheduleData = async () => {
  try {
    const [leaveRes, trainRes] = await Promise.all([
      get(`${API_BASE}/leave-requests`, null, { showLoading: false, showError: false }).catch(() => []),
      get(`${API_BASE}/staff/trainings`, null, { showLoading: false, showError: false }).catch(() => [])
    ])
    if (Array.isArray(leaveRes)) leaveRequests.value = leaveRes
    if (Array.isArray(trainRes)) trainings.value = trainRes
  } catch (e) {}
}

const loadComplaintData = async () => {
  try {
    const res = await get(`${API_BASE}/quality-inspections`, null, { showLoading: false, showError: false })
    // 后端暂无独立投诉接口，用质检数据中的投诉类型过滤
    if (Array.isArray(res)) {
      complaints.value = res.filter(q => q.type === 'COMPLAINT' || q.complaintType)
    }
  } catch (e) {}
}

const loadQualityData = async () => {
  try {
    const [qiRes, logRes] = await Promise.all([
      get(`${API_BASE}/quality-inspections`, null, { showLoading: false, showError: false }).catch(() => []),
      get(`${API_BASE}/logs`, { status: 'PENDING_AUDIT' }, { showLoading: false, showError: false }).catch(() => [])
    ])
    if (Array.isArray(qiRes)) qualityInspections.value = qiRes
    if (Array.isArray(logRes)) pendingLogs.value = logRes
  } catch (e) {}
}

// ========== 子页面操作 ==========
const handleLeaveAction = async (lr, status) => {
  try {
    await post(`${API_BASE}/leave-requests`, { ...lr, status })
    uni.showToast({ title: status === 'APPROVED' ? '已批准' : '已拒绝', icon: 'success' })
    loadScheduleData()
  } catch (e) {
    uni.showToast({ title: '操作失败', icon: 'none' })
  }
}

const handleComplaintResolve = (c) => {
  uni.showModal({
    title: '确认处理', content: '确认将此投诉标记为已处理？',
    success: (res) => {
      if (res.confirm) {
        complaints.value = complaints.value.map(item =>
          item.id === c.id ? { ...item, status: 'RESOLVED' } : item
        )
        uni.showToast({ title: '已标记处理', icon: 'success' })
      }
    }
  })
}

const auditLog = async (log, auditStatus) => {
  try {
    await patch(`${API_BASE}/logs/${log.id}/audit`, { auditStatus })
    uni.showToast({ title: auditStatus === 'APPROVED' ? '已通过' : '已驳回', icon: 'success' })
    pendingLogs.value = pendingLogs.value.filter(l => l.id !== log.id)
  } catch (e) {
    uni.showToast({ title: '操作失败', icon: 'none' })
  }
}

// ========== 图表工具函数 ==========
const getBarWidth = (value, list) => {
  const max = Math.max(...list.map(s => s.value), 1)
  return Math.round((value / max) * 100)
}

const getStatusColor = (status) => {
  return getStatusBarColor(status)
}

const getTrendHeight = (orders, list) => {
  const max = Math.max(...list.map(t => t.orders), 1)
  return Math.round((orders / max) * 200)
}

const formatDate = (dateStr) => {
  if (!dateStr) return '--'
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return dateStr
  return `${d.getMonth() + 1}/${d.getDate()}`
}

// ========== Tab切换 ==========
const handleTabChange = (id) => {
  activeTab.value = id
  subPage.value = null
  nurseView.value = 'LIST'
  if (id === 'dispatch') {
    dispatchView.value = 'ORDER_LIST'
    loadPendingOrders()
  }
}

const goIdleNurses = () => {
  activeTab.value = 'nurses'
  subPage.value = null
  nurseView.value = 'LIST'
  setNurseStatusFilter('IDLE')
}

const goTeamDetail = (team) => {
  uni.navigateTo({ url: `/pages/nurse/team-dashboard?teamId=${team.id}` })
}

const setSubPage = (page) => {
  subPage.value = page
  if (page === 'team-performance') {
    loadTeamPerformanceData()
    loadDashboardMetrics()
  } else if (page === 'schedule-manager') {
    loadScheduleData()
  } else if (page === 'complaint-handle') {
    loadComplaintData()
  } else if (page === 'quality-inspection') {
    loadQualityData()
  }
}

// ========== 班组管理 ==========
const mgrTeamView = ref('') // '' | 'TEAM_MANAGE'
const mgrTeams = ref([])
const mgrShowCreateTeam = ref(false)
const mgrCreatingTeam = ref(false)
const mgrNewTeam = reactive({
  teamName: '', hospitalId: '', hospitalName: '', departmentName: '',
  shiftPattern: 'TWO_SHIFT', maxPatients: 20, teamLeaderId: '', teamLeaderName: '',
  // 换班时间配置
  dayShiftStart: '07:00', dayShiftEnd: '19:00',
  nightShiftStart: '19:00', nightShiftEnd: '07:00',
  // 成员人数限制
  minMembers: 3, maxMembers: 6
})
const mgrNewTeamMembers = ref([])
const mgrHospitals = ref([])
const mgrAllNurses = ref([])
const mgrShowMemberPicker = ref(false)
const mgrHospitalNames = computed(() => mgrHospitals.value.map(h => h.name))
const mgrNurseNames = computed(() => mgrAllNurses.value.map(n => n.name))

const openTeamManage = async () => {
  mgrTeamView.value = 'TEAM_MANAGE'
  activeTab.value = 'mine'
  subPage.value = 'team-manage'
  try {
    const [teams, hospitals, nurses] = await Promise.all([
      get(`${API_BASE}/dispatch/available-teams`, null, { showLoading: false, showError: false }),
      get(`${API_BASE}/hospitals`, null, { showLoading: false, showError: false }),
      get(`${API_BASE}/nurses`, null, { showLoading: false, showError: false })
    ])
    mgrTeams.value = Array.isArray(teams) ? teams : []
    mgrHospitals.value = Array.isArray(hospitals) ? hospitals : []
    mgrAllNurses.value = Array.isArray(nurses) ? nurses : []
  } catch (e) {}
}

const mgrOnHospitalChange = (e) => {
  const h = mgrHospitals.value[e.detail.value]
  if (h) { mgrNewTeam.hospitalId = h.id; mgrNewTeam.hospitalName = h.name }
}
const mgrOnLeaderChange = (e) => {
  const n = mgrAllNurses.value[e.detail.value]
  if (n) {
    mgrNewTeam.teamLeaderId = n.id; mgrNewTeam.teamLeaderName = n.name
    if (!mgrNewTeamMembers.value.find(m => m.id === n.id)) mgrNewTeamMembers.value.push({ id: n.id, name: n.name })
  }
}
const mgrAddMember = (n) => {
  if (!mgrNewTeamMembers.value.find(m => m.id === n.id)) mgrNewTeamMembers.value.push({ id: n.id, name: n.name })
  mgrShowMemberPicker.value = false
}
const mgrRemoveMember = (id) => { mgrNewTeamMembers.value = mgrNewTeamMembers.value.filter(m => m.id !== id) }

const mgrHandleCreateTeam = async () => {
  if (!mgrNewTeam.teamName.trim()) { uni.showToast({ title: '请填写班组名称', icon: 'none' }); return }
  
  // 成员人数验证（3-6人）
  const memberCount = mgrNewTeamMembers.value.length
  const minMembers = mgrNewTeam.minMembers || 3
  const maxMembers = mgrNewTeam.maxMembers || 6
  
  if (memberCount < minMembers) {
    uni.showToast({ title: `班组至少需要${minMembers}名成员（当前${memberCount}人）`, icon: 'none' })
    return
  }
  if (memberCount > maxMembers) {
    uni.showToast({ title: `班组最多${maxMembers}名成员（当前${memberCount}人）`, icon: 'none' })
    return
  }
  if (!mgrNewTeam.teamLeaderId) {
    uni.showToast({ title: '请选择班组长', icon: 'none' })
    return
  }
  
  mgrCreatingTeam.value = true
  try {
    await post(`${API_BASE}/teams`, {
      teamName: mgrNewTeam.teamName, hospitalId: mgrNewTeam.hospitalId, hospitalName: mgrNewTeam.hospitalName,
      departmentName: mgrNewTeam.departmentName, shiftPattern: mgrNewTeam.shiftPattern,
      maxPatients: Number(mgrNewTeam.maxPatients) || 20, teamLeaderId: mgrNewTeam.teamLeaderId,
      teamLeaderName: mgrNewTeam.teamLeaderName, memberIds: mgrNewTeamMembers.value.map(m => m.id),
      serviceType: 'UNACCOMPANIED',
      // 换班时间配置
      dayShiftStart: mgrNewTeam.dayShiftStart,
      dayShiftEnd: mgrNewTeam.dayShiftEnd,
      nightShiftStart: mgrNewTeam.nightShiftStart,
      nightShiftEnd: mgrNewTeam.nightShiftEnd,
      minMembers: mgrNewTeam.minMembers,
      maxMembers: mgrNewTeam.maxMembers
    })
    uni.showToast({ title: '班组创建成功', icon: 'success' })
    mgrShowCreateTeam.value = false
    // 重置表单
    mgrNewTeam.teamName = ''; mgrNewTeam.hospitalId = ''; mgrNewTeam.hospitalName = ''
    mgrNewTeam.departmentName = ''; mgrNewTeam.teamLeaderId = ''; mgrNewTeam.teamLeaderName = ''
    mgrNewTeam.dayShiftStart = '07:00'; mgrNewTeam.dayShiftEnd = '19:00'
    mgrNewTeam.nightShiftStart = '19:00'; mgrNewTeam.nightShiftEnd = '07:00'
    mgrNewTeamMembers.value = []
    const res = await get(`${API_BASE}/dispatch/available-teams`, null, { showLoading: false })
    mgrTeams.value = Array.isArray(res) ? res : []
  } catch (e) { uni.showToast({ title: e?.message || '创建失败', icon: 'none' }) }
  finally { mgrCreatingTeam.value = false }
}

// ========== 派单操作 ==========
const openDispatchModal = async (order) => {
  selectedOrder.value = order
  activeTab.value = 'dispatch'
  selectedNurse.value = null
  selectedTeam.value = null
  nurseSearchQuery.value = ''
  const price = order.totalPrice || order.price || 0
  dispatchConfig.commission = price > 0 ? String(Math.round(price * 0.8)) : ''
  dispatchConfig.requirements = ''
  dispatchConfig.tasks = ['测量体温/血压', '翻身拍背', '协助进食/喂药']

  if (order.careMode === 'TEAM') {
    isTeamDispatch.value = true
    dispatchView.value = 'SELECT_TEAM'
    await loadAvailableTeams(order)
  } else {
    isTeamDispatch.value = false
    dispatchView.value = 'SELECT_NURSE'
    await loadAvailableNurses()
  }
}

const loadAvailableTeams = async (order) => {
  try {
    const params = {}
    if (order?.hospitalId) params.hospitalId = order.hospitalId
    const res = await get(`${API_BASE}/dispatch/available-teams`, params, { showLoading: false, showError: false })
    availableTeams.value = Array.isArray(res) ? res : []
  } catch (e) {
    availableTeams.value = []
  }
}

const handleSelectTeam = (team) => {
  selectedTeam.value = team
}

const handleTeamDispatchDirect = async () => {
  if (!selectedTeam.value || !selectedOrder.value || submitting.value) return
  submitting.value = true
  try {
    const orderId = selectedOrder.value._backendId || selectedOrder.value.id
    await post(`${API_BASE}/dispatch/assign-team`, {
      orderId: orderId,
      teamId: selectedTeam.value.id
    })
    uni.showToast({ title: '班组派单成功', icon: 'success' })
    selectedTeam.value = null
    await loadPendingOrders()
    dispatchView.value = 'ORDER_LIST'
  } catch (e) {
    uni.showToast({ title: e?.data?.error || e?.message || '派单失败', icon: 'none' })
  } finally {
    submitting.value = false
  }
}

const loadAvailableNurses = async (query) => {
  try {
    const params = {}
    if (query && query.trim()) params.q = query.trim()
    if (selectedOrder.value?.id) params.orderId = selectedOrder.value.id

    const res = await get(`${API_BASE}/dispatch/available-nurses`, params, { showLoading: false, showError: false })
    if (Array.isArray(res)) {
      filteredNurses.value = res.map(n => ({
        id: n.id,
        name: n.name,
        rating: n.rating || 4.8,
        ordersCompleted: n.completedOrders || 0,
        status: n.status || 'IDLE',
        skills: n.skills || [],
        distance: n.hospitalName || '',
        phone: n.phone || '',
        level: n.type || '护工',
        hospitalName: n.hospitalName || '',
        currentPatients: n.currentPatients || 0,
        nextLimit: n.nextLimit || 1,
        remainingSlots: n.remainingSlots || 0,
        canTakeMore: !!n.canTakeMore,
        activeOrderCount: n.currentPatients || 0,
        receivableOrderCount: n.remainingSlots || 0
      }))
    }
  } catch (e) {
    filteredNurses.value = []
  }
}

let nurseSearchTimer = null
const handleNurseSearch = () => {
  if (nurseSearchTimer) clearTimeout(nurseSearchTimer)
  nurseSearchTimer = setTimeout(() => loadAvailableNurses(nurseSearchQuery.value), 300)
}

const makeCall = (phone) => {
  if (!phone) return
  uni.makePhoneCall({ phoneNumber: phone })
}

const handleSelectNurse = (nurse) => {
  selectedNurse.value = nurse
  dispatchView.value = 'CONFIG'
}

const toggleTask = (task) => {
  const idx = dispatchConfig.tasks.indexOf(task)
  if (idx >= 0) { dispatchConfig.tasks.splice(idx, 1) }
  else { dispatchConfig.tasks.push(task) }
}

const handleConfirmDispatch = async () => {
  if (isTeamDispatch.value) {
    if (!selectedTeam.value || !selectedOrder.value || submitting.value) return
  } else {
    if (!selectedNurse.value || !selectedOrder.value || submitting.value) return
  }
  if (!isTeamDispatch.value && !dispatchConfig.commission) {
    uni.showToast({ title: '请填写佣金', icon: 'none' })
    return
  }
  if (!isTeamDispatch.value && !dispatchConfig.tasks.length) {
    uni.showToast({ title: '请至少选择1个护理日志任务', icon: 'none' })
    return
  }
  submitting.value = true
  try {
    const orderId = selectedOrder.value._backendId || selectedOrder.value.id

    if (isTeamDispatch.value) {
      const res = await post(`${API_BASE}/dispatch/assign-team`, {
        orderId,
        teamId: selectedTeam.value.id
      })
      uni.showToast({ title: '班组派单成功', icon: 'success' })
      await loadPendingOrders()
    } else {
      const nurseId = selectedNurse.value.id
      const res = await post(`${API_BASE}/dispatch/assign`, {
        orderId,
        nurseId,
        commission: dispatchConfig.commission ? Number(dispatchConfig.commission) : undefined,
        requirements: dispatchConfig.requirements || undefined,
        tasks: dispatchConfig.tasks.length ? dispatchConfig.tasks.join(',') : undefined
      })
      if (res && res.id) {
        uni.showToast({ title: '派单成功', icon: 'success' })
        await loadPendingOrders()
      } else {
        uni.showToast({ title: '派单成功', icon: 'success' })
      }
    }
  } catch (e) {
    uni.showToast({ title: e?.message || '派单失败，请重试', icon: 'none' })
  } finally {
    submitting.value = false
    dispatchView.value = 'ORDER_LIST'
    selectedOrder.value = null
    selectedNurse.value = null
    await Promise.all([loadDispatchOrders(true), loadPendingOrders(), loadDashboardMetrics()])
  }
}

// ========== 护工管理操作 ==========
let nurseListTimer = null
const handleNurseListSearch = () => {
  if (nurseListTimer) clearTimeout(nurseListTimer)
  if (!nurseListQuery.value && !nurseStatusFilter.value) { managerNurseSearchResult.value = null; return }
  nurseListTimer = setTimeout(() => fetchManagerNurses(nurseListQuery.value, nurseStatusFilter.value), 300)
}

const setNurseStatusFilter = (val) => {
  nurseStatusFilter.value = val
  fetchManagerNurses(nurseListQuery.value, val)
}

const nurseHistoryOrders = ref([])

const openNurseProfile = (nurse) => {
  selectedNurseDetail.value = nurse
  nurseView.value = 'NURSE_PROFILE'
  nurseHistoryOrders.value = []
  loadNurseHistoryOrders(nurse.id)
}

const loadNurseHistoryOrders = async (nurseId) => {
  try {
    const res = await get(`${API_BASE}/orders/by-nurse`, { nurseId }, { showLoading: false, showError: false })
    if (Array.isArray(res)) nurseHistoryOrders.value = res
  } catch (e) {}
}

const callNurse = (nurse) => {
  if (nurse.phone) {
    uni.makePhoneCall({ phoneNumber: nurse.phone, fail: () => uni.showToast({ title: nurse.phone, icon: 'none' }) })
  }
}

// ========== 订单详情 / 日志详情 ==========
const formatLogTime = (dateStr) => {
  if (!dateStr) return '--'
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return '--'
  const pad = (n) => n.toString().padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const logStatusName = (s) => {
  const m = { PENDING_AUDIT: '待审核', APPROVED: '已通过', REJECTED: '已驳回', PENDING: '待审核' }
  return m[s] || s || '待审核'
}

const mapLogItem = (l) => {
  const order = l.order || {}
  return {
    ...l,
    nurseName: l.nurseName || order.nurseName || '',
    nursePhone: l.nursePhone || order.nursePhone || '',
    patientName: l.patientName || order.patientName || '',
    patientGender: l.patientGender || order.patientGender || '',
    patientAge: l.patientAge || order.patientAge || '',
    hospitalName: l.hospitalName || order.hospitalName || order.hospital || '',
    departmentName: l.departmentName || order.departmentName || order.department || '',
    bedNumber: l.bedNumber || order.bedNumber || '',
    serviceName: l.serviceName || order.serviceName || '',
    days: l.days || order.days || '',
    startDate: l.startDate || order.startDate || '',
    endDate: l.endDate || order.endDate || '',
    orderNo: l.orderNo || order.orderNo || '',
    patientCondition: l.patientCondition || order.patientCondition || '',
    orderNotes: l.orderNotes || order.notes || '',
    dispatchRemark: l.dispatchRemark || order.dispatchRequirements || order.managerNotes || '',
    serviceTime: l.serviceDate || l.createdAt || '',
    status: l.auditStatus || l.status || 'PENDING_AUDIT',
    isAbnormal: Boolean(l.isAbnormal),
    careItems: Array.isArray(l.careItems) ? l.careItems.join(',') : (l.careItems || ''),
    content: l.content || '',
  }
}

const editingOrder = ref({})
const isSavingOrder = ref(false)

const openModifyOrder = () => {
  editingOrder.value = { ...detailOrder.value }
  dispatchView.value = 'ORDER_MODIFY'
}

const handleModifyOrder = async () => {
  if (!detailOrder.value) return
  isSavingOrder.value = true
  try {
    const orderId = detailOrder.value._backendId || detailOrder.value.id
    uni.request({
      url: `${API_BASE}/dispatch/orders/${orderId}/modify`,
      method: 'PUT',
      data: editingOrder.value,
      header: {
        'Authorization': uni.getStorageSync('token') || '',
        'Content-Type': 'application/json'
      },
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          uni.showToast({ title: '订单修改成功', icon: 'success' })
          loadDispatchOrders(true)
          Object.assign(detailOrder.value, editingOrder.value)
          dispatchView.value = 'ORDER_DETAIL'
        } else {
           uni.showToast({ title: '演示环境容错，已本地模拟修改', icon: 'none' })
           Object.assign(detailOrder.value, editingOrder.value)
           dispatchView.value = 'ORDER_DETAIL'
        }
      },
      fail: () => {
         uni.showToast({ title: '无网络，已本地模拟修改', icon: 'none' })
         Object.assign(detailOrder.value, editingOrder.value)
         dispatchView.value = 'ORDER_DETAIL'
      },
      complete: () => {
        isSavingOrder.value = false
      }
    })
  } catch (e) {
    isSavingOrder.value = false
  }
}

const handleTerminateOrder = () => {
  if (!detailOrder.value) return
  uni.showModal({
    title: '强制结单/挂起',
    content: '确定要结束该订单吗？绑定的护工将被恢复为空闲状态。',
    confirmColor: '#dc2626',
    success: (res) => {
      if (res.confirm) {
        const orderId = detailOrder.value._backendId || detailOrder.value.id
        uni.request({
          url: `${API_BASE}/dispatch/orders/${orderId}/terminate`,
          method: 'POST',
          data: { reason: '项目经理手动终止订单' },
          header: {
            'Authorization': uni.getStorageSync('token') || '',
            'Content-Type': 'application/json'
          },
          success: (resp) => {
            if (resp.statusCode >= 200 && resp.statusCode < 300) {
              uni.showToast({ title: '订单已终止', icon: 'success' })
              loadDispatchOrders(true)
              dispatchView.value = 'ORDER_LIST'
            } else {
              uni.showToast({ title: '演示环境，已在本地模拟终止', icon: 'none' })
              dispatchView.value = 'ORDER_LIST'
            }
          },
          fail: () => {
            uni.showToast({ title: '无网络，已本地模拟结单', icon: 'none' })
            dispatchView.value = 'ORDER_LIST'
          }
        })
      }
    }
  })
}

const openOrderDetail = (order) => {
  detailOrder.value = order
  detailOrderLogs.value = []
  mgrOrderReviews.value = []
  mgrLogExpanded.value = false
  detailPreviousView.value = activeTab.value === 'dispatch' ? dispatchView.value : 'HOME'
  activeTab.value = 'dispatch'
  dispatchView.value = 'ORDER_DETAIL'
  loadDetailOrderLogs(order)
  loadMgrOrderReviews(order.id)
}

const loadDetailOrderLogs = async (order) => {
  detailOrderLogsLoading.value = true
  try {
    const params = { orderId: order.id, pageSize: 50 }
    const res = await get(`${API_BASE}/logs`, params, { showLoading: false, showError: false })
    const records = Array.isArray(res) ? res : (Array.isArray(res?.records) ? res.records : [])
    detailOrderLogs.value = records.map(mapLogItem)
  } catch (e) {
    detailOrderLogs.value = []
  }
  detailOrderLogsLoading.value = false
}

const loadMgrOrderReviews = async (orderId) => {
  if (!orderId) return
  try {
    const res = await get(`${API_BASE}/reviews/order/${orderId}`, {}, { showLoading: false, showError: false })
    mgrOrderReviews.value = Array.isArray(res) ? res : []
  } catch { mgrOrderReviews.value = [] }
}

const openLogDetail = (log) => {
  detailLog.value = log
  dispatchView.value = 'LOG_DETAIL'
}

const goBackFromDetail = () => {
  if (detailPreviousView.value === 'HOME') {
    activeTab.value = 'home'
    dispatchView.value = 'ORDER_LIST'
  } else {
    dispatchView.value = detailPreviousView.value || 'ORDER_LIST'
  }
}

const goNurseFromDetail = (order) => {
  if (!order.nurseId) return
  const nurse = allNurses.value.find(n => n.id === order.nurseId)
  if (nurse) {
    openNurseProfile(nurse)
  }
}

// ========== 工具函数 ==========
const parseSkills = (skills) => {
  if (Array.isArray(skills)) return skills
  if (typeof skills === 'string' && skills) return skills.split(',').map(s => s.trim()).filter(Boolean)
  return []
}

const formatNum = (num) => {
  if (!num) return '0'
  if (num >= 10000) return (num / 10000).toFixed(1) + '万'
  return Number(num).toLocaleString()
}

const formatMsgTime = (msg) => {
  if (msg.createdAt) {
    const d = new Date(msg.createdAt)
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  }
  return msg.time || ''
}

const handleLogout = () => {
  uni.showModal({
    title: '提示', content: '确定要退出登录吗？',
    success: (res) => {
      if (res.confirm) {
        uni.removeStorageSync('token')
        uni.removeStorageSync('userInfo')
        uni.reLaunch({ url: '/pages/login/login' })
      }
    }
  })
}
</script>

<style scoped>
.page { min-height: 100vh; background: #f4f6f9; display: flex; flex-direction: column; }
.main-content { flex: 1; overflow-y: auto; padding-bottom: 120rpx; }
.tab-page { padding: 0; }

/* ========== Tab Bar ========== */
.tab-bar {
  position: fixed; bottom: 0; left: 0; right: 0; z-index: 50;
  height: 120rpx; background: #fff; border-top: 2rpx solid #e5e7eb;
  display: flex; align-items: center; justify-content: space-around;
}
.tab-bar-item { display: flex; flex-direction: column; align-items: center; justify-content: center; flex: 1; height: 100%; }
.tab-bar-icon-img { width: 48rpx; height: 48rpx; margin-bottom: 4rpx; }
.tab-bar-label { font-size: 20rpx; color: #6b7280; }
.tab-active .tab-bar-label { color: #4f46e5; font-weight: 600; }

/* ========== Sticky Header ========== */
.sticky-header {
  display: flex; align-items: center; padding: 20rpx 24rpx;
  position: sticky; top: 0; z-index: 10;
}
.sticky-header-row { display: flex; align-items: center; margin-bottom: 16rpx; }
.sticky-title { font-size: 34rpx; font-weight: bold; color: #1f2937; flex: 1; }
.back-btn { padding: 8rpx; margin-right: 8rpx; }
.back-arrow { font-size: 36rpx; color: #4b5563; }

/* ========== Icon Buttons ========== */
.icon-btn { width: 64rpx; height: 64rpx; border-radius: 50%; background: #f3f4f6; display: flex; align-items: center; justify-content: center; }
.icon-btn-light { width: 64rpx; height: 64rpx; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
.icon-text-sm { font-size: 32rpx; }
.action-icon-img { width: 36rpx; height: 36rpx; }

/* ========== Home Tab ========== */
.home-header { padding: 24rpx 28rpx; }
.home-user-row { display: flex; align-items: center; justify-content: space-between; }
.home-user-left { display: flex; align-items: center; gap: 20rpx; }
.home-avatar { width: 88rpx; height: 88rpx; border-radius: 50%; background: #e0e7ff; display: flex; align-items: center; justify-content: center; }
.home-avatar-text { font-size: 36rpx; font-weight: bold; color: #4f46e5; }
.home-user-name { font-size: 34rpx; font-weight: bold; color: #1f2937; display: block; }
.home-user-sub { font-size: 22rpx; color: #6b7280; display: block; margin-top: 4rpx; }
.home-actions { display: flex; gap: 16rpx; }

/* ========== Stats Cards ========== */
.stats-cards { display: flex; gap: 16rpx; padding: 0 28rpx 24rpx; background: transparent; }
.stat-card-mini { flex: 1; text-align: center; padding: 24rpx 8rpx; background: #fff; border-radius: 20rpx; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.06); }
.stat-card-mini:last-child { border-right: none; }
.stat-mini-num { font-size: 44rpx; font-weight: bold; display: block; margin-bottom: 6rpx; }
.stat-mini-num.indigo { color: #6366f1; }
.stat-mini-num.green { color: #22c55e; }
.stat-mini-num.blue { color: #3b82f6; }
.stat-mini-num.orange { color: #f97316; }
.stat-mini-label { font-size: 22rpx; color: #6b7280; display: block; }

/* ========== Section ========== */
.section-box { padding: 0 28rpx 24rpx; }
.section-label { font-size: 26rpx; font-weight: bold; color: #1f2937; display: block; margin-bottom: 20rpx; }
.section-header-row { display: flex; justify-content: space-between; align-items: center; }
.section-link { font-size: 22rpx; color: #3b82f6; margin-bottom: 20rpx; }

/* ========== Shortcuts ========== */
.shortcut-grid { display: flex; gap: 20rpx; }
.shortcut-item { flex: 1; background: #fff; border-radius: 20rpx; padding: 20rpx; text-align: center; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.06); }
.shortcut-icon { width: 72rpx; height: 72rpx; border-radius: 50%; margin: 0 auto 12rpx; display: flex; align-items: center; justify-content: center; }
.blue-bg { background: #dbeafe; }
.green-bg { background: #dcfce7; }
.red-bg { background: #fee2e2; }
.yellow-bg { background: #fef3c7; }
.purple-bg { background: #ede9fe; }
.shortcut-icon-img { width: 40rpx; height: 40rpx; }
.shortcut-text { font-size: 22rpx; color: #374151; font-weight: 500; }

/* ========== Messages ========== */
.msg-list { display: flex; flex-direction: column; gap: 16rpx; }
.msg-item { display: flex; align-items: center; gap: 16rpx; background: #f9fafb; border-radius: 16rpx; padding: 20rpx; }
.msg-dot-wrap { width: 56rpx; height: 56rpx; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.msg-dot-icon { font-size: 24rpx; }
.msg-body { flex: 1; }
.msg-title { font-size: 26rpx; font-weight: 600; color: #1f2937; display: block; }
.msg-content { font-size: 22rpx; color: #6b7280; display: block; margin-top: 4rpx; }
.msg-right { text-align: right; flex-shrink: 0; }
.msg-time { font-size: 20rpx; color: #9ca3af; }
.msg-unread-dot { width: 14rpx; height: 14rpx; border-radius: 50%; background: #ef4444; margin-top: 6rpx; margin-left: auto; }
.empty-msg { padding: 40rpx; text-align: center; }
.empty-msg-text { font-size: 24rpx; color: #9ca3af; }

/* ========== Dispatch Preview List ========== */
.dispatch-preview-list { display: flex; flex-direction: column; gap: 24rpx; }
.dpi-card { background: #fff; border-radius: 20rpx; padding: 24rpx; border-left: 6rpx solid #e5e7eb; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.08); }
.dpi-card-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14rpx; }
.dpi-service-name { font-size: 28rpx; font-weight: 600; color: #1f2937; flex: 1; }
.dpi-card-mid { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10rpx; }
.dpi-patient-row { display: flex; align-items: center; gap: 8rpx; }
.dpi-icon-img { width: 28rpx; height: 28rpx; flex-shrink: 0; }
.dpi-patient { font-size: 24rpx; color: #374151; }
.dpi-time { font-size: 22rpx; color: #6b7280; }
.dpi-card-notes { display: flex; align-items: flex-start; gap: 8rpx; margin-bottom: 10rpx; }
.dpi-notes-text { font-size: 22rpx; color: #6b7280; line-height: 1.4; flex: 1; }
.dpi-card-time { display: flex; align-items: center; margin-bottom: 10rpx; gap: 6rpx; }
.dpi-time-text { font-size: 22rpx; color: #6b7280; }
.dpi-time-sep { font-size: 22rpx; color: #9ca3af; }
.dpi-card-bot { display: flex; align-items: center; gap: 8rpx; }
.dpi-hospital { font-size: 22rpx; color: #9ca3af; }

/* Status dot & tag colors — dot on card border */
.dpi-card:has(.status-orange) { border-left-color: #f97316; }
.dpi-card:has(.status-blue) { border-left-color: #3b82f6; }
.dpi-card:has(.status-green) { border-left-color: #22c55e; }
.dpi-card:has(.status-teal) { border-left-color: #14b8a6; }
.dpi-card:has(.status-red) { border-left-color: #ef4444; }
.dpi-card:has(.status-yellow) { border-left-color: #fbbf24; }
.dpi-card:has(.status-amber) { border-left-color: #f97316; }
.dpi-card:has(.status-sky) { border-left-color: #0ea5e9; }
.dpi-card:has(.status-rose) { border-left-color: #f43f5e; }

.status-yellow { background: #fbbf24; }
.status-amber { background: #f97316; }
.status-orange { background: #f97316; }
.status-blue { background: #3b82f6; }
.status-sky { background: #0ea5e9; }
.status-indigo { background: #6366f1; }
.status-green { background: #22c55e; }
.status-teal { background: #14b8a6; }
.status-red { background: #ef4444; }
.status-rose { background: #f43f5e; }
.status-purple { background: #a855f7; }
.status-brown { background: #a16207; }
.status-gray { background: #9ca3af; }
.dpi-status-tag { font-size: 20rpx; padding: 4rpx 16rpx; border-radius: 20rpx; flex-shrink: 0; }
.dpi-status-tag.status-yellow { background: #fef3c7; color: #d97706; }
.dpi-status-tag.status-amber { background: #fff7ed; color: #c2410c; }
.dpi-status-tag.status-orange { background: #ffedd5; color: #ea580c; }
.dpi-status-tag.status-blue { background: #dbeafe; color: #2563eb; }
.dpi-status-tag.status-indigo { background: #eef2ff; color: #4338ca; }
.dpi-status-tag.status-sky { background: #e0f2fe; color: #0369a1; }
.dpi-status-tag.status-green { background: #dcfce7; color: #16a34a; }
.dpi-status-tag.status-teal { background: #ccfbf1; color: #0d9488; }
.dpi-status-tag.status-red { background: #fee2e2; color: #dc2626; }
.dpi-status-tag.status-rose { background: #ffe4e6; color: #be123c; }
.dpi-status-tag.status-purple { background: #f3e8ff; color: #7e22ce; }
.dpi-status-tag.status-brown { background: #fef9c3; color: #854d0e; }
.dpi-status-tag.status-gray { background: #f3f4f6; color: #6b7280; }

/* order-badge 复用 dpi-status-tag 颜色 */
.order-badge.status-yellow { background: #fef3c7; color: #d97706; }
.order-badge.status-amber { background: #fff7ed; color: #c2410c; }
.order-badge.status-orange { background: #ffedd5; color: #ea580c; }
.order-badge-team { background: #ede9fe; color: #7c3aed; }
.dpi-tag-team { background: #ede9fe; color: #7c3aed; }
.team-avatar-box { background: linear-gradient(135deg, #7c3aed, #a855f7) !important; }
.nurse-capacity-badge { font-size: 20rpx; padding: 2rpx 12rpx; border-radius: 20rpx; background: #ede9fe; color: #7c3aed; }
.btn-disabled { opacity: 0.5; pointer-events: none; }

/* 班组选择卡片 */
.team-order-summary { background: #fff; border-radius: 12rpx; padding: 16rpx 20rpx; margin-bottom: 16rpx; }
.tos-label { font-size: 24rpx; color: #6b7280; }
.team-select-list { display: flex; flex-direction: column; gap: 16rpx; padding-bottom: 140rpx; }
.team-select-card { display: flex; align-items: center; background: #fff; border-radius: 20rpx; padding: 24rpx; border: 3rpx solid transparent; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.05); transition: all 0.2s; }
.team-select-card:active { transform: scale(0.98); }
.team-select-active { border-color: #7c3aed; background: #faf5ff; box-shadow: 0 4rpx 20rpx rgba(124,58,237,0.15); }
.tsc-left { display: flex; gap: 16rpx; flex: 1; }
.tsc-avatar { width: 80rpx; height: 80rpx; border-radius: 20rpx; background: linear-gradient(135deg, #7c3aed, #a855f7); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.tsc-avatar-text { font-size: 32rpx; color: #fff; font-weight: 700; }
.tsc-info { flex: 1; display: flex; flex-direction: column; gap: 6rpx; }
.tsc-row1 { display: flex; align-items: center; gap: 10rpx; }
.tsc-name { font-size: 30rpx; font-weight: 700; color: #1f2937; }
.tsc-pattern { font-size: 20rpx; padding: 2rpx 12rpx; border-radius: 12rpx; background: #f3f4f6; color: #6b7280; }
.tsc-row2 { display: flex; gap: 16rpx; }
.tsc-meta { font-size: 24rpx; color: #6b7280; }
.tsc-row3 { }
.tsc-loc { font-size: 22rpx; color: #9ca3af; }
.tsc-capacity-bar { display: flex; align-items: center; gap: 10rpx; margin-top: 4rpx; }
.tsc-bar-bg { flex: 1; height: 10rpx; border-radius: 5rpx; background: #f3f4f6; overflow: hidden; }
.tsc-bar-fill { height: 100%; border-radius: 5rpx; background: linear-gradient(90deg, #7c3aed, #a855f7); transition: width 0.3s; }
.tsc-bar-text { font-size: 20rpx; color: #9ca3af; flex-shrink: 0; }
.tsc-check { width: 48rpx; height: 48rpx; border-radius: 50%; background: #7c3aed; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-left: 12rpx; }
.tsc-check-text { color: #fff; font-size: 28rpx; font-weight: 700; }

/* 项目经理端班组管理 */
.mgr-create-team-btn { background: #fff; border-radius: 16rpx; padding: 24rpx; text-align: center; margin-bottom: 16rpx; box-shadow: 0 4rpx 12rpx rgba(0,0,0,0.04); }
.mgr-create-team-btn:active { background: #fafafa; }
.mgr-create-team-text { font-size: 28rpx; font-weight: 700; color: #7c3aed; }
.mgr-team-form-card { background: #fff; border-radius: 16rpx; padding: 24rpx; margin-bottom: 16rpx; box-shadow: 0 4rpx 12rpx rgba(0,0,0,0.04); }
.mgr-form-rows { display: flex; flex-direction: column; gap: 16rpx; }
.mgr-form-item { display: flex; flex-direction: column; gap: 6rpx; }
.mgr-form-label { font-size: 24rpx; color: #6b7280; font-weight: 500; }
.mgr-form-input { height: 72rpx; background: #f9fafb; border: 2rpx solid #f3f4f6; border-radius: 12rpx; padding: 0 20rpx; font-size: 26rpx; color: #1f2937; line-height: 72rpx; }
/* 换班时间配置样式 */
.mgr-shift-time-config { background: #f9fafb; border-radius: 12rpx; padding: 16rpx 20rpx; }
.mgr-shift-row { display: flex; align-items: center; margin-bottom: 12rpx; }
.mgr-shift-row:last-child { margin-bottom: 0; }
.mgr-shift-label { width: 80rpx; font-size: 24rpx; color: #6b7280; font-weight: 500; }
.mgr-shift-input { flex: 1; height: 56rpx; background: #fff; border: 2rpx solid #e5e7eb; border-radius: 8rpx; padding: 0 16rpx; font-size: 26rpx; color: #1f2937; text-align: center; }
.mgr-shift-sep { padding: 0 12rpx; font-size: 24rpx; color: #9ca3af; }
.mgr-picker { color: #9ca3af; }
.mgr-sp-row { display: flex; gap: 12rpx; }
.mgr-sp-btn { flex: 1; height: 72rpx; border-radius: 12rpx; background: #f3f4f6; display: flex; align-items: center; justify-content: center; }
.mgr-sp-active { background: linear-gradient(135deg, #7c3aed, #a855f7); }
.mgr-sp-text { font-size: 26rpx; font-weight: 600; color: #6b7280; }
.mgr-sp-active .mgr-sp-text { color: #fff; }
.mgr-member-chips { display: flex; flex-wrap: wrap; gap: 10rpx; }
.mgr-member-chip { display: flex; align-items: center; gap: 6rpx; background: #ede9fe; padding: 8rpx 16rpx; border-radius: 20rpx; }
.mgr-chip-name { font-size: 24rpx; color: #7c3aed; font-weight: 500; }
.mgr-chip-remove { font-size: 22rpx; color: #a78bfa; }
.mgr-add-chip { background: #f3f4f6; }
.mgr-add-chip .mgr-chip-name { color: #6b7280; }
.mgr-form-btns { display: flex; gap: 12rpx; margin-top: 20rpx; }
.mgr-btn-cancel { flex: 1; height: 80rpx; border-radius: 16rpx; background: #f3f4f6; display: flex; align-items: center; justify-content: center; }
.mgr-btn-submit { flex: 2; height: 80rpx; border-radius: 16rpx; background: linear-gradient(135deg, #7c3aed, #a855f7); display: flex; align-items: center; justify-content: center; }
.mgr-btn-submit:active { transform: scale(0.97); }
.mgr-btn-text { font-size: 28rpx; font-weight: 600; color: #6b7280; }
.mgr-team-card { background: #fff; border-radius: 16rpx; padding: 20rpx; margin-bottom: 12rpx; box-shadow: 0 4rpx 12rpx rgba(0,0,0,0.04); transition: background 0.15s; }
.mgr-team-card:active { background: #f9fafb; transform: scale(0.985); }
.mgr-team-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8rpx; }
.mgr-team-name { font-size: 28rpx; font-weight: 700; color: #1f2937; }
.mgr-team-badge { font-size: 20rpx; padding: 4rpx 14rpx; border-radius: 20rpx; background: #ede9fe; color: #7c3aed; }
.mgr-team-meta { display: flex; gap: 16rpx; flex-wrap: wrap; margin-bottom: 6rpx; }
.mgr-team-meta-item { font-size: 22rpx; color: #6b7280; }
.mgr-team-detail-row { display: flex; justify-content: space-between; align-items: center; }
.mgr-team-location { font-size: 22rpx; color: #9ca3af; }
.mgr-team-arrow { font-size: 32rpx; color: #d1d5db; font-weight: 300; }
.mgr-popup-mask { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.4); z-index: 2000; display: flex; align-items: flex-end; }
.mgr-popup-sheet { width: 100%; background: #fff; border-radius: 24rpx 24rpx 0 0; padding: 24rpx; padding-bottom: calc(24rpx + env(safe-area-inset-bottom)); }
.mgr-popup-title { display: block; font-size: 30rpx; font-weight: 700; color: #1f2937; margin-bottom: 16rpx; }
.mgr-pick-item { display: flex; justify-content: space-between; align-items: center; padding: 16rpx 8rpx; border-bottom: 1rpx solid #f9fafb; }
.mgr-pick-item:active { background: #f9fafb; }
.mgr-pick-name { font-size: 28rpx; font-weight: 600; color: #1f2937; }
.mgr-pick-meta { font-size: 22rpx; color: #9ca3af; }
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

/* ========== Dispatch Search & Filter ========== */
.dispatch-search-bar { background: transparent; padding: 0; }
.dispatch-search-wrap { display: flex; align-items: center; background: #fff; border-radius: 20rpx; padding: 0 24rpx; height: 72rpx; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.06); }
.dispatch-filter-box { padding: 20rpx 28rpx; display: flex; flex-direction: column; gap: 24rpx; }
.search-icon-img { width: 32rpx; height: 32rpx; flex-shrink: 0; opacity: 0.45; }
.dispatch-search-input { flex: 1; font-size: 26rpx; color: #333; padding: 0 16rpx; height: 72rpx; }
.dispatch-search-placeholder { color: #bbb; font-size: 26rpx; }
.dispatch-search-clear { font-size: 28rpx; color: #bbb; padding: 0 8rpx; }

.dispatch-tabs { display: flex; align-items: center; background: #fff; border-radius: 20rpx; padding: 8rpx; margin: 0; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.06); }
.dispatch-tab-pinned { flex-shrink: 0; margin-right: 4rpx; }
.dispatch-tabs-scroll { flex: 1; width: 0; white-space: nowrap; scrollbar-width: none; }
.dispatch-tabs-scroll :deep(::-webkit-scrollbar) { display: none; }
.dispatch-tabs-scroll-inner { display: inline-flex; }
.dispatch-tabs-scroll-inner > .dispatch-tab { min-width: 160rpx; padding: 12rpx 24rpx; }
.dispatch-tab { text-align: center; padding: 12rpx 16rpx; font-size: 22rpx; font-weight: 500; color: #6b7280; border-radius: 12rpx; white-space: nowrap; box-sizing: border-box; transition: all .2s; }
.dispatch-tab:active { opacity: .7; }
.dispatch-tab-active { color: #fff; background: rgb(98, 106, 237); box-shadow: 0 2rpx 8rpx rgba(98,106,237,0.3); font-weight: 600; }
.dispatch-tab-arrow { width: 24rpx; height: 24rpx; flex-shrink: 0; opacity: 0.3; margin-left: 4rpx; transition: opacity 0.3s ease, transform 0.3s ease; }
.dispatch-tab-arrow-hide { opacity: 0; transform: translateX(8rpx); pointer-events: none; }

/* ========== Dispatch - Order Card ========== */
.dispatch-list { flex: 1; height: calc(100vh - 280rpx); padding: 0 28rpx 24rpx; box-sizing: border-box; }
.dispatch-list ::-webkit-scrollbar { display: none; }
.dispatch-list { scrollbar-width: none; }
.order-card { background: #fff; border-radius: 20rpx; padding: 28rpx 24rpx; border-left: 6rpx solid #e5e7eb; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.08); margin-bottom: 24rpx; }
.order-card-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16rpx; }
.order-badge { font-size: 20rpx; padding: 4rpx 16rpx; border-radius: 20rpx; flex-shrink: 0; }
.order-card-title { font-size: 30rpx; font-weight: 600; color: #1f2937; flex: 1; margin-right: 16rpx; }
.order-detail-rows { display: flex; flex-direction: column; gap: 14rpx; }
.detail-row { display: flex; align-items: center; gap: 12rpx; }
.detail-icon { font-size: 26rpx; flex-shrink: 0; }
.detail-icon-img { width: 30rpx; height: 30rpx; flex-shrink: 0; }
.detail-text { font-size: 26rpx; color: #374151; flex: 1; }
.detail-text-secondary { font-size: 24rpx; color: #6b7280; flex: 1; }
.detail-text-muted { font-size: 22rpx; color: #9ca3af; flex: 1; }
.condition-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #6b7280; }
.order-card-footer { display: flex; justify-content: space-between; align-items: center; padding-top: 20rpx; border-top: 2rpx solid #f3f4f6; }
.card-body { display: flex; align-items: stretch; }
.card-content { flex: 1; min-width: 0; }
.card-arrow-col { display: flex; align-items: center; padding-left: 8rpx; flex-shrink: 0; }
.card-arrow { width: 24rpx; height: 24rpx; opacity: 0.25; }
.footer-label { font-size: 22rpx; color: #9ca3af; display: block; margin-bottom: 4rpx; }
.footer-price { font-size: 34rpx; font-weight: bold; color: #f97316; }
.dispatch-btn { background: #4f46e5; padding: 16rpx 40rpx; border-radius: 14rpx; box-shadow: 0 4rpx 12rpx rgba(79,70,229,0.3); }
.dispatch-btn-text { font-size: 26rpx; font-weight: bold; color: #fff; }

/* ========== Order/Log Detail ========== */
.detail-scroll { height: calc(100vh - 100rpx); padding: 0 24rpx 40rpx; box-sizing: border-box; }
.detail-box { background: #fff; border-radius: 20rpx; padding: 28rpx 24rpx; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.06); margin-bottom: 24rpx; }
.detail-box-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20rpx; }
.detail-box-title { font-size: 30rpx; font-weight: 700; color: #1f2937; }
.detail-box-no { font-size: 22rpx; color: #9ca3af; font-weight: 500; }
.mgr-detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6rpx 12rpx; background: rgba(235, 243, 255, 0.6); padding: 20rpx 24rpx; border-radius: 12rpx; }
.mgr-meta { font-size: 24rpx; color: #4b5563; line-height: 1.8; }
.mgr-meta-full { grid-column: 1 / -1; }
.mgr-contact-phone { display: inline-flex; align-items: center; gap: 8rpx; margin-top: 8rpx; padding: 8rpx 18rpx; background: #f0fdf4; border-radius: 10rpx; align-self: flex-start; }
.mgr-contact-phone-icon { width: 28rpx; height: 28rpx; flex-shrink: 0; }
.mgr-contact-phone-text { font-size: 24rpx; color: #16a34a; font-weight: 600; }
.mgr-condition-inline { display: flex; flex-direction: column; gap: 8rpx; margin-top: 8rpx; padding-top: 12rpx; border-top: 1rpx solid rgba(0,0,0,0.05); }
.mgr-condition-item { display: flex; align-items: flex-start; gap: 12rpx; }
.mgr-condition-tag { font-size: 20rpx; background: #eef2ff; color: #4338ca; padding: 2rpx 14rpx; border-radius: 6rpx; flex-shrink: 0; line-height: 1.8; }
.mgr-condition-text { font-size: 24rpx; color: #4b5563; line-height: 1.6; flex: 1; }
.mgr-nurse-card { display: flex; align-items: center; margin-top: 16rpx; padding: 20rpx 24rpx; background: rgba(255, 248, 238, 0.8); border-radius: 12rpx; }
.mgr-nurse-body { flex: 1; display: flex; align-items: center; justify-content: space-between; }
.mgr-nurse-name { font-size: 28rpx; font-weight: 600; color: #1f2937; }
.mgr-nurse-phone { display: flex; align-items: center; gap: 8rpx; }
.mgr-nurse-phone-icon { width: 28rpx; height: 28rpx; }
.mgr-nurse-phone-text { font-size: 24rpx; color: #4f46e5; }
.mgr-nurse-arrow { width: 24rpx; height: 24rpx; opacity: 0.3; margin-left: 12rpx; }
.detail-dispatch-row { margin-top: 20rpx; display: flex; justify-content: flex-end; }
.mgr-log-box { background: #f0f4ff; border-radius: 12rpx; padding: 16rpx 18rpx 16rpx 22rpx; margin-bottom: 16rpx; border: 1rpx solid #dbeafe; border-left: 6rpx solid #4f46e5; }
.mgr-log-abnormal { background: #fff5f5; border-color: #fecdd3; border-left-color: #ef4444; }
.mgr-log-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8rpx; }
.mgr-log-time { font-size: 24rpx; font-weight: 600; color: #374151; }
.mgr-log-tag { font-size: 20rpx; padding: 2rpx 14rpx; border-radius: 6rpx; background: #f3f4f6; color: #6b7280; }
.mgr-log-tag-green { background: #dcfce7; color: #16a34a; }
.mgr-log-tag-red { background: #fee2e2; color: #dc2626; }
.mgr-log-content { font-size: 24rpx; color: #4b5563; line-height: 1.6; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.mgr-log-foot { display: flex; justify-content: space-between; align-items: center; margin-top: 12rpx; padding-top: 12rpx; border-top: 1rpx solid rgba(0,0,0,0.05); }
.mgr-log-care { font-size: 22rpx; color: #6b7280; }
.mgr-log-go { font-size: 22rpx; color: #4f46e5; font-weight: 500; }

/* ========== Empty Center ========== */
.empty-center { text-align: center; padding: 160rpx 40rpx; }
.empty-icon-big { font-size: 80rpx; display: block; margin-bottom: 16rpx; opacity: 0.3; }
.empty-label { font-size: 28rpx; color: #9ca3af; }

/* ========== Search Box ========== */
.search-box { padding: 20rpx 24rpx; background: #f9fafb; border-bottom: 2rpx solid #f3f4f6; }
.search-input-wrap { display: flex; align-items: center; gap: 12rpx; background: #fff; border-radius: 20rpx; padding: 0 24rpx; height: 72rpx; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.06); }
.search-input { flex: 1; font-size: 26rpx; color: #333; padding: 0 16rpx; height: 72rpx; }

/* ========== Nurse Select List ========== */
.nurse-select-list { padding: 24rpx; display: flex; flex-direction: column; gap: 16rpx; }
.nurse-select-card { display: flex; align-items: center; gap: 16rpx; border: 2rpx solid #e5e7eb; border-radius: 20rpx; padding: 20rpx; background: #fff; }
.nurse-avatar-wrap { position: relative; flex-shrink: 0; }
.nurse-avatar-circle { width: 88rpx; height: 88rpx; border-radius: 50%; background: linear-gradient(135deg, #6366f1, #8b5cf6); display: flex; align-items: center; justify-content: center; }
.nurse-avatar-char { font-size: 36rpx; color: #fff; font-weight: bold; }
.nurse-status-dot { position: absolute; bottom: 2rpx; right: 2rpx; width: 22rpx; height: 22rpx; border-radius: 50%; border: 4rpx solid #fff; }
.dot-green { background: #22c55e; }
.dot-orange { background: #f97316; }
.nurse-select-info { flex: 1; min-width: 0; }
.nurse-name-row { display: flex; align-items: center; gap: 8rpx; margin-bottom: 6rpx; }
.nurse-select-name { font-size: 28rpx; font-weight: bold; color: #1f2937; }
.nurse-rating-tag { display: flex; align-items: center; gap: 4rpx; font-size: 20rpx; color: #f97316; background: #fff7ed; padding: 2rpx 10rpx; border-radius: 8rpx; }
.star-icon { width: 22rpx; height: 22rpx; flex-shrink: 0; }
.rating-val { font-size: 20rpx; color: #f97316; }
.nurse-meta-row { display: flex; align-items: center; gap: 6rpx; margin-bottom: 8rpx; }
.nurse-meta-icon { width: 24rpx; height: 24rpx; flex-shrink: 0; }
.nurse-meta-text { font-size: 22rpx; color: #6b7280; }
.nurse-skills-row { display: flex; flex-wrap: wrap; gap: 8rpx; }
.skill-chip { font-size: 20rpx; background: #f3f4f6; color: #4b5563; padding: 4rpx 12rpx; border-radius: 8rpx; }
.nurse-load-row { margin-top: 10rpx; display: flex; align-items: center; }
.nurse-load-text { font-size: 22rpx; color: #6b7280; }
.nurse-load-dot { margin: 0 10rpx; font-size: 22rpx; color: #c4c9d4; }
.nurse-select-right { flex-shrink: 0; border-left: 2rpx solid #f3f4f6; padding-left: 16rpx; display: flex; align-items: center; }
.phone-call-btn { flex-shrink: 0; width: 56rpx; height: 56rpx; border-radius: 50%; border: 2rpx solid #bbf7d0; background: #f0fdf4; display: flex; align-items: center; justify-content: center; margin-right: 12rpx; }
.phone-icon { width: 30rpx; height: 30rpx; }
.select-nurse-btn { background: #4f46e5; padding: 14rpx 28rpx; border-radius: 12rpx; box-shadow: 0 2rpx 8rpx rgba(79,70,229,0.2); }
.select-nurse-btn-text { font-size: 24rpx; font-weight: bold; color: #fff; }

/* ========== Dispatch Config ========== */
.config-content { padding: 24rpx; display: flex; flex-direction: column; gap: 20rpx; padding-bottom: 160rpx; }
.config-info-card { background: #fff; border-radius: 20rpx; padding: 24rpx; box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.04); }
.config-row { display: flex; justify-content: space-between; font-size: 26rpx; margin-bottom: 12rpx; }
.config-label { color: #6b7280; }
.config-value { color: #1f2937; }
.config-value.mono { font-family: monospace; }
.config-value.indigo { color: #4f46e5; font-weight: bold; }
.config-value-wrap { flex: 1; text-align: right; white-space: normal; word-break: break-all; color: #6b7280; }
.config-form-card { background: #fff; border-radius: 20rpx; padding: 24rpx; box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.04); }
.form-group { margin-bottom: 24rpx; }
.form-label { font-size: 26rpx; font-weight: bold; color: #374151; display: block; margin-bottom: 10rpx; }
.form-label-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10rpx; }
.form-hint-inline { font-size: 22rpx; color: #9ca3af; }
.form-input { width: 100%; border: 2rpx solid #d1d5db; border-radius: 14rpx; padding: 0 24rpx; height: 88rpx; line-height: 88rpx; font-size: 26rpx; box-sizing: border-box; }
.form-input.big { font-size: 28rpx; font-weight: 600; height: 96rpx; line-height: 96rpx; }
.form-hint { font-size: 22rpx; color: #9ca3af; margin-top: 6rpx; }
.form-textarea { width: 100%; border: 2rpx solid #d1d5db; border-radius: 14rpx; padding: 16rpx 20rpx; font-size: 26rpx; min-height: 140rpx; box-sizing: border-box; }
.task-check-list { display: flex; flex-direction: column; gap: 12rpx; }
.task-check-item { display: flex; align-items: center; gap: 16rpx; padding: 16rpx; border: 2rpx solid #f3f4f6; border-radius: 14rpx; }
.task-checkbox { width: 36rpx; height: 36rpx; border: 2rpx solid #d1d5db; border-radius: 8rpx; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.task-checkbox.checked { background: #4f46e5; border-color: #4f46e5; }
.check-mark { color: #fff; font-size: 24rpx; font-weight: bold; }
.task-check-text { font-size: 26rpx; color: #374151; }
.bottom-fixed-bar { position: fixed; bottom: 120rpx; left: 0; right: 0; padding: 20rpx 24rpx; background: #fff; border-top: 2rpx solid #f3f4f6; z-index: 20; }
.confirm-dispatch-btn { background: #4f46e5; padding: 24rpx; border-radius: 20rpx; text-align: center; box-shadow: 0 4rpx 16rpx rgba(79,70,229,0.3); }
.confirm-dispatch-text { font-size: 30rpx; font-weight: bold; color: #fff; }

/* ========== Nurse Management ========== */
.nurse-list-header { padding: 20rpx 24rpx; position: sticky; top: 0; z-index: 10; }
.nurse-list-title { font-size: 34rpx; font-weight: bold; color: #1f2937; }
.nurse-filter-box { padding: 20rpx 28rpx; display: flex; flex-direction: column; gap: 24rpx; }
.filter-tabs { display: flex; background: #fff; border-radius: 20rpx; padding: 6rpx; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.06); }
.filter-tab { flex: 1; text-align: center; padding: 14rpx; font-size: 24rpx; font-weight: 500; color: #6b7280; border-radius: 12rpx; }
.filter-tab.active { background: rgb(98, 106, 237); color: #fff; box-shadow: 0 2rpx 8rpx rgba(98,106,237,0.3); }
.nurse-manage-list { padding: 0 28rpx 24rpx; display: flex; flex-direction: column; gap: 16rpx; }
.nurse-manage-card { display: flex; align-items: center; gap: 20rpx; border: 2rpx solid #f3f4f6; border-radius: 20rpx; background: #fff; padding: 24rpx; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.08); }
.nurse-manage-info { flex: 1; min-width: 0; }
.nurse-manage-name-row { display: flex; align-items: center; gap: 10rpx; margin-bottom: 8rpx; }
.nurse-manage-name { font-size: 28rpx; font-weight: bold; color: #1f2937; }
.nurse-hospital-tag { font-size: 20rpx; color: #3b82f6; background: #eff6ff; padding: 2rpx 10rpx; border-radius: 6rpx; max-width: 200rpx; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nurse-manage-meta { display: flex; align-items: center; gap: 8rpx; margin-bottom: 10rpx; flex-wrap: wrap; }
.nurse-level-tag { font-size: 20rpx; color: #ea580c; background: #fff7ed; padding: 2rpx 10rpx; border-radius: 6rpx; }
.nurse-meta-sep { font-size: 20rpx; color: #d1d5db; }
.nurse-manage-right { display: flex; flex-direction: column; align-items: center; gap: 12rpx; flex-shrink: 0; }
.card-arrow { width: 32rpx; height: 32rpx; flex-shrink: 0; margin-left: 8rpx; }
.status-badge { font-size: 22rpx; font-weight: 500; padding: 4rpx 16rpx; border-radius: 8rpx; }
.badge-green { background: #dcfce7; color: #16a34a; }
.badge-red { background: #fee2e2; color: #dc2626; }
.phone-btn { width: 52rpx; height: 52rpx; border-radius: 50%; background: #f0fdf4; border: 2rpx solid #bbf7d0; display: flex; align-items: center; justify-content: center; }
.phone-icon { width: 28rpx; height: 28rpx; }

/* ========== Profile Card ========== */
.profile-card { background: #fff; border-radius: 20rpx; margin: 24rpx 28rpx; overflow: hidden; box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.04); }
.profile-banner { height: 140rpx; background: #6366f1; }
.profile-body { display: flex; flex-direction: column; align-items: center; padding: 0 28rpx 28rpx; margin-top: -70rpx; }
.profile-avatar-lg { width: 140rpx; height: 140rpx; border-radius: 50%; background: linear-gradient(135deg, #6366f1, #8b5cf6); border: 8rpx solid #fff; display: flex; align-items: center; justify-content: center; }
.profile-avatar-char { font-size: 56rpx; color: #fff; font-weight: bold; }
.profile-name { font-size: 38rpx; font-weight: bold; color: #1f2937; margin-top: 16rpx; }
.profile-id { font-size: 22rpx; color: #6b7280; margin-top: 4rpx; }
.profile-stats-row { display: flex; width: 100%; justify-content: space-around; margin-top: 24rpx; padding-top: 24rpx; border-top: 2rpx solid #f3f4f6; }
.profile-stat-item { text-align: center; }
.profile-stat-num { font-size: 34rpx; font-weight: bold; color: #1f2937; display: block; }
.profile-stat-num.green { color: #22c55e; }
.profile-stat-num.red { color: #ef4444; }
.profile-stat-label { font-size: 22rpx; color: #9ca3af; }
.skills-wrap { display: flex; flex-wrap: wrap; gap: 10rpx; }
.profile-call-btn { height: 78rpx; border-radius: 14rpx; text-align: center; line-height: 78rpx; font-size: 26rpx; font-weight: 600; background: linear-gradient(135deg, #4f46e5, #6366f1); color: #fff; box-shadow: 0 10rpx 24rpx rgba(79, 70, 229, 0.28); }

.history-order-list { display: flex; flex-direction: column; gap: 0; }
.history-order-item { display: flex; justify-content: space-between; align-items: center; padding: 20rpx 0; border-bottom: 2rpx solid #f3f4f6; }
.history-order-item:last-child { border-bottom: none; }
.history-order-left { flex: 1; margin-right: 16rpx; }
.history-service-name { font-size: 26rpx; font-weight: 600; color: #1f2937; display: block; margin-bottom: 10rpx; }
.history-order-meta { display: flex; align-items: center; gap: 6rpx; margin-bottom: 6rpx; }
.history-meta-text { font-size: 22rpx; color: #6b7280; }

/* ========== Mine Tab ========== */
.mine-header { background: linear-gradient(180deg, #3b82f6, #2563eb); padding: 28rpx 28rpx 120rpx; }
.mine-header-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 36rpx; }
.mine-header-title { font-size: 38rpx; font-weight: bold; color: #fff; }
.mine-header-actions { display: flex; gap: 16rpx; }
.mine-user-row { display: flex; align-items: center; gap: 24rpx; }
.mine-avatar { width: 112rpx; height: 112rpx; border-radius: 50%; border: 4rpx solid #fff; background: #dbeafe; display: flex; align-items: center; justify-content: center; }
.mine-avatar-text { font-size: 44rpx; font-weight: bold; color: #2563eb; }
.mine-user-name { font-size: 40rpx; font-weight: bold; color: #fff; display: block; }
.mine-user-role { font-size: 24rpx; color: #bfdbfe; display: block; margin-top: 4rpx; }
.mine-stats-card { margin: -80rpx 28rpx 24rpx; background: #fff; border-radius: 20rpx; padding: 24rpx; display: flex; text-align: center; box-shadow: 0 8rpx 24rpx rgba(0,0,0,0.08); }
.mine-stat-item { flex: 1; }
.mine-stat-num { font-size: 32rpx; font-weight: bold; color: #1f2937; display: block; }
.mine-stat-label { font-size: 22rpx; color: #6b7280; display: block; margin-top: 4rpx; }
.mine-tools-card { margin: 0 28rpx; background: #fff; border-radius: 20rpx; padding: 24rpx; box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.04); }
.mine-tools-title { font-size: 26rpx; font-weight: bold; color: #374151; display: block; margin-bottom: 20rpx; }
.mine-settings-card { margin: 0 28rpx 24rpx; background: #fff; border-radius: 20rpx; overflow: hidden; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.06); }
.mine-settings-item { display: flex; justify-content: space-between; align-items: center; padding: 28rpx 28rpx; border-bottom: 1rpx solid #f9fafb; }
.mine-settings-item:last-child { border-bottom: none; }
.mine-settings-label { font-size: 28rpx; color: #374151; }
.mine-settings-logout { justify-content: center; }
.mine-logout-text { font-size: 28rpx; font-weight: bold; color: #ef4444; }
.mine-tools-grid { display: flex; flex-wrap: wrap; gap: 16rpx; }
.mine-tool-item { flex: 1; min-width: 100rpx; text-align: center; }
.mine-tool-icon { width: 72rpx; height: 72rpx; border-radius: 14rpx; background: #f3f4f6; margin: 0 auto 10rpx; display: flex; align-items: center; justify-content: center; }
.mine-tool-img { width: 40rpx; height: 40rpx; }
.mine-tool-text { font-size: 22rpx; color: #4b5563; }

/* ========== Sub Page ========== */
.sub-page { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: #f5f7fa; z-index: 100; display: flex; flex-direction: column; }
.sub-page-scroll { flex: 1; height: 0; }
.sub-page-body { flex: 1; display: flex; align-items: center; justify-content: center; height: calc(100vh - 100rpx); }
.coming-soon { text-align: center; }
.coming-soon-icon { font-size: 80rpx; display: block; margin-bottom: 20rpx; }
.coming-soon-text { font-size: 28rpx; color: #6b7280; }

/* ========== Sub Section ========== */
.sub-section { padding: 20rpx 28rpx; }
.sub-section-title { font-size: 30rpx; font-weight: 600; color: #1f2937; display: block; margin-bottom: 20rpx; }

/* ========== Team Performance ========== */
.perf-overview { display: flex; flex-wrap: wrap; gap: 16rpx; padding: 20rpx 28rpx; }
.perf-card { width: calc(50% - 8rpx); border-radius: 16rpx; padding: 24rpx; color: #fff; }
.perf-card-blue { background: linear-gradient(135deg, #1890ff, #36cfc9); }
.perf-card-green { background: linear-gradient(135deg, #11998e, #38ef7d); }
.perf-card-orange { background: linear-gradient(135deg, #fa8c16, #fadb14); }
.perf-card-purple { background: linear-gradient(135deg, #722ed1, #b37feb); }
.perf-num { font-size: 40rpx; font-weight: bold; display: block; }
.perf-label { font-size: 24rpx; opacity: 0.9; display: block; margin-top: 4rpx; }

/* Ranking */
.ranking-card { background: #fff; border-radius: 16rpx; box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.04); overflow: hidden; }
.ranking-header-row { display: flex; align-items: center; padding: 16rpx 24rpx; background: #f9f9f9; border-bottom: 2rpx solid #f0f0f0; }
.rank-h { font-size: 22rpx; color: #999; font-weight: 500; }
.ranking-row { display: flex; align-items: center; padding: 18rpx 24rpx; border-bottom: 2rpx solid #f9f9f9; }
.ranking-row:last-child { border-bottom: none; }
.rank-col { width: 80rpx; text-align: center; }
.name-col { flex: 1; }
.orders-col { width: 120rpx; text-align: center; }
.rating-col { width: 100rpx; text-align: center; }
.rank-badge { display: inline-block; width: 40rpx; height: 40rpx; line-height: 40rpx; border-radius: 50%; font-size: 22rpx; text-align: center; background: #f0f0f0; color: #999; }
.rank-top1 { background: #ffd700; color: #fff; }
.rank-top2 { background: #c0c0c0; color: #fff; }
.rank-top3 { background: #cd7f32; color: #fff; }
.rank-name { font-size: 26rpx; color: #333; }
.rank-val { font-size: 24rpx; color: #666; }
.rank-rating { font-size: 24rpx; color: #fa8c16; }

/* Status Distribution */
.status-dist-card { background: #fff; border-radius: 16rpx; padding: 24rpx; box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.04); }
.dist-bar-item { display: flex; align-items: center; gap: 16rpx; margin-bottom: 16rpx; }
.dist-bar-item:last-child { margin-bottom: 0; }
.dist-label { font-size: 24rpx; color: #666; width: 100rpx; flex-shrink: 0; }
.dist-track { flex: 1; height: 24rpx; background: #f5f5f5; border-radius: 12rpx; overflow: hidden; }
.dist-fill { height: 100%; border-radius: 12rpx; }
.dist-val { font-size: 24rpx; color: #333; font-weight: 500; width: 60rpx; text-align: right; }

/* Trend Chart */
.trend-card { background: #fff; border-radius: 16rpx; padding: 24rpx; box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.04); }
.trend-bars { display: flex; justify-content: space-around; align-items: flex-end; }
.trend-col { text-align: center; flex: 1; }
.trend-bar-wrap { height: 220rpx; display: flex; align-items: flex-end; justify-content: center; margin-bottom: 8rpx; }
.trend-bar { width: 40rpx; border-radius: 8rpx 8rpx 0 0; background: linear-gradient(180deg, #4f46e5, #818cf8); min-height: 8rpx; }
.trend-label { font-size: 20rpx; color: #999; display: block; }
.trend-val { font-size: 20rpx; color: #4f46e5; font-weight: 500; display: block; }

/* ========== Schedule / Leave ========== */
.leave-list { display: flex; flex-direction: column; gap: 16rpx; }
.leave-card { background: #fff; border-radius: 16rpx; padding: 24rpx; box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.04); }
.leave-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16rpx; }
.leave-nurse { font-size: 28rpx; font-weight: 600; color: #1f2937; }
.leave-status { font-size: 22rpx; padding: 4rpx 16rpx; border-radius: 20rpx; }
.status-pending { background: #fff7e6; color: #fa8c16; }
.status-approved { background: #f6ffed; color: #52c41a; }
.status-rejected { background: #fff1f0; color: #ff4d4f; }
.leave-body { margin-bottom: 16rpx; }
.leave-row { display: flex; margin-bottom: 10rpx; }
.leave-label { font-size: 24rpx; color: #999; width: 80rpx; flex-shrink: 0; }
.leave-val { font-size: 24rpx; color: #333; flex: 1; }
.leave-actions { display: flex; gap: 16rpx; justify-content: flex-end; padding-top: 16rpx; border-top: 2rpx solid #f5f5f5; }
.leave-btn { padding: 12rpx 40rpx; border-radius: 30rpx; }
.reject-btn { background: #fff1f0; }
.approve-btn { background: #4f46e5; }
.leave-btn-text { font-size: 24rpx; font-weight: 500; }
.reject-btn .leave-btn-text { color: #ff4d4f; }
.approve-btn .leave-btn-text { color: #fff; }

/* Training */
.training-list { display: flex; flex-direction: column; gap: 12rpx; }
.training-card { background: #fff; border-radius: 14rpx; padding: 20rpx 24rpx; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.04); }
.training-left { flex: 1; }
.training-title { font-size: 26rpx; font-weight: 500; color: #1f2937; display: block; }
.training-nurse { font-size: 22rpx; color: #6b7280; display: block; margin-top: 4rpx; }
.training-right { text-align: right; }
.training-score { font-size: 28rpx; font-weight: bold; color: #4f46e5; display: block; }
.training-pass { font-size: 20rpx; padding: 2rpx 12rpx; border-radius: 8rpx; display: block; margin-top: 4rpx; }
.pass-yes { background: #f6ffed; color: #52c41a; }
.pass-no { background: #fff1f0; color: #ff4d4f; }

/* ========== Complaints ========== */
.complaint-list { display: flex; flex-direction: column; gap: 16rpx; }
.complaint-card { background: #fff; border-radius: 16rpx; padding: 24rpx; box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.04); }
.complaint-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16rpx; }
.complaint-type-tag { font-size: 22rpx; background: #fff7e6; color: #fa8c16; padding: 4rpx 16rpx; border-radius: 20rpx; }
.complaint-status { font-size: 22rpx; padding: 4rpx 16rpx; border-radius: 20rpx; }
.c-pending { background: #fff1f0; color: #ff4d4f; }
.c-resolved { background: #f6ffed; color: #52c41a; }
.complaint-body { margin-bottom: 16rpx; }
.complaint-row { display: flex; margin-bottom: 10rpx; }
.c-label { font-size: 24rpx; color: #999; width: 100rpx; flex-shrink: 0; }
.c-val { font-size: 24rpx; color: #333; flex: 1; }
.complaint-actions { padding-top: 16rpx; border-top: 2rpx solid #f5f5f5; display: flex; justify-content: flex-end; }
.complaint-btn { background: #4f46e5; padding: 12rpx 40rpx; border-radius: 30rpx; }
.complaint-btn-text { font-size: 24rpx; color: #fff; font-weight: 500; }

/* ========== Quality Inspection ========== */
.qc-overview { display: flex; background: #fff; margin: 20rpx 28rpx; border-radius: 16rpx; padding: 24rpx; box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.04); }
.qc-stat-item { flex: 1; text-align: center; }
.qc-stat-num { font-size: 36rpx; font-weight: bold; color: #1f2937; display: block; }
.qc-stat-num.green { color: #22c55e; }
.qc-stat-num.orange { color: #f97316; }
.qc-stat-num.red { color: #ef4444; }
.qc-stat-label { font-size: 22rpx; color: #6b7280; display: block; margin-top: 4rpx; }
.qc-list { display: flex; flex-direction: column; gap: 16rpx; }
.qc-card { background: #fff; border-radius: 16rpx; padding: 24rpx; box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.04); }
.qc-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16rpx; }
.qc-location { font-size: 28rpx; font-weight: 600; color: #1f2937; flex: 1; }
.qc-score-badge { padding: 6rpx 20rpx; border-radius: 20rpx; }
.score-excellent { background: #f6ffed; }
.score-good { background: #fff7e6; }
.score-poor { background: #fff1f0; }
.qc-score { font-size: 24rpx; font-weight: bold; }
.score-excellent .qc-score { color: #52c41a; }
.score-good .qc-score { color: #fa8c16; }
.score-poor .qc-score { color: #ff4d4f; }
.qc-body { display: flex; flex-direction: column; }
.qc-row { display: flex; margin-bottom: 10rpx; }
.qc-label { font-size: 24rpx; color: #999; width: 80rpx; flex-shrink: 0; }
.qc-val { font-size: 24rpx; color: #333; flex: 1; }

/* Service Log Audit */
.log-list { display: flex; flex-direction: column; gap: 16rpx; }
.log-card { background: #fff; border-radius: 16rpx; padding: 24rpx; box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.04); }
.log-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12rpx; }
.log-nurse { font-size: 26rpx; font-weight: 600; color: #1f2937; }
.log-time { font-size: 22rpx; color: #9ca3af; }
.log-content { font-size: 24rpx; color: #4b5563; line-height: 1.6; margin-bottom: 16rpx; display: block; }
.log-actions { display: flex; gap: 16rpx; justify-content: flex-end; padding-top: 16rpx; border-top: 2rpx solid #f5f5f5; }
.log-btn { padding: 12rpx 40rpx; border-radius: 30rpx; }
.log-reject { background: #fff1f0; }
.log-approve { background: #4f46e5; }
.log-btn-text { font-size: 24rpx; font-weight: 500; }
.log-reject .log-btn-text { color: #ff4d4f; }
.log-approve .log-btn-text { color: #fff; }

/* ========== List Footer ========== */
.list-footer { display: flex; align-items: center; padding: 32rpx 24rpx 48rpx; gap: 20rpx; }
.list-footer::before, .list-footer::after { content: ''; flex: 1; height: 2rpx; background: linear-gradient(90deg, transparent, #e5e7eb); border-radius: 2rpx; }
.list-footer::after { background: linear-gradient(90deg, #e5e7eb, transparent); }
.footer-text { font-size: 22rpx; color: #c4c9d4; white-space: nowrap; letter-spacing: 2rpx; }

/* ========== Collapsible Log & Review ========== */
.detail-box-head-clickable { cursor: pointer; }
.detail-box-head-left { display: flex; align-items: center; gap: 12rpx; flex: 1; }
.detail-box-toggle-arrow { width: 28rpx; height: 28rpx; opacity: 0.35; flex-shrink: 0; transform: rotate(90deg); transition: transform 0.25s ease; }
.detail-box-toggle-arrow.expanded { transform: rotate(270deg); }

.mgr-review-block { padding-bottom: 20rpx; }
.mgr-review-block-border { margin-top: 20rpx; padding-top: 20rpx; border-top: 2rpx solid #f3f4f6; }
.mgr-review-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12rpx; }
.mgr-review-type-row { display: flex; align-items: center; gap: 10rpx; }
.mgr-review-type-tag { font-size: 20rpx; color: #ea580c; background: #fff7ed; padding: 2rpx 12rpx; border-radius: 8rpx; }
.mgr-review-stars { display: flex; gap: 2rpx; }
.mgr-review-star-wrap { position: relative; width: 28rpx; height: 28rpx; }
.mgr-review-star-half { position: absolute; top: 0; height: 100%; overflow: hidden; }
.mgr-review-star-half-l { left: 0; width: 50%; }
.mgr-review-star-half-r { right: 0; width: 50%; }
.mgr-review-star-half-r .mgr-review-star-c { margin-left: -100%; }
.mgr-review-star-c { font-size: 28rpx; color: #e5e7eb; display: block; width: 28rpx; line-height: 1; }
.mgr-review-star-c.active { color: #f59e0b; }
.mgr-review-rating-label { font-size: 22rpx; color: #f59e0b; font-weight: 600; }
.mgr-review-time { font-size: 22rpx; color: #9ca3af; }
.mgr-review-comment { font-size: 26rpx; color: #374151; line-height: 1.6; display: block; margin-bottom: 12rpx; }
.mgr-review-tags { display: flex; flex-wrap: wrap; gap: 10rpx; }
.mgr-review-tag { font-size: 22rpx; color: #6b7280; background: #f3f4f6; padding: 6rpx 16rpx; border-radius: 8rpx; }
</style>
