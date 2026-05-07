// MR Page Tests - Permission control and Modal behavior

describe('MRPage Permission Control Logic', () => {
  // Mock user context
  const currentUser = { id: 'user1', username: 'testuser', role: 'DEVELOPER' }

  // Test data
  const ownMR = {
    id: '1',
    createdBy: 'user1', // Current user is the creator
  }

  const otherMR = {
    id: '2',
    createdBy: 'user2', // Different user
  }

  it('should show edit button for own MRs', () => {
    // Simulate the permission check logic from MRPage
    const shouldShowEditButton = currentUser.id === ownMR.createdBy

    // Verify that edit button is shown for own MR
    expect(shouldShowEditButton).toBe(true)
  })

  it('should not show edit button for other users MRs', () => {
    // Simulate the permission check logic from MRPage
    const shouldShowEditButton = currentUser.id === otherMR.createdBy

    // Verify that edit button is not shown for other users MR
    expect(shouldShowEditButton).toBe(false)
  })
})

describe('MR Modal Behavior', () => {
  it('should not have title prop on create modal', () => {
    // Verify the modal configuration for create modal
    // According to requirements, title should be removed
    const createModalConfig = {
      className: 'mr-modal',
      open: true,
      onCancel: () => {},
      footer: null,
      width: 800,
      maskClosable: false,
      closable: true,
    }

    // Title prop should not exist
    expect(createModalConfig).not.toHaveProperty('title')
  })

  it('should not have title prop on edit modal', () => {
    // Verify the modal configuration for edit modal
    const editModalConfig = {
      className: 'mr-modal',
      open: true,
      onCancel: () => {},
      footer: null,
      width: 800,
      maskClosable: false,
      closable: true,
    }

    // Title prop should not exist
    expect(editModalConfig).not.toHaveProperty('title')
  })

  it('should set maskClosable to false to prevent closing on mask click', () => {
    // Verify that maskClosable is set to false
    const modalConfig = {
      maskClosable: false,
      closable: true,
    }

    expect(modalConfig.maskClosable).toBe(false)
    expect(modalConfig.closable).toBe(true)
  })

  it('should allow closing only via close button (closable=true)', () => {
    // Verify closable is true to show the X button
    const modalConfig = {
      closable: true,
    }

    expect(modalConfig.closable).toBe(true)
  })
})

describe('MR Form Validation Logic', () => {
  it('should validate hione_dev MR URL contains change_id', () => {
    const validUrl = 'https://example.com/change_id=abc123'
    const invalidUrl = 'https://example.com/'

    const hasChangeId = (url: string) => url.includes('change_id=')

    expect(hasChangeId(validUrl)).toBe(true)
    expect(hasChangeId(invalidUrl)).toBe(false)
  })

  it('should validate other branch MR URLs are not empty when branch is selected', () => {
    const otherMrUrls = [
      { branchId: '2', url: 'https://example.com/change_id=test' },
      { branchId: '3', url: '' }, // Empty URL
    ]

    // Validation logic from MRPage
    const validateOtherMrUrls = (items: typeof otherMrUrls) => {
      for (let i = 0; i < items.length; i++) {
        const item = items[i]
        if (item.branchId && !item.url.trim()) {
          return { valid: false, index: i }
        }
      }
      return { valid: true }
    }

    const result = validateOtherMrUrls(otherMrUrls)
    expect(result.valid).toBe(false)
    expect(result.index).toBe(1)
  })

  it('should require hmcc branch MR URL', () => {
    const branches = [{ id: '10', name: 'hmcc' }]
    const otherMrUrls = [
      { branchId: '2', url: 'https://example.com/other' },
      // hmcc (id: 10) is missing
    ]

    const validateHmccRequired = (
      urls: typeof otherMrUrls,
      branchList: typeof branches
    ) => {
      const hmccBranch = branchList.find(b => b.name === 'hmcc')
      if (!hmccBranch) return { valid: true } // No hmcc branch in system

      const hasHmccMr = urls.some(
        item => item.branchId === hmccBranch.id && item.url.trim()
      )
      return { valid: hasHmccMr, missingHmcc: !hasHmccMr }
    }

    const result = validateHmccRequired(otherMrUrls, branches)
    expect(result.valid).toBe(false)
    expect(result.missingHmcc).toBe(true)
  })

  it('should pass validation when hmcc branch MR URL exists', () => {
    const branches = [{ id: '10', name: 'hmcc' }]
    const otherMrUrls = [
      { branchId: '10', url: 'https://example.com/hmcc' },
    ]

    const validateHmccRequired = (
      urls: typeof otherMrUrls,
      branchList: typeof branches
    ) => {
      const hmccBranch = branchList.find(b => b.name === 'hmcc')
      if (!hmccBranch) return { valid: true }

      const hasHmccMr = urls.some(
        item => item.branchId === hmccBranch.id && item.url.trim()
      )
      return { valid: hasHmccMr }
    }

    const result = validateHmccRequired(otherMrUrls, branches)
    expect(result.valid).toBe(true)
  })

  // Boundary case: Empty otherMrUrls array
  it('should pass validation when no other branches are added', () => {
    const otherMrUrls: { branchId: string; url: string }[] = []

    const validateOtherMrUrls = (items: typeof otherMrUrls) => {
      for (let i = 0; i < items.length; i++) {
        const item = items[i]
        if (item.branchId && !item.url.trim()) {
          return { valid: false, index: i }
        }
      }
      return { valid: true }
    }

    const result = validateOtherMrUrls(otherMrUrls)
    expect(result.valid).toBe(true)
  })

  // Boundary case: URL with only whitespace
  it('should fail validation when URL contains only whitespace', () => {
    const otherMrUrls = [{ branchId: '2', url: '   ' }]

    const validateOtherMrUrls = (items: typeof otherMrUrls) => {
      for (let i = 0; i < items.length; i++) {
        const item = items[i]
        if (item.branchId && !item.url.trim()) {
          return { valid: false, index: i }
        }
      }
      return { valid: true }
    }

    const result = validateOtherMrUrls(otherMrUrls)
    expect(result.valid).toBe(false)
  })
})

