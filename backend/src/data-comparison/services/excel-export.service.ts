import { Injectable } from '@nestjs/common'
import type { FilesComparisonResult } from '../interfaces/files-comparison.interface.js'

let XLSX: any
try {
  XLSX = require('xlsx')
} catch (e) {
  console.error('[ExcelExport] xlsx 模块加载失败:', e)
  XLSX = null
}

@Injectable()
export class ExcelExportService {
  exportToExcel(result: FilesComparisonResult): Buffer {
    if (!XLSX) {
      throw new Error('xlsx模块未安装')
    }

    const workbook = XLSX.utils.book_new()

    const sheet1 = this.generateOverviewSheet(result)
    XLSX.utils.book_append_sheet(workbook, sheet1, '对比概览')

    const sheet2 = this.generateGlobalSheet(result)
    XLSX.utils.book_append_sheet(workbook, sheet2, '全局维度对比')

    const sheet3 = this.generateDistributionSheet(result)
    XLSX.utils.book_append_sheet(workbook, sheet3, '文件分布对比')

    const sheet4 = this.generateApplicationSheet(result)
    XLSX.utils.book_append_sheet(workbook, sheet4, '应用维度对比')

    return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' })
  }

  generateFilename(): string {
    const now = new Date()
    const yyyy = now.getFullYear()
    const MM = String(now.getMonth() + 1).padStart(2, '0')
    const dd = String(now.getDate()).padStart(2, '0')
    const HH = String(now.getHours()).padStart(2, '0')
    const mm = String(now.getMinutes()).padStart(2, '0')
    const ss = String(now.getSeconds()).padStart(2, '0')
    return `files_comparison_${yyyy}${MM}${dd}_${HH}${mm}${ss}.xlsx`
  }

  private generateOverviewSheet(result: FilesComparisonResult) {
    const data: any[][] = [
      ['对比ID', result.id],
      ['对比时间', result.createdAt],
      ['基准数据库', result.baselineDb.fileName],
      ['基准文件大小', this.formatBytes(parseInt(result.baselineDb.fileSize, 10))],
      ['基准记录数', result.baselineDb.recordCount],
      ['目标数据库1', result.targetDbs[0].fileName],
    ]

    if (result.targetDbs[1]) {
      data.push(['目标数据库2', result.targetDbs[1].fileName])
    }

    data.push(['', ''])
    data.push(['汇总统计', ''])
    data.push(['总差异数', result.summary.totalDiffs])
    data.push(['高严重度数量', result.summary.highSeverityCount])

    return XLSX.utils.aoa_to_sheet(data)
  }

  private generateGlobalSheet(result: FilesComparisonResult) {
    const metrics = [
      result.globalDimension.totalFiles,
      result.globalDimension.totalSpace,
      result.globalDimension.uidCount,
      result.globalDimension.gidCount,
      result.globalDimension.avgFileSize,
    ]

    const data: any[][] = [
      ['指标名称', '基准值', '目标值', '差异值', '差异百分比', '严重程度'],
    ]

    for (const m of metrics) {
      data.push([
        m.name,
        m.name.includes('空间') || m.name.includes('大小')
          ? this.formatBytes(m.baselineValue)
          : m.baselineValue,
        m.name.includes('空间') || m.name.includes('大小')
          ? this.formatBytes(m.targetValue)
          : m.targetValue,
        m.name.includes('空间') || m.name.includes('大小')
          ? this.formatBytes(m.diffValue)
          : m.diffValue,
        m.diffPercentage === 'N/A' ? 'N/A' : `${m.diffPercentage.toFixed(2)}%`,
        m.severity,
      ])
    }

    return XLSX.utils.aoa_to_sheet(data)
  }

  private generateDistributionSheet(result: FilesComparisonResult) {
    const data: any[][] = []

    data.push(['【文件大小容量分布】'])
    data.push(['区间', '基准数量', '目标数量', '数量差异', '百分比差异'])
    for (const item of result.fileDistribution.sizeDistribution) {
      data.push([
        item.range,
        item.baselineCount,
        item.targetCount,
        item.diffCount,
        item.diffPercentage === 'N/A' ? 'N/A' : `${item.diffPercentage.toFixed(2)}%`,
      ])
    }

    data.push(['', ''])
    data.push(['【碎片化程度对比】'])
    data.push(['指标', '基准库', '目标库', '差异'])
    const frag = result.fileDistribution.fragmentation
    data.push(['碎片化评分', frag.baselineScore.toFixed(4), frag.targetScore.toFixed(4), frag.diff.toFixed(4)])
    data.push(['碎片化等级', frag.baselineLevel, frag.targetLevel, ''])

    data.push(['', ''])
    data.push(['【文件类型数量分布】'])
    data.push(['类型', '基准数量', '目标数量', '数量差异'])
    for (const item of result.fileDistribution.typeCountDistribution) {
      data.push([
        item.type,
        item.baselineCount || 0,
        item.targetCount || 0,
        item.diffCount || 0,
      ])
    }

    data.push(['', ''])
    data.push(['【文件类型空间分布】'])
    data.push(['类型', '基准空间', '目标空间', '空间差异'])
    for (const item of result.fileDistribution.typeSpaceDistribution) {
      data.push([
        item.type,
        this.formatBytes(item.baselineSpace || 0),
        this.formatBytes(item.targetSpace || 0),
        this.formatBytes(item.diffSpace || 0),
      ])
    }

    return XLSX.utils.aoa_to_sheet(data)
  }

  private generateApplicationSheet(result: FilesComparisonResult) {
    const data: any[][] = [
      ['owner', '基准空间占用', '目标空间占用', '差异值', '差异绝对值', '状态'],
    ]

    for (const item of result.applicationDimension.ownerSpaceComparison) {
      data.push([
        item.owner,
        this.formatBytes(item.baselineSpace),
        this.formatBytes(item.targetSpace),
        this.formatBytes(item.diffValue),
        this.formatBytes(item.diffAbsValue),
        item.status,
      ])
    }

    data.push(['', '', '', '', '', ''])
    data.push(['匹配数量', result.applicationDimension.totalMatched])
    data.push(['缺失数量', result.applicationDimension.totalMissing])
    data.push(['新增数量', result.applicationDimension.totalNew])

    return XLSX.utils.aoa_to_sheet(data)
  }

  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(Math.abs(bytes)) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }
}
