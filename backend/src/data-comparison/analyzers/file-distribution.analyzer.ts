import type {
  FileDistributionResult,
  SizeDistributionItem,
  FragmentationResult,
  TypeDistributionItem,
} from '../interfaces/files-comparison.interface.js'
import { SIZE_RANGES } from '../interfaces/files-comparison.interface.js'

export class FileDistributionAnalyzer {
  compare(baselineDb: any, targetDbs: any[]): FileDistributionResult {
    const sizeDistribution = this.compareSizeDistribution(baselineDb, targetDbs)
    const fragmentation = this.compareFragmentation(baselineDb, targetDbs)
    const typeCountDistribution = this.compareTypeCountDistribution(baselineDb, targetDbs)
    const typeSpaceDistribution = this.compareTypeSpaceDistribution(baselineDb, targetDbs)

    return {
      sizeDistribution,
      fragmentation,
      typeCountDistribution,
      typeSpaceDistribution,
    }
  }

  private compareSizeDistribution(baseline: any, targets: any[]): SizeDistributionItem[] {
    const baselineDistribution = this.getSizeDistribution(baseline)
    const targetDistributions = targets.map(t => this.getSizeDistribution(t))

    const result: SizeDistributionItem[] = []
    for (const range of SIZE_RANGES) {
      const baselineCount = baselineDistribution.get(range.name) || 0
      const targetCounts = targetDistributions.map(d => d.get(range.name) || 0)
      const diffCounts = targetCounts.map(t => t - baselineCount)
      const diffPercentagesArr = targetCounts.map(t => baselineCount !== 0 ? ((t - baselineCount) / baselineCount) * 100 : 'N/A' as const)

      result.push({
        range: range.name,
        baselineCount,
        targetCount: targetCounts[0],
        diffCount: diffCounts[0],
        diffPercentage: diffPercentagesArr[0],
        targetCounts,
        diffCounts,
        diffPercentagesArr,
      })
    }

    return result
  }

  private getSizeDistribution(db: any): Map<string, number> {
    const distribution = new Map<string, number>()
    
    for (const range of SIZE_RANGES) {
      distribution.set(range.name, 0)
    }

    const rows = db.prepare(`SELECT file_size FROM files`).all() as any[]

    for (const row of rows) {
      const size = Number(row.file_size) || 0
      for (const range of SIZE_RANGES) {
        if (size >= range.min && size < range.max) {
          distribution.set(range.name, (distribution.get(range.name) || 0) + 1)
          break
        }
      }
    }

    return distribution
  }

  private compareFragmentation(baseline: any, targets: any[]): FragmentationResult {
    const baselineScore = this.getFragmentationScore(baseline)
    const targetScores = targets.map(t => this.getFragmentationScore(t))
    const diffs = targetScores.map(t => t - baselineScore)

    return {
      baselineScore,
      targetScore: targetScores[0],
      diff: diffs[0],
      baselineLevel: this.getFragmentationLevel(baselineScore),
      targetLevel: this.getFragmentationLevel(targetScores[0]),
      targetScores,
      targetLevels: targetScores.map(s => this.getFragmentationLevel(s)),
      diffs,
    }
  }

  private getFragmentationScore(db: any): number {
    const columns = db.prepare('PRAGMA table_info(files)').all() as any[]
    const hasFragmentationScore = columns.some(col => col.name === 'fragmentation_score')

    if (hasFragmentationScore) {
      const row = db.prepare(`
        SELECT AVG(fragmentation_score) as avgScore FROM files WHERE fragmentation_score IS NOT NULL
      `).get() as any
      return Number(row?.avgScore) || 0
    }

    const fileCountRow = db.prepare('SELECT COUNT(*) as count FROM files').get() as any
    const dirCountRow = db.prepare('SELECT COUNT(DISTINCT file_path) as count FROM files').get() as any

    const fileCount = fileCountRow?.count || 0
    const dirCount = dirCountRow?.count || 0

    if (dirCount === 0) return 0
    return Math.min(fileCount / dirCount / 10, 1)
  }

  private getFragmentationLevel(score: number): string {
    if (score === 0) return '无碎片'
    if (score < 0.3) return '低碎片'
    if (score < 0.6) return '中碎片'
    return '高碎片'
  }

