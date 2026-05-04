import type { ApplicationDimensionResult, OwnerSpaceItem } from '../interfaces/files-comparison.interface.js'

export class ApplicationDimensionAnalyzer {
  compare(baselineDb: any, targetDb: any): ApplicationDimensionResult {
    const baselineOwners = this.getOwnerSpaceStats(baselineDb)
    const targetOwners = this.getOwnerSpaceStats(targetDb)

    const matchedOwners = this.matchOwners(baselineOwners, targetOwners)
    const sortedOwners = this.sortByDifference(matchedOwners)

    let totalMatched = 0
    let totalMissing = 0
    let totalNew = 0

    for (const owner of sortedOwners) {
      if (owner.status === 'matched') totalMatched++
      else if (owner.status === 'missing') totalMissing++
      else if (owner.status === 'new') totalNew++
    }

    return {
      ownerSpaceComparison: sortedOwners,
      totalMatched,
      totalMissing,
      totalNew,
    }
  }

  private getOwnerSpaceStats(db: any): Map<string, number> {
    const columns = db.prepare('PRAGMA table_info(files)').all() as any[]
    const hasOwner = columns.some(col => col.name === 'owner')
    const hasDiskUsage = columns.some(col => col.name === 'disk_usage')

    if (!hasOwner) {
      return new Map()
    }

    const spaceField = hasDiskUsage ? 'disk_usage' : 'file_size'

    const rows = db.prepare(`
      SELECT 
        owner,
        COALESCE(SUM(${spaceField}), 0) as totalSpace
      FROM files
      WHERE owner IS NOT NULL AND owner != ''
      GROUP BY owner
      ORDER BY totalSpace DESC
    `).all() as any[]

    const distribution = new Map<string, number>()
    for (const row of rows) {
      distribution.set(row.owner, Number(row.totalSpace) || 0)
    }
    return distribution
  }

  private matchOwners(
    baselineOwners: Map<string, number>,
    targetOwners: Map<string, number>
  ): OwnerSpaceItem[] {
    const result: OwnerSpaceItem[] = []

    for (const [owner, baselineSpace] of baselineOwners) {
      const targetSpace = targetOwners.get(owner)
      if (targetSpace !== undefined) {
        const diffValue = targetSpace - baselineSpace
        result.push({
          owner,
          baselineSpace,
          targetSpace,
          diffValue,
          diffAbsValue: Math.abs(diffValue),
          status: 'matched',
        })
      } else {
        result.push({
          owner,
          baselineSpace,
          targetSpace: 0,
          diffValue: -baselineSpace,
          diffAbsValue: baselineSpace,
          status: 'missing',
        })
      }
    }

    for (const [owner, targetSpace] of targetOwners) {
      if (!baselineOwners.has(owner)) {
        result.push({
          owner,
          baselineSpace: 0,
          targetSpace,
          diffValue: targetSpace,
          diffAbsValue: targetSpace,
          status: 'new',
        })
      }
    }

    return result
  }

  private sortByDifference(owners: OwnerSpaceItem[]): OwnerSpaceItem[] {
    const sorted = owners.sort((a, b) => b.diffAbsValue - a.diffAbsValue)

    if (sorted.length <= 30) {
      return sorted
    }

    const displayedOwners = sorted.slice(0, 30)
    const otherOwners = sorted.slice(30)

    if (otherOwners.length > 0) {
      const otherBaselineSpace = otherOwners.reduce((sum, o) => sum + o.baselineSpace, 0)
      const otherTargetSpace = otherOwners.reduce((sum, o) => sum + o.targetSpace, 0)
      const otherDiffValue = otherTargetSpace - otherBaselineSpace

      displayedOwners.push({
        owner: '其他',
        baselineSpace: otherBaselineSpace,
        targetSpace: otherTargetSpace,
        diffValue: otherDiffValue,
        diffAbsValue: Math.abs(otherDiffValue),
        status: 'matched',
      })
    }

    return displayedOwners
  }
}
