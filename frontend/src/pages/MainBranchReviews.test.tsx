jest.unmock('dayjs')

import { buildMainBranchReviewExportRows } from './mainBranchReviews.utils'
import * as fs from 'fs'
import * as path from 'path'

describe('MainBranchReviews Export', () => {
  describe('buildMainBranchReviewExportRows', () => {
    it('应正确组装基础数据', () => {
      const data = [
        {
          id: '1',
          reviewTime: '2026-04-15T10:00:00Z',
          content: '评审通过',
          MRRecord: {
            arOrDtsNumbers: ['AR000001'],
            description: '修复内存泄漏',
            mrUrl: 'https://example.com/mr/1',
            User: { username: '张三', id: 'USER001' },
          },
        },
      ] as any

      const result = buildMainBranchReviewExportRows(data)

      expect(result[0]).toEqual(['IDx', '问题单', '修改描述', 'MR链接', '责任人', '模块', '评审记录'])
      expect(result[1]).toEqual([
        1,
        'AR000001',
        '修复内存泄漏',
        'https://example.com/mr/1',
        '张三 USER001',
        '',
        '20260415：评审通过',
      ])
    })

    it('多个问题单应使用换行符拼接', () => {
      const data = [
        {
          id: '2',
          reviewTime: null,
          content: '',
          MRRecord: {
            arOrDtsNumbers: ['AR000002', 'DTS000003'],
            description: '优化性能',
            mrUrl: '',
            createdBy: 'legacy-user',
          },
        },
      ] as any

      const result = buildMainBranchReviewExportRows(data)

      expect(result[1][1]).toBe('AR000002\nDTS000003')
    })

    it('无问题单时应显示“待提”', () => {
      const data = [
        {
          id: '3',
          reviewTime: '2026-04-10T00:00:00Z',
          content: '',
          MRRecord: {
            description: '描述',
            mrUrl: '',
            User: { username: '李四', id: 'USER002' },
          },
        },
      ] as any

      const result = buildMainBranchReviewExportRows(data)

      expect(result[1][1]).toBe('待提')
    })

    it('无 User 时应回退到 createdBy', () => {
      const data = [
        {
          id: '4',
          reviewTime: null,
          content: '',
          MRRecord: {
            description: '',
            mrUrl: '',
            createdBy: 'system',
          },
        },
      ] as any

      const result = buildMainBranchReviewExportRows(data)

      expect(result[1][4]).toBe('system')
    })

    it('空数据时应只返回表头', () => {
      const result = buildMainBranchReviewExportRows([])

      expect(result).toHaveLength(1)
      expect(result[0]).toEqual(['IDx', '问题单', '修改描述', 'MR链接', '责任人', '模块', '评审记录'])
    })
  })

  describe('页面导出功能存在性', () => {
    it('源码中应包含导出按钮文本和 DownloadOutlined 引用', () => {
      const filePath = path.join(__dirname, 'MainBranchReviews.tsx')
      const source = fs.readFileSync(filePath, 'utf-8')

      expect(source).toContain('导出 Excel')
      expect(source).toContain('DownloadOutlined')
      expect(source).toContain('handleExportExcel')
    })
  })
})