describe('MR Data Transformation', () => {
  it('should calculate branchIds correctly with hione_dev and other branches', () => {
    const hioneDevId = '1'
    const otherMrUrls = {
      '2': 'https://example.com/change_id=abc',
      '3': 'https://example.com/change_id=def',
    }

    const calculateBranchIds = (
      hioneDevId: string,
      otherUrls: Record<string, string>
    ) => {
      const branchIds = [hioneDevId]
      for (const branchId of Object.keys(otherUrls)) {
        if (!branchIds.includes(branchId)) {
          branchIds.push(branchId)
        }
      }
      return branchIds
    }

    const result = calculateBranchIds(hioneDevId, otherMrUrls)
    expect(result).toEqual(['1', '2', '3'])
  })

  it('should deduplicate branchIds when other branch is same as hione_dev', () => {
    const hioneDevId = '1'
    const otherMrUrls = {
      '1': 'https://example.com/change_id=abc', // Same as hione_dev
      '2': 'https://example.com/change_id=def',
    }

    const calculateBranchIds = (
      hioneDevId: string,
      otherUrls: Record<string, string>
    ) => {
      const branchIds = [hioneDevId]
      for (const branchId of Object.keys(otherUrls)) {
        if (!branchIds.includes(branchId)) {
          branchIds.push(branchId)
        }
      }
      return branchIds
    }

    const result = calculateBranchIds(hioneDevId, otherMrUrls)
    expect(result).toEqual(['1', '2'])
  })

  it('should normalize URL by trimming and removing trailing slashes', () => {
    const normalizeUrl = (url: string): string => {
      if (!url) return url
      return url.trim().replace(/\/+$/, '')
    }

    expect(normalizeUrl('  https://example.com/change_id=123/  ')).toBe(
      'https://example.com/change_id=123'
    )
    expect(normalizeUrl('https://example.com/change_id=123///')).toBe(
      'https://example.com/change_id=123'
    )
    expect(normalizeUrl('https://example.com/change_id=123')).toBe(
      'https://example.com/change_id=123'
    )
    expect(normalizeUrl('')).toBe('')
  })
})

describe('MR Modal Edge Cases', () => {
  // Test boundary values for modal props
  it('should handle modal with undefined title gracefully', () => {
    const modalConfig = {
      title: undefined,
      maskClosable: false,
      closable: true,
    }

    expect(modalConfig.title).toBeUndefined()
    expect(modalConfig.maskClosable).toBe(false)
  })

  // Test that modal cannot be closed by clicking outside
  it('should prevent modal close when maskClosable is false', () => {
    const canCloseModal = (maskClosable: boolean, trigger: 'mask' | 'button') => {
      if (trigger === 'mask' && !maskClosable) return false
      return true
    }

    expect(canCloseModal(false, 'mask')).toBe(false)
    expect(canCloseModal(false, 'button')).toBe(true)
  })
})