  private compareTypeCountDistribution(baseline: any, targets: any[]): TypeDistributionItem[] {
    const baselineDistribution = this.getTypeCountDistribution(baseline)
    const targetDistributions = targets.map(t => this.getTypeCountDistribution(t))

    const allTypes = new Set<string>()
    for (const key of baselineDistribution.keys()) {
      allTypes.add(key)
    }
    for (const dist of targetDistributions) {
      for (const key of dist.keys()) {
        allTypes.add(key)
      }
    }

    const result: TypeDistributionItem[] = []
    for (const type of allTypes) {
      const baselineCount = baselineDistribution.get(type) || 0
      const targetCounts = targetDistributions.map(d => d.get(type) || 0)
      const diffCounts = targetCounts.map(t => t - baselineCount)

      result.push({
        type,
        baselineCount,
        targetCount: targetCounts[0],
        diffCount: diffCounts[0],
        targetCounts,
        diffCounts,
      })
    }

    result.sort((a, b) => Math.abs(b.diffCount || 0) - Math.abs(a.diffCount || 0))
    return result.slice(0, 15)
  }

  private getTypeCountDistribution(db: any): Map<string, number> {
    const columns = db.prepare('PRAGMA table_info(files)').all() as any[]
    const hasFileType = columns.some(col => col.name === 'file_type')
    const hasFileExtension = columns.some(col => col.name === 'file_extension')

    const typeField = hasFileType ? 'file_type' : (hasFileExtension ? 'file_extension' : null)
    
    if (!typeField) {
      return new Map([['unknown', db.prepare('SELECT COUNT(*) as count FROM files').get().count]])
    }

    const rows = db.prepare(`
      SELECT COALESCE(${typeField}, 'unknown') as type, COUNT(*) as count 
      FROM files 
      GROUP BY ${typeField}
      ORDER BY count DESC
      LIMIT 15
    `).all() as any[]

    const distribution = new Map<string, number>()
    for (const row of rows) {
      distribution.set(row.type, row.count)
    }
    return distribution
  }

  private compareTypeSpaceDistribution(baseline: any, targets: any[]): TypeDistributionItem[] {
    const baselineDistribution = this.getTypeSpaceDistribution(baseline)
    const targetDistributions = targets.map(t => this.getTypeSpaceDistribution(t))

    const allTypes = new Set<string>()
    for (const key of baselineDistribution.keys()) {
      allTypes.add(key)
    }
    for (const dist of targetDistributions) {
      for (const key of dist.keys()) {
        allTypes.add(key)
      }
    }

    const result: TypeDistributionItem[] = []
    for (const type of allTypes) {
      const baselineSpace = baselineDistribution.get(type) || 0
      const targetSpaces = targetDistributions.map(d => d.get(type) || 0)
      const diffSpaces = targetSpaces.map(t => t - baselineSpace)

      result.push({
        type,
        baselineSpace,
        targetSpace: targetSpaces[0],
        diffSpace: diffSpaces[0],
        targetSpaces,
        diffSpaces,
      })
    }

    result.sort((a, b) => Math.abs(b.diffSpace || 0) - Math.abs(a.diffSpace || 0))
    return result.slice(0, 15)
  }

  private getTypeSpaceDistribution(db: any): Map<string, number> {
    const columns = db.prepare('PRAGMA table_info(files)').all() as any[]
    const hasFileType = columns.some(col => col.name === 'file_type')
    const hasFileExtension = columns.some(col => col.name === 'file_extension')

    const typeField = hasFileType ? 'file_type' : (hasFileExtension ? 'file_extension' : null)
    
    if (!typeField) {
      const row = db.prepare('SELECT COALESCE(SUM(file_size), 0) as totalSpace FROM files').get() as any
      return new Map([['unknown', Number(row.totalSpace) || 0]])
    }

    const rows = db.prepare(`
      SELECT 
        COALESCE(${typeField}, 'unknown') as type,
        COALESCE(SUM(file_size), 0) as totalSpace 
      FROM files 
      GROUP BY ${typeField}
      ORDER BY totalSpace DESC
      LIMIT 15
    `).all() as any[]

    const distribution = new Map<string, number>()
    for (const row of rows) {
      distribution.set(row.type, Number(row.totalSpace) || 0)
    }
    return distribution
  }
}
