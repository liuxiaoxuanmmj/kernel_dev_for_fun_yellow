/**
 * 前端审批管理页面调试测试
 * 用于验证审批人数据在前端的正确显示
 */

describe('审批管理页面调试测试', () => {
  beforeEach(() => {
    // 模拟审批数据
    cy.intercept('GET', '/api/approvals', {
      fixture: 'approvals-with-user.json'
    }).as('getApprovals')
    
    // 访问审批管理页面
    cy.visit('/approvals')
    cy.wait('@getApprovals')
  })

  it('应该正确显示审批人用户名', () => {
    // 等待数据加载
    cy.get('.ant-table-tbody').should('be.visible')
    
    // 检查第一行的审批人列
    cy.get('.ant-table-tbody tr').first().within(() => {
      // 找到审批人列（第2列）
      cy.get('td').eq(1).should('not.contain', '-')
      cy.get('td').eq(1).should('contain.text', '叶子小') // 根据测试数据
    })
  })

  it('应该处理User为null的情况', () => {
    // 检查是否有显示为'-'的审批人
    cy.get('.ant-table-tbody tr').each(($row) => {
      cy.wrap($row).within(() => {
        cy.get('td').eq(1).then(($cell) => {
          const text = $cell.text()
          // 如果显示为'-'，说明User为null
          if (text === '-') {
            cy.log('发现User为null的审批记录')
          } else {
            cy.log(`审批人显示: ${text}`)
          }
        })
      })
    })
  })

  it('应该正确访问approval.User数据', () => {
    // 打开浏览器控制台查看数据结构
    cy.window().then((win) => {
      // 监听console.log输出
      cy.stub(win.console, 'log').as('consoleLog')
    })
    
    // 触发数据加载（如果有调试代码）
    cy.get('.ant-table-tbody').should('be.visible')
    
    // 检查控制台输出（如果前端有调试代码）
    cy.get('@consoleLog').should('be.called')
  })

  it('应该显示审批详情中的审批人信息', () => {
    // 点击第一行的查看按钮
    cy.get('.ant-table-tbody tr').first().within(() => {
      cy.get('button').contains('查看').click()
    })
    
    // 等待模态框打开
    cy.get('.ant-modal').should('be.visible')
    
    // 检查模态框中的审批人信息
    cy.get('.ant-modal').within(() => {
      cy.contains('审批人：').parent().should('not.contain', '-')
      cy.contains('审批人：').parent().should('contain.text', '叶子小')
    })
  })
})

/**
 * 审批数据fixture示例
 * 保存在 cypress/fixtures/approvals-with-user.json
 */
const approvalsMockData = [
  {
    "id": "90",
    "mrRecordId": "46",
    "reviewRecordId": "88",
    "approverId": "A00000046",
    "status": "PENDING",
    "comments": "审批意见1：同意合并",
    "createdAt": "2026-02-27T04:42:06.948Z",
    "MRRecord": {
      "id": "46",
      "ar_or_dts_Numbers": ["AR000046", "DTS000046"],
      "description": "MR记录46的描述信息",
      "mrUrl": "https://example.com/mr/46"
    },
    "ReviewRecord": {
      "id": "88",
      "status": "APPROVED_AND_RELEASED",
      "content": "评审意见1：代码质量良好"
    },
    "User": {
      "id": "A00000046",
      "username": "叶子小",
      "email": "user46@example.com",
      "role": "PL"
    }
  },
  {
    "id": "91",
    "mrRecordId": "46",
    "reviewRecordId": "119",
    "approverId": "A30000002",
    "status": "REJECTED",
    "comments": "审批意见2：同意合并",
    "createdAt": "2026-02-27T04:42:06.950Z",
    "MRRecord": {
      "id": "46",
      "ar_or_dts_Numbers": ["AR000046", "DTS000046"],
      "description": "MR记录46的描述信息",
      "mrUrl": "https://example.com/mr/46"
    },
    "ReviewRecord": {
      "id": "119",
      "status": "PENDING",
      "content": "评审意见2：代码质量良好"
    },
    "User": {
      "id": "A30000002",
      "username": "汪羽者",
      "email": "user2@example.com",
      "role": "XM"
    }
  }
]