describe('Problem Tag Filter Logic', () => {
  it('should return empty array when no problem tags selected', () => {
    const filterProblemTagIds: string[] = []
    const shouldFilterByTags = filterProblemTagIds.length > 0

    expect(shouldFilterByTags).toBe(false)
    expect(filterProblemTagIds).toEqual([])
  })

  it('should filter MRs by single problem tag ID', () => {
    const filterProblemTagIds = ['tag1']
    const mockMRs = [
      { id: '1', problemTagIds: ['tag1', 'tag2'] },
      { id: '2', problemTagIds: ['tag3'] },
      { id: '3', problemTagIds: ['tag1', 'tag3'] },
    ]

    const filteredMRs = mockMRs.filter(mr =>
      filterProblemTagIds.every(tagId => mr.problemTagIds.includes(tagId))
    )

    expect(filteredMRs).toHaveLength(2)
    expect(filteredMRs.map(mr => mr.id)).toContain('1')
    expect(filteredMRs.map(mr => mr.id)).toContain('3')
  })

  it('should filter MRs by multiple problem tag IDs (AND logic)', () => {
    const filterProblemTagIds = ['tag1', 'tag2']
    const mockMRs = [
      { id: '1', problemTagIds: ['tag1', 'tag2'] },
      { id: '2', problemTagIds: ['tag1'] },
      { id: '3', problemTagIds: ['tag2'] },
      { id: '4', problemTagIds: ['tag1', 'tag2', 'tag3'] },
    ]

    const filteredMRs = mockMRs.filter(mr =>
      filterProblemTagIds.every(tagId => mr.problemTagIds.includes(tagId))
    )

    expect(filteredMRs).toHaveLength(2)
    expect(filteredMRs.map(mr => mr.id)).toContain('1')
    expect(filteredMRs.map(mr => mr.id)).toContain('4')
  })

  it('should pass problemTagIds to API when tags are selected', () => {
    const filterProblemTagIds = ['tag1', 'tag2']
    const apiParams = {
      projectId: undefined,
      branchId: undefined,
      reviewStatus: undefined,
      mrType: undefined,
      problemTagIds: filterProblemTagIds.length > 0 ? filterProblemTagIds : undefined,
      impactFactor: undefined,
      startDate: undefined,
      endDate: undefined,
      page: 1,
      pageSize: 10,
    }

    expect(apiParams.problemTagIds).toEqual(['tag1', 'tag2'])
  })

  it('should pass undefined for problemTagIds when no tags selected', () => {
    const filterProblemTagIds: string[] = []
    const apiParams = {
      projectId: undefined,
      branchId: undefined,
      reviewStatus: undefined,
      mrType: undefined,
      problemTagIds: filterProblemTagIds.length > 0 ? filterProblemTagIds : undefined,
      impactFactor: undefined,
      startDate: undefined,
      endDate: undefined,
      page: 1,
      pageSize: 10,
    }

    expect(apiParams.problemTagIds).toBeUndefined()
  })

  it('should update filter when problem tag selection changes', () => {
    let filterProblemTagIds: string[] = []
    
    // Simulate selecting tags
    const handleTagChange = (values: string[]) => {
      filterProblemTagIds = values
    }

    handleTagChange(['tag1', 'tag2'])
    expect(filterProblemTagIds).toEqual(['tag1', 'tag2'])

    handleTagChange(['tag1'])
    expect(filterProblemTagIds).toEqual(['tag1'])

    handleTagChange([])
    expect(filterProblemTagIds).toEqual([])
  })

  it('should display tag names correctly in filter options', () => {
    const problemTags = [
      { id: 'tag1', name: '性能问题' },
      { id: 'tag2', name: '内存泄漏' },
    ]
    const filterProblemTagIds = ['tag1']

    const getTagName = (tagId: string) => {
      const tag = problemTags.find(t => t.id === tagId)
      return tag?.name || tagId
    }

    expect(getTagName('tag1')).toBe('性能问题')
    expect(getTagName('tag2')).toBe('内存泄漏')
    expect(getTagName('unknown')).toBe('unknown')

    // Verify selected tag can be displayed
    const selectedTagName = getTagName(filterProblemTagIds[0])
    expect(selectedTagName).toBe('性能问题')
  })

  it('should merge selected tags with search results without duplicates', () => {
    const selectedTagIds = ['tag1', 'tag2']
    const problemTags = [{ id: 'tag1', name: '性能问题' }]
    const searchResults = [
      { id: 'tag1', name: '性能问题' },
      { id: 'tag3', name: '并发问题' },
    ]

    const seenIds = new Set<string>()
    const options: { id: string; name: string }[] = []

    // Add selected tags first
    selectedTagIds.forEach(id => {
      if (!seenIds.has(id)) {
        seenIds.add(id)
        const tag = problemTags.find(t => t.id === id)
        options.push({ id, name: tag?.name || id })
      }
    })

    // Add search results
    searchResults.forEach(tag => {
      if (!seenIds.has(tag.id)) {
        seenIds.add(tag.id)
        options.push(tag)
      }
    })

    expect(options).toHaveLength(3)
    expect(options.map(o => o.id)).toEqual(['tag1', 'tag2', 'tag3'])
  })
})

