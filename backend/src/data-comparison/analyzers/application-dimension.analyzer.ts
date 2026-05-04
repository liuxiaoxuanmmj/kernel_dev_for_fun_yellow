import type { ApplicationDimensionResult, OwnerSpaceItem } from '../interfaces/files-comparison.interface.js'

export class ApplicationDimensionAnalyzer {
  compare(baselineDb: any, targetDbs: any[]): ApplicationDimensionResult {
    const baselineOwners = this.getOwnerSpaceStats(baselineDb)
    const targetOwnersArr = targetDbs.map(t => this.getOwnerSpaceStats(t))

    const matchedOwners = this.matchOwnersMulti(baselineOwners, targetOwnersArr)
    const sortedOwners = this.sortByDifferenceMulti(matchedOwners)

    const totalMatchedArr = targetOwnersArr.map(() => 0)
    const totalMissingArr = targetOwnersArr.map(() => 0)
    const totalNewArr = targetOwnersArr.map(() => 0)

    for (const owner of sortedOwners) {
      for (let i = 0; i < targetOwnersArr.length; i++) {
        const status = owner.statuses![i]
        if (status === 'matched') totalMatchedArr[i]++
        else if (status === 'missing') totalMissingArr[i]++
        else if (status === 'new') totalNewArr[i]++
      }
    }

    return {
      ownerSpaceComparison: sortedOwners,
      totalMatched: totalMatchedArr[0],
      totalMissing: totalMissingArr[0],
      totalNew: totalNewArr[0],
      totalMatchedArr,
      totalMissingArr,
      totalNewArr,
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

  private matchOwnersMulti(
    baselineOwners: Map<string, number>,
    targetOwnersArr: Map<string, number>[]
  ): OwnerSpaceItem[] {
    const result: OwnerSpaceItem[] = []
    const allOwners = new Set<string>()

    for (const owner of baselineOwners.keys()) {
      allOwners.add(owner)
    }
    for (const targetOwners of targetOwnersArr) {
      for (const owner of targetOwners.keys()) {
        allOwners.add(owner)
      }
    }

    for (const owner of allOwners) {
      const baselineSpace = baselineOwners.get(owner) || 0
      const targetSpaces = targetOwnersArr.map(t => t.get(owner) || 0)
      const diffValues = targetSpaces.map(t => t - baselineSpace)
      const diffAbsValues = diffValues.map(d => Math.abs(d))
      const statuses: ('matched' | 'missing' | 'new')[] = targetOwnersArr.map((t, i) => {
        const inBaseline = baselineOwners.has(owner)
        const inTarget = t.has(owner)
        if (inBaseline && inTarget) return 'matched'
        if (inBaseline && !inTarget) return 'missing'
        return 'new'
      })

      result.push({
        owner,
        baselineSpace,
        targetSpace: targetSpaces[0],
        diffValue: diffValues[0],
        diffAbsValue: diffAbsValues[0],
        status: statuses[0],
        targetSpaces,
        diffValues,
        diffAbsValues,
        statuses,
      })
    }

    return result
  }

  private sortByDifferenceMulti(owners: OwnerSpaceItem[]): OwnerSpaceItem[] {
    const sorted = owners.sort((a, b) => {
      const maxDiffA = Math.max(...(a.diffAbsValues || [a.diffAbsValue]))
      const maxDiffB = Math.max(...(b.diffAbsValues || [b.diffAbsValue]))
      return maxDiffB - maxDiffA
    })

    if (sorted.length <= 30) {
      return sorted
    }

    const displayedOwners = sorted.slice(0, 30)
    const otherOwners = sorted.slice(30)

    if (otherOwners.length > 0) {
      const otherBaselineSpace = otherOwners.reduce((sum, o) => sum + o.baselineSpace, 0)
      const otherTargetSpaces = otherOwners[0].targetSpaces!.map((_, i) =>
        otherOwners.reduce((sum, o) => sum + (o.targetSpaces?.[i] || 0), 0)
      )
      const otherDiffValues = otherTargetSpaces.map(t => t - otherBaselineSpace)
      const otherDiffAbsValues = otherDiffValues.map(d => Math.abs(d))

      displayedOwners.push({
        owner: '其他',
        baselineSpace: otherBaselineSpace,
        targetSpace: otherTargetSpaces[0],
        diffValue: otherDiffValues[0],
        diffAbsValue: otherDiffAbsValues[0],
        status: 'matched',
        targetSpaces: otherTargetSpaces,
        diffValues: otherDiffValues,
        diffAbsValues: otherDiffAbsValues,
        statuses: otherOwners[0].statuses!,
      })
    }

    return displayedOwners
  }
}
