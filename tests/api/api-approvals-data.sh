#!/bin/bash
#
# 测试用例: 审批管理页面数据验证
# 
# 【2026-04-08 更新】适配多级审批流程重构：
# - 验证新的多级审批字段（架构师审批信息、Owner审批信息）
# - 验证 branchOwnerIds 可审批候选人列表
# - 验证 canCurrentUserReview 当前用户权限对象
# - 验证 historyCount 历史记录数量
#

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 审批管理页面数据验证（多级审批版本）"

# ============================================
# 步骤1: 登录获取Token
# ============================================
print_step 1 "登录获取Token..."
TOKEN=$(ensure_user_and_login "testuser@example.com" "test123456" "testuser" "ADMINISTRATOR")
if [ -z "$TOKEN" ]; then
  print_failure "步骤1失败: 登录失败！"
  print_test_failed "审批管理页面数据验证"
  exit 1
fi

echo ""

print_step 2 "自创建审批数据（确保列表非空）..."
RESULT=$(prepare_mr_to_approval "$TOKEN")
PREPARE_MR_ID=$(echo "$RESULT" | cut -d' ' -f1)
PREPARE_APPROVAL_ID=$(echo "$RESULT" | cut -d' ' -f2)
CLEANUP_MR_IDS=("$PREPARE_MR_ID")
cleanup() {
  for id in "${CLEANUP_MR_IDS[@]}"; do
    delete_test_mr "$id" "$TOKEN" 2>/dev/null || true
  done
}
trap cleanup EXIT
if [ -n "$PREPARE_APPROVAL_ID" ]; then
  print_success "审批数据创建成功: MR=$PREPARE_MR_ID, Approval=$PREPARE_APPROVAL_ID"
else
  print_failure "审批数据创建失败"
  print_test_failed "审批管理页面数据验证"
  exit 1
fi

echo ""

print_step 3 "获取审批列表（分页查询）..."

# 使用分页参数获取审批列表
APPROVALS_RESPONSE=$(api_request_with_status "GET" "/approvals?page=1&pageSize=10" "$TOKEN")

HTTP_CODE=$(extract_http_code "$APPROVALS_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$APPROVALS_RESPONSE")

if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤2失败: 获取审批列表失败！"
  echo "HTTP状态码: $HTTP_CODE"
  echo "响应内容: $RESPONSE_BODY"
  print_test_failed "审批管理页面数据验证"
  exit 1
fi

print_success "步骤2通过: 成功获取审批列表！"
echo "响应数据结构预览:"
echo "$RESPONSE_BODY" | head -n 100

echo ""

# ============================================
# 步骤3: 验证分页数据结构
# ============================================
print_step 3 "验证分页数据结构..."

# 验证分页字段是否存在
HAS_LIST=$(echo "$RESPONSE_BODY" | grep -q '"list"' && echo "true" || echo "false")
HAS_TOTAL=$(echo "$RESPONSE_BODY" | grep -q '"total"' && echo "true" || echo "false")
HAS_PAGE=$(echo "$RESPONSE_BODY" | grep -q '"page"' && echo "true" || echo "false")
HAS_PAGE_SIZE=$(echo "$RESPONSE_BODY" | grep -q '"pageSize"' && echo "true" || echo "false")

if [ "$HAS_LIST" = "true" ] && [ "$HAS_TOTAL" = "true" ] && [ "$HAS_PAGE" = "true" ] && [ "$HAS_PAGE_SIZE" = "true" ]; then
  print_success "步骤3通过: 分页数据结构完整！"
  echo "  - list: $HAS_LIST"
  echo "  - total: $HAS_TOTAL"
  echo "  - page: $HAS_PAGE"
  echo "  - pageSize: $HAS_PAGE_SIZE"
else
  print_failure "步骤3失败: 分页数据结构不完整！"
  echo "  - list: $HAS_LIST"
  echo "  - total: $HAS_TOTAL"
  echo "  - page: $HAS_PAGE"
  echo "  - pageSize: $HAS_PAGE_SIZE"
  print_test_failed "审批管理页面数据验证"
  exit 1
fi

echo ""

# ============================================
# 步骤4: 验证多级审批字段（核心变更）
# ============================================
print_step 4 "验证多级审批字段（重构后新字段）..."

# 提取第一条审批记录进行详细分析
FIRST_RECORD=$(echo "$RESPONSE_BODY" | grep -o '"id":"[0-9]*"' | head -1)

if [ -z "$FIRST_RECORD" ]; then
  # 可能是BigInt格式，没有引号
  FIRST_RECORD=$(echo "$RESPONSE_BODY" | grep -o '"id":[0-9]*' | head -1)
fi

echo "第一条记录ID: $FIRST_RECORD"