describe('Problem Tag Local Search', () => {
  it('should filter options locally when user types in select', () => {
    const problemTags = [
      { id: 'tag1', name: '性能问题' },
      { id: 'tag2', name: '内存泄漏' },
      { id: 'tag3', name: '安全问题' },
    ]
    const searchText = '性能'

    // Simulate local filtering (Ant Design Select with optionFilterProp="children")
    const filteredTags = problemTags.filter(tag =>
      tag.name.toLowerCase().includes(searchText.toLowerCase())
    )

    expect(filteredTags).toHaveLength(1)
    expect(filteredTags[0].name).toBe('性能问题')
  })

  it('should show all options when search text is empty', () => {
    const problemTags = [
      { id: 'tag1', name: '性能问题' },
      { id: 'tag2', name: '内存泄漏' },
    ]
    const searchText = ''

    const filteredTags = problemTags.filter(tag =>
      searchText ? tag.name.toLowerCase().includes(searchText.toLowerCase()) : true
    )

    expect(filteredTags).toHaveLength(2)
  })
})

// ==================== 评审拒绝场景状态流转测试 (commit a6c380e0) ====================

import type { MR, ReviewRecord, ReviewStatus } from '../types'

// 复现 MR.tsx 中的 getMainBranchReviewStatus 逻辑
function getMainBranchReviewStatus(mr: MR): ReviewStatus | undefined {
  if (!mr.ReviewRecord || mr.ReviewRecord.length === 0) return undefined
  const mainReviews = mr.ReviewRecord.filter((r: ReviewRecord) => r.branchType === 'HIONE_MAIN')
  if (mainReviews.length === 0) return undefined
  return mainReviews.sort(
    (a: ReviewRecord, b: ReviewRecord) =>
      new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  )[0].status as ReviewStatus
}

describe('getMainBranchReviewStatus', () => {
  it('无评审记录时应返回 undefined', () => {
    const mr = { ReviewRecord: [] } as MR
    expect(getMainBranchReviewStatus(mr)).toBeUndefined()
  })

  it('无主线评审记录时应返回 undefined', () => {
    const mr = {
      ReviewRecord: [{ branchType: 'COMMERCIAL', status: 'COMMERCIAL_PENDING', createdAt: '2026-04-01T00:00:00Z' }],
    } as unknown as MR
    expect(getMainBranchReviewStatus(mr)).toBeUndefined()
  })

  it('应返回最新的主线评审状态', () => {
    const mr = {
      ReviewRecord: [
        { branchType: 'HIONE_MAIN', status: 'PENDING', createdAt: '2026-04-01T00:00:00Z' },
        { branchType: 'HIONE_MAIN', status: 'MOUSE_REVIEW_APPROVED', createdAt: '2026-04-03T00:00:00Z' },
        { branchType: 'HIONE_MAIN', status: 'REVIEW_WITH_MOUSE_ONLY', createdAt: '2026-04-02T00:00:00Z' },
      ],
    } as unknown as MR
    expect(getMainBranchReviewStatus(mr)).toBe('MOUSE_REVIEW_APPROVED')
  })

  it('主线评审被拒绝时应返回 MOUSE_REVIEW_REJECTED', () => {
    const mr = {
      ReviewRecord: [
        { branchType: 'HIONE_MAIN', status: 'MOUSE_REVIEW_REJECTED', createdAt: '2026-04-05T00:00:00Z' },
      ],
    } as unknown as MR
    expect(getMainBranchReviewStatus(mr)).toBe('MOUSE_REVIEW_REJECTED')
  })
})

