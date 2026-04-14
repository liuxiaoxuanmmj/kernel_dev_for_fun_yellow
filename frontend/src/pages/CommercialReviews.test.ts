/**
 * CommercialReviews 页面纯逻辑单元测试
 * 对应 Commit: a6c380e0 - 增加评审拒绝场景状态流转
 *
 * 注：本文件不直接 import CommercialReviews.tsx（避免 import.meta.env 在 Jest 中解析失败），
 * 而是复现其关键纯函数逻辑进行验证。
 */

import type { Review, ReviewStatus } from '../types'

// 复现 CommercialReviews.tsx 中的 isReviewed 逻辑
function isReviewed(review: Review): boolean {
  return (
    review.status === 'COMMERCIAL_REVIEW_APPROVED' ||
    review.status === 'COMMERCIAL_REVIEW_REJECTED' ||
    review.status === 'COMMERCIAL_REVIEW_PARTIAL_APPROVED'
  )
}

describe('isReviewed', () => {
  it('COMMERCIAL_PENDING 状态应视为未评审', () => {
    const review = { status: 'COMMERCIAL_PENDING' as ReviewStatus } as Review
    expect(isReviewed(review)).toBe(false)
  })

  it('COMMERCIAL_REVIEW_APPROVED 状态应视为已评审', () => {
    const review = { status: 'COMMERCIAL_REVIEW_APPROVED' as ReviewStatus } as Review
    expect(isReviewed(review)).toBe(true)
  })

  it('COMMERCIAL_REVIEW_REJECTED 状态应视为已评审', () => {
    const review = { status: 'COMMERCIAL_REVIEW_REJECTED' as ReviewStatus } as Review
    expect(isReviewed(review)).toBe(true)
  })

  it('COMMERCIAL_REVIEW_PARTIAL_APPROVED 状态应视为已评审', () => {
    const review = { status: 'COMMERCIAL_REVIEW_PARTIAL_APPROVED' as ReviewStatus } as Review
    expect(isReviewed(review)).toBe(true)
  })
})

describe('操作按钮文案逻辑', () => {
  function getActionButtonText(review: Review): string {
    return isReviewed(review) ? '修改结论' : '评审'
  }

  it('未评审记录应显示 "评审"', () => {
    const review = { status: 'COMMERCIAL_PENDING' as ReviewStatus } as Review
    expect(getActionButtonText(review)).toBe('评审')
  })

  it('已评审（通过）记录应显示 "修改结论"', () => {
    const review = { status: 'COMMERCIAL_REVIEW_APPROVED' as ReviewStatus } as Review
    expect(getActionButtonText(review)).toBe('修改结论')
  })

  it('已评审（拒绝）记录应显示 "修改结论"', () => {
    const review = { status: 'COMMERCIAL_REVIEW_REJECTED' as ReviewStatus } as Review
    expect(getActionButtonText(review)).toBe('修改结论')
  })
})

describe('评审结论回显与修改逻辑', () => {
  // 复现页面中打开评审 Modal 时的初始化逻辑
  function initReviewFormValues(review: Review) {
    return {
      status: review.status,
      conclusion: review.conclusion || '',
    }
  }

  it('已有结论的评审应回显结论内容', () => {
    const review = {
      status: 'COMMERCIAL_REVIEW_REJECTED' as ReviewStatus,
      conclusion: '存在兼容性问题',
    } as Review
    const form = initReviewFormValues(review)
    expect(form.status).toBe('COMMERCIAL_REVIEW_REJECTED')
    expect(form.conclusion).toBe('存在兼容性问题')
  })

  it('无结论的评审应回显空字符串', () => {
    const review = {
      status: 'COMMERCIAL_PENDING' as ReviewStatus,
      conclusion: undefined,
    } as unknown as Review
    const form = initReviewFormValues(review)
    expect(form.status).toBe('COMMERCIAL_PENDING')
    expect(form.conclusion).toBe('')
  })
})
