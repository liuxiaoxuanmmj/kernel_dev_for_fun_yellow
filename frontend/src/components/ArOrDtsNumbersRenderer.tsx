import React from 'react'

/**
 * DTS 链接基础地址
 * 以 DTS 开头的编号会自动渲染为可点击的外部链接
 */
const DTS_BASE_URL = 'https://dts-szv.clouddragon.huawei.com/DTSPortal/ticket/'

/**
 * AR/DTS 编号列表渲染组件
 * - 空数组显示 "-"
 * - 每个编号独立一行
 * - DTS 开头的编号渲染为外部链接（新窗口打开）
 * - AR 开头的编号渲染为纯文本
 *
 * @param numbers - AR/DTS 编号数组
 */
interface ArOrDtsNumbersRendererProps {
  numbers: string[] | undefined
}

const ArOrDtsNumbersRenderer: React.FC<ArOrDtsNumbersRendererProps> = ({ numbers }) => {
  if (!numbers || numbers.length === 0) {
    return <span>-</span>
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
      {numbers.map((num) => {
        if (num.startsWith('DTS')) {
          return (
            <a
              key={num}
              href={`${DTS_BASE_URL}${num}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: '#2563eb' }}
            >
              {num}
            </a>
          )
        }
        return <span key={num}>{num}</span>
      })}
    </div>
  )
}

export default ArOrDtsNumbersRenderer
