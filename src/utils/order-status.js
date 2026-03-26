/**
 * 全局统一订单状态配置
 * 所有端（患者端、护工端、项目经理端、质检端）共用同一套颜色/标签
 */

export const ORDER_STATUS_MAP = {
  PENDING_PAY:                 { label: '待支付',          className: 'status-yellow', borderColor: '#fbbf24', bg: '#fef3c7', color: '#d97706', barColor: '#fbbf24' },
  PENDING_ASSIGN:              { label: '待派单',          className: 'status-orange', borderColor: '#f97316', bg: '#ffedd5', color: '#ea580c', barColor: '#f97316' },
  WAITING_TEAM_ACCEPT:         { label: '待组长确认',      className: 'status-amber',  borderColor: '#f59e0b', bg: '#fef3c7', color: '#d97706', barColor: '#f59e0b' },
  WAITING_NURSE_ACCEPT:        { label: '待接单',          className: 'status-blue',   borderColor: '#3b82f6', bg: '#dbeafe', color: '#2563eb', barColor: '#3b82f6' },
  PENDING_SERVICE:             { label: '待服务',          className: 'status-indigo', borderColor: '#6366f1', bg: '#eef2ff', color: '#4338ca', barColor: '#6366f1' },
  ASSIGNED:                    { label: '已派单',          className: 'status-blue',   borderColor: '#3b82f6', bg: '#dbeafe', color: '#2563eb', barColor: '#3b82f6' },
  IN_SERVICE:                  { label: '服务中',          className: 'status-green',  borderColor: '#22c55e', bg: '#dcfce7', color: '#16a34a', barColor: '#22c55e' },
  COMPLETED:                   { label: '已完成',          className: 'status-teal',   borderColor: '#14b8a6', bg: '#ccfbf1', color: '#0d9488', barColor: '#14b8a6' },
  CANCELLED_USER_UNREFUNDED:   { label: '用户取消(待退款)', className: 'status-red',    borderColor: '#ef4444', bg: '#fee2e2', color: '#dc2626', barColor: '#ef4444' },
  CANCELLED_USER_REFUNDED:     { label: '用户取消(已退款)', className: 'status-purple', borderColor: '#a855f7', bg: '#f3e8ff', color: '#7e22ce', barColor: '#a855f7' },
  CANCELLED_NURSE:             { label: '护工取消',        className: 'status-brown',  borderColor: '#a16207', bg: '#fef3c7', color: '#92400e', barColor: '#a16207' },
  CANCELLED:                   { label: '已取消',          className: 'status-red',    borderColor: '#ef4444', bg: '#fee2e2', color: '#dc2626', barColor: '#ef4444' },
  REFUNDED:                    { label: '已退款',          className: 'status-gray',   borderColor: '#9ca3af', bg: '#f3f4f6', color: '#6b7280', barColor: '#9ca3af' },
}

const DEFAULTS = { label: '未知', className: 'status-gray', borderColor: '#e5e7eb', bg: '#f3f4f6', color: '#6b7280', barColor: '#9ca3af' }

export function getStatusLabel(status) {
  return ORDER_STATUS_MAP[status]?.label || status || DEFAULTS.label
}

export function getStatusClass(status) {
  return ORDER_STATUS_MAP[status]?.className || DEFAULTS.className
}

export function getStatusBorderColor(status) {
  return ORDER_STATUS_MAP[status]?.borderColor || DEFAULTS.borderColor
}

export function getStatusBarColor(status) {
  return ORDER_STATUS_MAP[status]?.barColor || DEFAULTS.barColor
}

/**
 * 返回 { background, color } 可直接绑定 :style
 */
export function getStatusBadgeStyle(status) {
  const s = ORDER_STATUS_MAP[status]
  return s ? { background: s.bg, color: s.color } : { background: DEFAULTS.bg, color: DEFAULTS.color }
}
