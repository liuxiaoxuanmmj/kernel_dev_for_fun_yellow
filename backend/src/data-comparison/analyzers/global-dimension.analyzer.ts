import type { GlobalDimensionResult, GlobalMetric } from '../interfaces/files-comparison.interface.js'

export class GlobalDimensionAnalyzer {
  compare(
    baselineDb: any,
    targetDbs: any[],
    baselineLabel: string,
    targetLabels: string[]
  ): GlobalDimensionResult {
    const totalFiles = this.compareTotalFiles(baselineDb, targetDbs, baselineLabel, targetLabels)
    const totalSpace = this.compareTotalSpace(baselineDb, targetDbs, baselineLabel, targetLabels)
    const uidCount = this.compareUidCount(baselineDb, targetDbs, baselineLabel, targetLabels)
    const gidCount = this.compareGidCount(baselineDb, targetDbs, baselineLabel, targetLabels)
    const avgFileSize = this.compareAvgFileSize(baselineDb, targetDbs, totalFiles, totalSpace, baselineLabel, targetLabels)

    return {
      totalFiles,
      totalSpace,
      uidCount,
      gidCount,
      avgFileSize,
    }
  }

  private compareTotalFiles(
    baseline: any,
    targets: any[],
    baselineLabel: string,
    targetLabels: string[]
  ): GlobalMetric {
    const baselineValue = baseline.prepare('SELECT COUNT(*) as count FROM files').get().count
    const targetValues = targets.map(t => t.prepare('SELECT COUNT(*) as count FROM files').get().count)
    return this.calculateMultiDiff('文件总数', baselineValue, targetValues, baselineLabel, targetLabels)
  }

  private compareTotalSpace(
    baseline: any,
    targets: any[],
    baselineLabel: string,
    targetLabels: string[]
  ): GlobalMetric {
    const baselineRow = baseline.prepare(`
      SELECT COALESCE(SUM(file_size), 0) as totalSpace FROM files
    `).get()
    const baselineValue = Number(baselineRow.totalSpace) || 0

    const targetValues = targets.map(t => {
      const row = t.prepare(`SELECT COALESCE(SUM(file_size), 0) as totalSpace FROM files`).get()
      return Number(row.totalSpace) || 0
    })

    return this.calculateMultiDiff('总空间占用', baselineValue, targetValues, baselineLabel, targetLabels)
  }

  private compareUidCount(
    baseline: any,
    targets: any[],
    baselineLabel: string,
    targetLabels: string[]
  ): GlobalMetric {
    const baselineColumns = baseline.prepare('PRAGMA table_info(files)').all() as any[]
    const hasBaselineUid = baselineColumns.some(col => col.name === 'uid')

    if (!hasBaselineUid) {
      return {
        name: 'uid数量',
        baselineValue: 0,
        targetValue: 0,
        diffValue: 0,
        diffPercentage: 'N/A',
        severity: 'low',
        targetValues: targets.map(() => 0),
        diffValues: targets.map(() => 0),
        diffPercentages: targets.map(() => 'N/A' as const),
        severities: targets.map(() => 'low' as const),
        baselineLabel,
        targetLabels,
      }
    }

    const baselineValue = baseline.prepare(`
      SELECT COUNT(DISTINCT uid) as count FROM files WHERE uid IS NOT NULL
    `).get().count

    const targetValues: number[] = []
    for (const target of targets) {
      const targetColumns = target.prepare('PRAGMA table_info(files)').all() as any[]
      const hasTargetUid = targetColumns.some(col => col.name === 'uid')
      if (hasTargetUid) {
        const count = target.prepare(`SELECT COUNT(DISTINCT uid) as count FROM files WHERE uid IS NOT NULL`).get().count
        targetValues.push(count)
      } else {
        targetValues.push(0)
      }
    }

    return this.calculateMultiDiff('uid数量', baselineValue, targetValues, baselineLabel, targetLabels)
  }

  private compareGidCount(
    baseline: any,
    targets: any[],
    baselineLabel: string,
    targetLabels: string[]
  ): GlobalMetric {
    const baselineColumns = baseline.prepare('PRAGMA table_info(files)').all() as any[]
    const hasBaselineGid = baselineColumns.some(col => col.name === 'gid')

    if (!hasBaselineGid) {
      return {
        name: 'gid数量',
        baselineValue: 0,
        targetValue: 0,
        diffValue: 0,
        diffPercentage: 'N/A',
        severity: 'low',
        targetValues: targets.map(() => 0),
        diffValues: targets.map(() => 0),
        diffPercentages: targets.map(() => 'N/A' as const),
        severities: targets.map(() => 'low' as const),
        baselineLabel,
        targetLabels,
      }
    }

    const baselineValue = baseline.prepare(`
      SELECT COUNT(DISTINCT gid) as count FROM files WHERE gid IS NOT NULL
    `).get().count

    const targetValues: number[] = []
    for (const target of targets) {
      const targetColumns = target.prepare('PRAGMA table_info(files)').all() as any[]
      const hasTargetGid = targetColumns.some(col => col.name === 'gid')
      if (hasTargetGid) {
        const count = target.prepare(`SELECT COUNT(DISTINCT gid) as count FROM files WHERE gid IS NOT NULL`).get().count
        targetValues.push(count)
      } else {
        targetValues.push(0)
      }
    }

    return this.calculateMultiDiff('gid数量', baselineValue, targetValues, baselineLabel, targetLabels)
  }

  private compareAvgFileSize(
    baseline: any,
    targets: any[],
    totalFilesMetric: GlobalMetric,
    totalSpaceMetric: GlobalMetric,
    baselineLabel: string,
    targetLabels: string[]
  ): GlobalMetric {
    const baselineValue = totalFilesMetric.baselineValue > 0
      ? totalSpaceMetric.baselineValue / totalFilesMetric.baselineValue
      : 0

    const targetValues = totalFilesMetric.targetValues!.map((fileCount, i) => {
      return fileCount > 0 ? totalSpaceMetric.targetValues![i] / fileCount : 0
    })

    return this.calculateMultiDiff('平均文件大小', baselineValue, targetValues, baselineLabel, targetLabels)
  }

  private calculateMultiDiff(
    name: string,
    baseline: number,
    targetValues: number[],
    baselineLabel: string,
    targetLabels: string[]
  ): GlobalMetric {
    const diffValues = targetValues.map(t => t - baseline)
    const diffPercentages = targetValues.map(t => baseline !== 0 ? ((t - baseline) / baseline) * 100 : 'N/A' as const)
    const severities = diffPercentages.map(p => this.getSeverity(p))

    return {
      name,
      baselineValue: baseline,
      targetValue: targetValues[0],
      diffValue: diffValues[0],
      diffPercentage: diffPercentages[0],
      severity: severities[0],
      targetValues,
      diffValues,
      diffPercentages,
      severities,
      baselineLabel,
      targetLabels,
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