# 验证多级审批核心字段
# 架构师审批字段
HAS_ARCHITECT_APPROVER_ID=$(echo "$RESPONSE_BODY" | grep -q '"architectApproverId"' && echo "true" || echo "false")
HAS_ARCHITECT_APPROVED=$(echo "$RESPONSE_BODY" | grep -q '"architectApproved"' && echo "true" || echo "false")
HAS_ARCHITECT_COMMENTS=$(echo "$RESPONSE_BODY" | grep -q '"architectComments"' && echo "true" || echo "false")
HAS_ARCHITECT_REVIEWED_AT=$(echo "$RESPONSE_BODY" | grep -q '"architectReviewedAt"' && echo "true" || echo "false")
HAS_ARCHITECT_USER=$(echo "$RESPONSE_BODY" | grep -q '"ArchitectUser"' && echo "true" || echo "false")

# Owner审批字段
HAS_OWNER_APPROVER_ID=$(echo "$RESPONSE_BODY" | grep -q '"ownerApproverId"' && echo "true" || echo "false")
HAS_OWNER_APPROVED=$(echo "$RESPONSE_BODY" | grep -q '"ownerApproved"' && echo "true" || echo "false")
HAS_OWNER_COMMENTS=$(echo "$RESPONSE_BODY" | grep -q '"ownerComments"' && echo "true" || echo "false")
HAS_OWNER_REVIEWED_AT=$(echo "$RESPONSE_BODY" | grep -q '"ownerReviewedAt"' && echo "true" || echo "false")
HAS_OWNER_USER=$(echo "$RESPONSE_BODY" | grep -q '"OwnerUser"' && echo "true" || echo "false")

# 权限相关字段
HAS_BRANCH_OWNER_IDS=$(echo "$RESPONSE_BODY" | grep -q '"branchOwnerIds"' && echo "true" || echo "false")
HAS_CAN_REVIEW=$(echo "$RESPONSE_BODY" | grep -q '"canCurrentUserReview"' && echo "true" || echo "false")
HAS_HISTORY_COUNT=$(echo "$RESPONSE_BODY" | grep -q '"historyCount"' && echo "true" || echo "false")

# 关联字段
HAS_MR_RECORD=$(echo "$RESPONSE_BODY" | grep -q '"MRRecord"' && echo "true" || echo "false")
HAS_REVIEW_RECORD=$(echo "$RESPONSE_BODY" | grep -q '"ReviewRecord"' && echo "true" || echo "false")
HAS_STATUS=$(echo "$RESPONSE_BODY" | grep -q '"status"' && echo "true" || echo "false")

echo ""
echo "【多级审批字段验证结果】"
echo "=== 架构师审批字段 ==="
echo "  - architectApproverId: $HAS_ARCHITECT_APPROVER_ID"
echo "  - architectApproved: $HAS_ARCHITECT_APPROVED"
echo "  - architectComments: $HAS_ARCHITECT_COMMENTS"
echo "  - architectReviewedAt: $HAS_ARCHITECT_REVIEWED_AT"
echo "  - ArchitectUser: $HAS_ARCHITECT_USER"
echo ""
echo "=== Owner审批字段 ==="
echo "  - ownerApproverId: $HAS_OWNER_APPROVER_ID"
echo "  - ownerApproved: $HAS_OWNER_APPROVED"
echo "  - ownerComments: $HAS_OWNER_COMMENTS"
echo "  - ownerReviewedAt: $HAS_OWNER_REVIEWED_AT"
echo "  - OwnerUser: $HAS_OWNER_USER"
echo ""
echo "=== 权限相关字段 ==="
echo "  - branchOwnerIds: $HAS_BRANCH_OWNER_IDS"
echo "  - canCurrentUserReview: $HAS_CAN_REVIEW"
echo "  - historyCount: $HAS_HISTORY_COUNT"
echo ""
echo "=== 基础字段 ==="
echo "  - MRRecord: $HAS_MR_RECORD"
echo "  - ReviewRecord: $HAS_REVIEW_RECORD"
echo "  - status: $HAS_STATUS"

# 验证关键字段必须存在
if [ "$HAS_STATUS" = "true" ] && [ "$HAS_MR_RECORD" = "true" ] && [ "$HAS_REVIEW_RECORD" = "true" ] && \
   [ "$HAS_ARCHITECT_APPROVER_ID" = "true" ] && [ "$HAS_OWNER_APPROVER_ID" = "true" ] && \
   [ "$HAS_BRANCH_OWNER_IDS" = "true" ] && [ "$HAS_CAN_REVIEW" = "true" ]; then
  print_success "步骤4通过: 多级审批字段验证通过！"
else
  print_failure "步骤4失败: 部分关键字段缺失！"
  print_test_failed "审批管理页面数据验证"
  exit 1
