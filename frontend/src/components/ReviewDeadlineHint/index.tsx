import { useState } from 'react'
import { Tag } from 'antd'
import { ClockCircleOutlined, CloseCircleOutlined } from '@ant-design/icons'
import './ReviewDeadlineHint.css'

/**
 * 评审截止时间提示组件
 *
 * 在页面头部显示醒目的主干评审截止时间提示（下午6点）。
 * 支持用户手动关闭，关闭后仅在当前页面隐藏，刷新页面会重新显示。
 *
 * @returns 提示标签或 null（已关闭时）
 */
export default function ReviewDeadlineHint() {
  // 控制提示的显示/隐藏状态，默认显示
  const [visible, setVisible] = useState(true)

  // 未满足显示条件时不渲染任何内容，避免占用 DOM 空间
  if (!visible) {
    return null
  }

  /**
   * 处理关闭事件
   * 仅将当前组件状态设为隐藏，不涉及持久化存储，刷新页面后会重新显示
   */
  const handleClose = () => {
    setVisible(false)
  }

  return (
    <Tag
      // 使用时钟图标，语义明确
      icon={<ClockCircleOutlined />}
      // 自定义关闭图标，与暖色主题保持一致
      closeIcon={<CloseCircleOutlined />}
      // 点击关闭图标时触发关闭逻辑
      onClose={handleClose}
      // 应用自定义样式类
      className="review-deadline-hint"
    >
      主干评审截止时间为下午6点以免影响版本制作
    </Tag>
  )
}