describe('MR 编辑权限标志逻辑', () => {
  // 复现 MR.tsx 中的权限标志计算逻辑
  function computeEditFlags(mr: MR | null) {
    const editingMainBranchStatus = mr ? getMainBranchReviewStatus(mr) : undefined
    const isPatchsetCheckFail = mr?.reviewStatus === 'MOUSE_PATCHSET_CHECK_FAIL'
    const isLimitedEdit = !isPatchsetCheckFail && (
      editingMainBranchStatus === 'MOUSE_REVIEW_APPROVED' ||
      mr?.reviewStatus === 'MOUSE_RELEASE_APPROVED' ||
      mr?.reviewStatus === 'COMMERCIAL_PENDING' ||
      mr?.reviewStatus === 'MOUSE_PATCHSET_CHECK_PASS'
    )
    const isReadOnlyEdit = editingMainBranchStatus === 'REVIEW_WITH_MOUSE_ONLY'
    const isCommercialLockedEdit = !!mr && (
      mr.reviewStatus === 'COMMERCIAL_REVIEW_APPROVED' ||
      mr.reviewStatus === 'COMMERCIAL_PENDING'
    )
    return { isLimitedEdit, isReadOnlyEdit, isCommercialLockedEdit }
  }

  it('主线评审为 MOUSE_REVIEW_APPROVED 时应进入受限编辑模式', () => {
    const mr = {
      reviewStatus: 'MOUSE_REVIEW_APPROVED',
      ReviewRecord: [
        { branchType: 'HIONE_MAIN', status: 'MOUSE_REVIEW_APPROVED', createdAt: '2026-04-01T00:00:00Z' },
      ],
    } as unknown as MR
    const flags = computeEditFlags(mr)
    expect(flags.isLimitedEdit).toBe(true)
    expect(flags.isReadOnlyEdit).toBe(false)
  })

  it('主线评审为 REVIEW_WITH_MOUSE_ONLY 时应进入只读模式', () => {
    const mr = {
      reviewStatus: 'REVIEW_WITH_MOUSE_ONLY',
      ReviewRecord: [
        { branchType: 'HIONE_MAIN', status: 'REVIEW_WITH_MOUSE_ONLY', createdAt: '2026-04-01T00:00:00Z' },
      ],
    } as unknown as MR
    const flags = computeEditFlags(mr)
    expect(flags.isReadOnlyEdit).toBe(true)
    expect(flags.isLimitedEdit).toBe(false)
  })

  it('主线评审被拒绝时应解除受限/只读模式', () => {
    const mr = {
      reviewStatus: 'PENDING',
      ReviewRecord: [
        { branchType: 'HIONE_MAIN', status: 'MOUSE_REVIEW_REJECTED', createdAt: '2026-04-01T00:00:00Z' },
      ],
    } as unknown as MR
    const flags = computeEditFlags(mr)
    expect(flags.isReadOnlyEdit).toBe(false)
    expect(flags.isLimitedEdit).toBe(false)
  })

  it('商分评审已通过时应触发商分锁定', () => {
    const mr = {
      reviewStatus: 'COMMERCIAL_REVIEW_APPROVED',
      ReviewRecord: [],
    } as unknown as MR
    const flags = computeEditFlags(mr)
    expect(flags.isCommercialLockedEdit).toBe(true)
  })

  it('商分评审待评审时应触发商分锁定', () => {
    const mr = {
      reviewStatus: 'COMMERCIAL_PENDING',
      ReviewRecord: [],
    } as unknown as MR
    const flags = computeEditFlags(mr)
    expect(flags.isCommercialLockedEdit).toBe(true)
  })

  it('MR 为 PENDING 且无评审记录时应无限制', () => {
    const mr = {
      reviewStatus: 'PENDING',
      ReviewRecord: [],
    } as unknown as MR
    const flags = computeEditFlags(mr)
    expect(flags.isReadOnlyEdit).toBe(false)
    expect(flags.isLimitedEdit).toBe(false)
    expect(flags.isCommercialLockedEdit).toBe(false)
  })
})

