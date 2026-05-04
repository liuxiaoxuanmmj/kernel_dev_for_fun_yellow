import type { GlobalDimensionResult, GlobalMetric } from '../interfaces/files-comparison.interface.js'

export class GlobalDimensionAnalyzer {
  compare(baselineDb: any, targetDb: any): GlobalDimensionResult {
    const totalFiles = this.compareTotalFiles(baselineDb, targetDb)
    const totalSpace = this.compareTotalSpace(baselineDb, targetDb)
    const uidCount = this.compareUidCount(baselineDb, targetDb)
    const gidCount = this.compareGidCount(baselineDb, targetDb)
    const avgFileSize = this.compareAvgFileSize(baselineDb, targetDb, totalFiles, totalSpace)

    return {
      totalFiles,
      totalSpace,
      uidCount,
      gidCount,
      avgFileSize,
    }
  }

  private compareTotalFiles(baseline: any, target: any): GlobalMetric {
    const baselineValue = baseline.prepare('SELECT COUNT(*) as count FROM files').get().count
    const targetValue = target.prepare('SELECT COUNT(*) as count FROM files').get().count
    return this.calculateDiff('文件总数', baselineValue, targetValue)
  }

  private compareTotalSpace(baseline: any, target: any): GlobalMetric {
    const baselineRow = baseline.prepare(`
      SELECT COALESCE(SUM(file_size), 0) as totalSpace FROM files
    `).get()
    const targetRow = target.prepare(`
      SELECT COALESCE(SUM(file_size), 0) as totalSpace FROM files
    `).get()
    
    const baselineValue = Number(baselineRow.totalSpace) || 0
    const targetValue = Number(targetRow.totalSpace) || 0
    return this.calculateDiff('总空间占用', baselineValue, targetValue)
  }

  private compareUidCount(baseline: any, target: any): GlobalMetric {
    const baselineColumns = baseline.prepare('PRAGMA table_info(files)').all() as any[]
    const targetColumns = target.prepare('PRAGMA table_info(files)').all() as any[]
    
    const hasBaselineUid = baselineColumns.some(col => col.name === 'uid')
    const hasTargetUid = targetColumns.some(col => col.name === 'uid')
    
    if (!hasBaselineUid || !hasTargetUid) {
      return {
        name: 'uid数量',
        baselineValue: 0,
        targetValue: 0,
        diffValue: 0,
        diffPercentage: 'N/A',
        severity: 'low',
      }
    }

    const baselineValue = baseline.prepare(`
      SELECT COUNT(DISTINCT uid) as count FROM files WHERE uid IS NOT NULL
    `).get().count
    const targetValue = target.prepare(`
      SELECT COUNT(DISTINCT uid) as count FROM files WHERE uid IS NOT NULL
    `).get().count
    return this.calculateDiff('uid数量', baselineValue, targetValue)
  }

  private compareGidCount(baseline: any, target: any): GlobalMetric {
    const baselineColumns = baseline.prepare('PRAGMA table_info(files)').all() as any[]
    const targetColumns = target.prepare('PRAGMA table_info(files)').all() as any[]
    
    const hasBaselineGid = baselineColumns.some(col => col.name === 'gid')
    const hasTargetGid = targetColumns.some(col => col.name === 'gid')
    
    if (!hasBaselineGid || !hasTargetGid) {
      return {
        name: 'gid数量',
        baselineValue: 0,
        targetValue: 0,
        diffValue: 0,
        diffPercentage: 'N/A',
        severity: 'low',
      }
    }

    const baselineValue = baseline.prepare(`
      SELECT COUNT(DISTINCT gid) as count FROM files WHERE gid IS NOT NULL
    `).get().count
    const targetValue = target.prepare(`
      SELECT COUNT(DISTINCT gid) as count FROM files WHERE gid IS NOT NULL
    `).get().count
    return this.calculateDiff('gid数量', baselineValue, targetValue)
  }

  private compareAvgFileSize(
    baseline: any,
    target: any,
    totalFilesMetric: GlobalMetric,
    totalSpaceMetric: GlobalMetric
  ): GlobalMetric {
    const baselineValue = totalFilesMetric.baselineValue > 0
      ? totalSpaceMetric.baselineValue / totalFilesMetric.baselineValue
      : 0
    const targetValue = totalFilesMetric.targetValue > 0
      ? totalSpaceMetric.targetValue / totalFilesMetric.targetValue
      : 0
    return this.calculateDiff('平均文件大小', baselineValue, targetValue)
  }

  private calculateDiff(name: string, baseline: number, target: number): GlobalMetric {
    const diffValue = target - baseline
    const diffPercentage = baseline !== 0 ? (diffValue / baseline) * 100 : 'N/A'
    const severity = this.getSeverity(diffPercentage)

    return {
      name,
      baselineValue: baseline,
      targetValue: target,
      diffValue,
      diffPercentage,
      severity,
    }
  }

  private getSeverity(diffPercentage: number | 'N/A'): 'low' | 'medium' | 'high' {
    if (diffPercentage === 'N/A') return 'low'
    const absPercentage = Math.abs(diffPercentage)
    if (absPercentage >= 30) return 'high'
    if (absPercentage >= 10) return 'medium'
    return 'low'
  }
}