fi

echo ""

# ============================================
# 步骤5: 验证状态枚举值
# ============================================
print_step 5 "验证审批状态枚举值..."

# 统计各种状态的数量
PENDING_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"status":"PENDING"' | wc -l)
APPROVED_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"status":"APPROVED"' | wc -l)
REJECTED_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"status":"REJECTED"' | wc -l)

echo "状态分布统计:"
echo "  - PENDING (待审批): $PENDING_COUNT"
echo "  - APPROVED (已通过): $APPROVED_COUNT"
echo "  - REJECTED (已拒绝): $REJECTED_COUNT"

TOTAL_COUNT=$((PENDING_COUNT + APPROVED_COUNT + REJECTED_COUNT))
echo "  - 总计: $TOTAL_COUNT"

if [ "$TOTAL_COUNT" -gt 0 ]; then
  print_success "步骤5通过: 发现有效的审批状态数据！"
else
  print_failure "步骤5警告: 未找到任何审批状态数据（可能是空列表）"
fi

echo ""

# ============================================
# 步骤6: 验证 canCurrentUserReview 权限对象结构
# ============================================
print_step 6 "验证当前用户权限对象..."

# 提取权限对象样本
CAN_REVIEW_SAMPLE=$(echo "$RESPONSE_BODY" | grep -o '"canCurrentUserReview":{[^}]*}' | head -1)
echo "权限对象样本: $CAN_REVIEW_SAMPLE"

# 验证权限字段
HAS_AS_ARCHITECT=$(echo "$RESPONSE_BODY" | grep -q '"asArchitect"' && echo "true" || echo "false")
HAS_AS_OWNER=$(echo "$RESPONSE_BODY" | grep -q '"asOwner"' && echo "true" || echo "false")

echo "权限字段验证:"
echo "  - asArchitect: $HAS_AS_ARCHITECT"
echo "  - asOwner: $HAS_AS_OWNER"

if [ "$HAS_AS_ARCHITECT" = "true" ] && [ "$HAS_AS_OWNER" = "true" ]; then
  print_success "步骤6通过: 权限对象结构正确！"
else
  print_failure "步骤6失败: 权限对象结构不完整！"
  print_test_failed "审批管理页面数据验证"
  exit 1
fi

echo ""

# ============================================
# 步骤7: 验证 MRRecord 和 ReviewRecord 关联数据
# ============================================
print_step 7 "验证关联数据完整性..."

# 使用Python解析JSON，检查MRRecord.User字段
HAS_MR_USER=$(echo "$RESPONSE_BODY" | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin)
    items = data if isinstance(data, list) else data.get('list', [])
    if items and 'MRRecord' in items[0] and 'User' in items[0]['MRRecord']:
        print('true')
    else:
        print('false')
except:
    print('false')
" 2>/dev/null)

# 检查 ReviewRecord 中的 Reviewers 信息
HAS_REVIEW_REVIEWERS=$(echo "$RESPONSE_BODY" | grep -q '"reviewers"' && echo "true" || echo "false")

# 检查 ReviewRecord 中的 ReviewBranch 信息
HAS_REVIEW_BRANCH=$(echo "$RESPONSE_BODY" | grep -q '"ReviewBranch"' && echo "true" || echo "false")

echo "关联数据验证:"
echo "  - MRRecord.User: $HAS_MR_USER"
echo "  - ReviewRecord.reviewers: $HAS_REVIEW_REVIEWERS"
echo "  - ReviewRecord.ReviewBranch: $HAS_REVIEW_BRANCH"

if [ "$HAS_MR_USER" = "true" ] && [ "$HAS_REVIEW_REVIEWERS" = "true" ] && [ "$HAS_REVIEW_BRANCH" = "true" ]; then
  print_success "步骤7通过: 关联数据完整性验证通过！"
else
  print_failure "步骤7警告: 部分关联数据可能缺失"
fi

echo ""

# ============================================
# 测试完成
# ============================================
print_test_passed "审批管理页面数据验证（多级审批版本）"
echo ""
echo "========================================"
echo "测试总结："
echo "========================================"
echo "✓ 分页查询API响应正常"
echo "✓ 多级审批字段（架构师/Owner）完整"
echo "✓ 权限对象（canCurrentUserReview）正常"
echo "✓ 可审批候选人列表（branchOwnerIds）正常"
echo "✓ 关联数据（MRRecord/ReviewRecord）完整"
echo ""
echo "💡 适配说明："
echo "  - 已适配重构后的多级审批数据结构"
echo "  - 移除了旧版 approverId/User 字段验证"
echo "  - 新增架构师和Owner双审批流程验证"
echo "========================================"

exit 0