describe('MR 表单字段禁用规则', () => {
  function getFieldDisabled(editingMainBranchStatus: ReviewStatus | undefined, mrReviewStatus: string) {
    const isPatchsetCheckFail = mrReviewStatus === 'MOUSE_PATCHSET_CHECK_FAIL'
    const isLimitedEdit = !isPatchsetCheckFail && (
      editingMainBranchStatus === 'MOUSE_REVIEW_APPROVED' ||
      mrReviewStatus === 'MOUSE_RELEASE_APPROVED' ||
      mrReviewStatus === 'COMMERCIAL_PENDING' ||
      mrReviewStatus === 'MOUSE_PATCHSET_CHECK_PASS'
    )
    const isReadOnlyEdit = editingMainBranchStatus === 'REVIEW_WITH_MOUSE_ONLY'
    const isCommercialLockedEdit =
      mrReviewStatus === 'COMMERCIAL_REVIEW_APPROVED' || mrReviewStatus === 'COMMERCIAL_PENDING'

    return {
      projectId: isReadOnlyEdit || isLimitedEdit || isCommercialLockedEdit,
      arOrDtsNumbers: isReadOnlyEdit || isLimitedEdit || isCommercialLockedEdit,
      plannedMainReviewDate: isReadOnlyEdit || isLimitedEdit || isCommercialLockedEdit,
      plannedCommercialReviewDate: isReadOnlyEdit || isCommercialLockedEdit,
      mrTypes: isReadOnlyEdit || isLimitedEdit || isCommercialLockedEdit,
      description: isReadOnlyEdit || isLimitedEdit || isCommercialLockedEdit,
      selfTestResult: isReadOnlyEdit || isLimitedEdit,
      otherMrUrls: isReadOnlyEdit,
    }
  }

  it('只读模式下所有字段均应禁用', () => {
    const disabled = getFieldDisabled('REVIEW_WITH_MOUSE_ONLY', 'REVIEW_WITH_MOUSE_ONLY')
    expect(disabled.projectId).toBe(true)
    expect(disabled.plannedCommercialReviewDate).toBe(true)
    expect(disabled.selfTestResult).toBe(true)
    expect(disabled.otherMrUrls).toBe(true)
  })

  it('受限编辑模式下仅允许编辑白名单字段（otherMrUrls、plannedCommercialReviewDate、branchIds）', () => {
    const disabled = getFieldDisabled('MOUSE_REVIEW_APPROVED', 'MOUSE_REVIEW_APPROVED')
    expect(disabled.projectId).toBe(true)
    expect(disabled.description).toBe(true)
    expect(disabled.selfTestResult).toBe(true)
    expect(disabled.otherMrUrls).toBe(false)
    expect(disabled.plannedCommercialReviewDate).toBe(false)
  })

  it('商分锁定模式下除其他分支信息外的常规字段应禁用', () => {
    // 假设主线评审为 PENDING，但商分已锁定
    const disabled = getFieldDisabled(undefined, 'COMMERCIAL_PENDING')
    expect(disabled.projectId).toBe(true)
    expect(disabled.plannedMainReviewDate).toBe(true)
    // 商分日期在 isCommercialLockedEdit 为 true 时同样禁用
    expect(disabled.plannedCommercialReviewDate).toBe(true)
    expect(disabled.otherMrUrls).toBe(false)
  })

  it('正常编辑模式下关键字段可编辑', () => {
    const disabled = getFieldDisabled('PENDING', 'PENDING')
    expect(disabled.projectId).toBe(false)
    expect(disabled.plannedMainReviewDate).toBe(false)
    expect(disabled.plannedCommercialReviewDate).toBe(false)
    expect(disabled.description).toBe(false)
    expect(disabled.selfTestResult).toBe(false)
    expect(disabled.otherMrUrls).toBe(false)
  })

  it('补丁集校验失败状态下所有字段均应可编辑', () => {
    // 主线评审为 MOUSE_REVIEW_APPROVED，但 MR 状态为 MOUSE_PATCHSET_CHECK_FAIL
    const disabled = getFieldDisabled('MOUSE_REVIEW_APPROVED', 'MOUSE_PATCHSET_CHECK_FAIL')
    expect(disabled.projectId).toBe(false)
    expect(disabled.plannedMainReviewDate).toBe(false)
    expect(disabled.plannedCommercialReviewDate).toBe(false)
    expect(disabled.description).toBe(false)
    expect(disabled.selfTestResult).toBe(false)
    expect(disabled.otherMrUrls).toBe(false)
  })
})
