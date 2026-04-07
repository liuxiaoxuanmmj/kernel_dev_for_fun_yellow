#!/bin/bash

# =============================================================================
# MR创建时自动创建主干评审记录测试用例
# 测试场景：正常场景、边界场景、异常场景
# 更新说明:
#   - 2026-04-05: 更新为使用主干评审接口 /reviews/main-branch
#   - 原 /reviews 接口已随 findAll 方法移除（Commit 7e68e428）
# =============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

BASE_URL="${BASE_URL:-http://localhost:3000}"
RESULTS_DIR="$SCRIPT_DIR/../results"
RESULT_FILE="$RESULTS_DIR/api-mr-auto-create-review.result"

# 创建结果目录
mkdir -p "$RESULTS_DIR"

# 清空结果文件
echo "" > "$RESULT_FILE"

echo "========================================" | tee -a "$RESULT_FILE"
echo "MR创建自动创建主干评审记录测试" | tee -a "$RESULT_FILE"
echo "测试时间: $(date)" | tee -a "$RESULT_FILE"
echo "========================================" | tee -a "$RESULT_FILE"

# 登录获取token
echo -e "\n[1] 登录获取Token..." | tee -a "$RESULT_FILE"
LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username": "testuser@example.com", "password": "test123456"}')

TOKEN=$(echo "$LOGIN_RESPONSE" | jq -r '.access_token // .token // empty')
if [ -z "$TOKEN" ] || [ "$TOKEN" = "null" ]; then
    echo "❌ 登录失败，无法获取token" | tee -a "$RESULT_FILE"
    echo "登录响应: $LOGIN_RESPONSE" >> "$RESULT_FILE"
    exit 1
fi
echo "✅ 登录成功" | tee -a "$RESULT_FILE"

# 获取测试用户信息
echo -e "\n[2] 获取测试用户信息..." | tee -a "$RESULT_FILE"
USER_INFO=$(curl -s -X GET "$BASE_URL/api/auth/me" \
  -H "Authorization: Bearer $TOKEN")
USER_EMAIL=$(echo "$USER_INFO" | jq -r '.email')
echo "当前用户: $USER_EMAIL" | tee -a "$RESULT_FILE"

# 获取项目列表
echo -e "\n[3] 获取项目列表..." | tee -a "$RESULT_FILE"
PROJECTS=$(curl -s -X GET "$BASE_URL/api/projects" \
  -H "Authorization: Bearer $TOKEN")
PROJECT_ID=$(echo "$PROJECTS" | jq -r '.data[0].id // empty')
if [ -z "$PROJECT_ID" ] || [ "$PROJECT_ID" = "null" ]; then
    echo "❌ 没有可用的项目" | tee -a "$RESULT_FILE"
    exit 1
fi
echo "使用项目ID: $PROJECT_ID" | tee -a "$RESULT_FILE"

# 获取hione_main分支ID
echo -e "\n[4] 获取hione_main分支ID..." | tee -a "$RESULT_FILE"
# 使用分页接口获取分支列表
BRANCHES=$(curl -s -X GET "$BASE_URL/api/branches?pageSize=100" \
  -H "Authorization: Bearer $TOKEN")
# 尝试从不同格式解析分支ID
HIONE_MAIN_ID=$(echo "$BRANCHES" | jq -r '.data[]? // .[]? | select(.name == "hione_main" or .name == "HIONE_MAIN") | .id' | head -1)
if [ -z "$HIONE_MAIN_ID" ] || [ "$HIONE_MAIN_ID" = "null" ]; then
    echo "⚠️ hione_main分支不存在，使用第一个HIONE_MAIN类型分支" | tee -a "$RESULT_FILE"
    # 尝试按类型查找
    HIONE_MAIN_ID=$(echo "$BRANCHES" | jq -r '.data[]? // .[]? | select(.type == "HIONE_MAIN") | .id' | head -1)
    if [ -z "$HIONE_MAIN_ID" ] || [ "$HIONE_MAIN_ID" = "null" ]; then
        echo "⚠️ 未找到HIONE_MAIN类型分支，测试将跳过相关验证" | tee -a "$RESULT_FILE"
    fi
fi
if [ -n "$HIONE_MAIN_ID" ] && [ "$HIONE_MAIN_ID" != "null" ]; then
    echo "hione_main分支ID: $HIONE_MAIN_ID" | tee -a "$RESULT_FILE"
fi

# 获取责任组信息
echo -e "\n[5] 获取责任组信息..." | tee -a "$RESULT_FILE"
GROUPS=$(curl -s -X GET "$BASE_URL/api/groups" \
  -H "Authorization: Bearer $TOKEN")
echo "责任组列表:" >> "$RESULT_FILE"
echo "$GROUPS" | jq -r '.data[]? // .[]? | "  - \(.name): SE=\(.se?.email // "未配置")"' >> "$RESULT_FILE"

# ============================================
# 测试场景1: 正常创建MR并验证评审记录
# ============================================
echo -e "\n========================================" | tee -a "$RESULT_FILE"
echo "测试场景1: 正常创建MR并验证评审记录" | tee -a "$RESULT_FILE"
echo "========================================" | tee -a "$RESULT_FILE"

MR_URL="https://gitee.com/test/project/merge/$(date +%s)?change_id=I$(cat /dev/urandom | tr -dc 'a-f0-9' | head -c 40)"
MR_DESCRIPTION="测试MR-自动创建评审记录-$(date +%Y%m%d%H%M%S)"
PLANNED_COMMERCIAL_DATE=$(date -d '+7 days' +%Y-%m-%d)
PLANNED_MAIN_DATE=$(date -d '+14 days' +%Y-%m-%d)

echo "创建MR..." | tee -a "$RESULT_FILE"
CREATE_MR_RESPONSE=$(curl -s -X POST "$BASE_URL/api/mr" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"arOrDtsNumbers\": [\"AR-TEST-001\"],
    \"projectId\": \"$PROJECT_ID\",
    \"description\": \"$MR_DESCRIPTION\",
    \"mrUrl\": \"$MR_URL\",
    \"mrTypes\": [\"BUGFIX\"],
    \"selfTestResult\": \"自测通过\",
    \"impactFactors\": [\"PERFORMANCE\"],
    \"plannedCommercialReviewDate\": \"${PLANNED_COMMERCIAL_DATE}T00:00:00.000Z\",
    \"plannedMainReviewDate\": \"${PLANNED_MAIN_DATE}T00:00:00.000Z\"
  }")

echo "创建MR响应:" >> "$RESULT_FILE"
echo "$CREATE_MR_RESPONSE" | jq '.' >> "$RESULT_FILE" 2>/dev/null || echo "$CREATE_MR_RESPONSE" >> "$RESULT_FILE"

# 检查MR是否创建成功
MR_ID=$(echo "$CREATE_MR_RESPONSE" | jq -r '.id // empty')
if [ -z "$MR_ID" ] || [ "$MR_ID" = "null" ]; then
    ERROR_MSG=$(echo "$CREATE_MR_RESPONSE" | jq -r '.message // .error // "未知错误"')
    echo "❌ MR创建失败: $ERROR_MSG" | tee -a "$RESULT_FILE"
    
    # 如果是因为没有责任组或没有属地SE导致的失败，这是预期的异常场景
    if [[ "$ERROR_MSG" == *"责任组"* ]] || [[ "$ERROR_MSG" == *"属地SE"* ]] || [[ "$ERROR_MSG" == *"SE"* ]]; then
        echo "ℹ️ 这是预期的错误（用户没有责任组或责任组没有属地SE）" | tee -a "$RESULT_FILE"
    fi
else
    echo "✅ MR创建成功，ID: $MR_ID" | tee -a "$RESULT_FILE"
    
    # 验证评审记录是否自动创建
    echo -e "\n验证评审记录..." | tee -a "$RESULT_FILE"
    sleep 1
    
    # 获取该MR的主干评审记录
    # 使用主干评审专用接口 /reviews/main-branch（原 /reviews 接口已删除）
    REVIEWS_RESPONSE=$(curl -s -X GET "$BASE_URL/api/reviews/main-branch?mrRecordIds=$MR_ID&pageSize=10" \
      -H "Authorization: Bearer $TOKEN")
    
    echo "评审记录响应:" >> "$RESULT_FILE"
    echo "$REVIEWS_RESPONSE" | jq '.' >> "$RESULT_FILE" 2>/dev/null || echo "$REVIEWS_RESPONSE" >> "$RESULT_FILE"
    
    # 验证评审记录
    REVIEW_COUNT=$(echo "$REVIEWS_RESPONSE" | jq -r '.total // 0')
    # 主干评审接口返回的都是HIONE_MAIN类型
    HIONE_MAIN_REVIEW=$(echo "$REVIEWS_RESPONSE" | jq -r '.data[0] // empty')
    
    if [ "$REVIEW_COUNT" -gt 0 ] && [ -n "$HIONE_MAIN_REVIEW" ]; then
        echo "✅ 主干评审记录已自动创建" | tee -a "$RESULT_FILE"
        
        # 验证评审记录字段
        REVIEW_BRANCH_TYPE=$(echo "$HIONE_MAIN_REVIEW" | jq -r '.branchType')
        REVIEW_STATUS=$(echo "$HIONE_MAIN_REVIEW" | jq -r '.status')
        REVIEW_REVIEWERS=$(echo "$HIONE_MAIN_REVIEW" | jq -r '.reviewers')
        
        echo "  - 分支类型: $REVIEW_BRANCH_TYPE (预期: HIONE_MAIN)" | tee -a "$RESULT_FILE"
        echo "  - 状态: $REVIEW_STATUS (预期: PENDING)" | tee -a "$RESULT_FILE"
        echo "  - 评审人: $REVIEW_REVIEWERS" | tee -a "$RESULT_FILE"
        
        # 验证分支类型
        if [ "$REVIEW_BRANCH_TYPE" = "HIONE_MAIN" ]; then
            echo "✅ 分支类型验证通过" | tee -a "$RESULT_FILE"
        else
            echo "❌ 分支类型验证失败，预期HIONE_MAIN，实际为$REVIEW_BRANCH_TYPE" | tee -a "$RESULT_FILE"
        fi
        
        # 验证状态
        if [ "$REVIEW_STATUS" = "PENDING" ]; then
            echo "✅ 状态验证通过" | tee -a "$RESULT_FILE"
        else
            echo "❌ 状态验证失败，预期PENDING，实际为$REVIEW_STATUS" | tee -a "$RESULT_FILE"
        fi
        
        # 验证评审人（应为属地SE）
        REVIEWER_COUNT=$(echo "$HIONE_MAIN_REVIEW" | jq -r '.reviewers | length')
        if [ "$REVIEWER_COUNT" -gt 0 ]; then
            echo "✅ 属地SE评审人已分配，共$REVIEWER_COUNT人" | tee -a "$RESULT_FILE"
            
            # 验证评审人角色为LOCAL_CHIEF_SE
            REVIEWER_ROLE=$(echo "$HIONE_MAIN_REVIEW" | jq -r '.reviewers[0].role // empty')
            if [ "$REVIEWER_ROLE" = "LOCAL_CHIEF_SE" ]; then
                echo "✅ 评审人角色验证通过（LOCAL_CHIEF_SE）" | tee -a "$RESULT_FILE"
            else
                echo "ℹ️ 评审人角色: $REVIEWER_ROLE（预期: LOCAL_CHIEF_SE）" | tee -a "$RESULT_FILE"
            fi
        else
            echo "⚠️ 评审人未分配" | tee -a "$RESULT_FILE"
        fi
    else
        echo "❌ 主干评审记录未自动创建" | tee -a "$RESULT_FILE"
    fi
fi

# ============================================
# 测试场景2: 用户没有责任组的情况
# ============================================
echo -e "\n========================================" | tee -a "$RESULT_FILE"
echo "测试场景2: 用户没有责任组的情况" | tee -a "$RESULT_FILE"
echo "========================================" | tee -a "$RESULT_FILE"

# 使用一个可能没有责任组的用户登录
echo "尝试使用developuser登录..." | tee -a "$RESULT_FILE"
DEV_LOGIN=$(curl -s -X POST "$BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username": "developuser@example.com", "password": "test123456"}')

DEV_TOKEN=$(echo "$DEV_LOGIN" | jq -r '.access_token // .token // empty')
if [ -n "$DEV_TOKEN" ] && [ "$DEV_TOKEN" != "null" ]; then
    echo "✅ developuser登录成功" | tee -a "$RESULT_FILE"
    
    # 尝试创建MR
    MR_URL2="https://gitee.com/test/project/merge/$(date +%s)?change_id=I$(cat /dev/urandom | tr -dc 'a-f0-9' | head -c 40)"
    PLANNED_COMMERCIAL_DATE2=$(date -d '+7 days' +%Y-%m-%d)
    PLANNED_MAIN_DATE2=$(date -d '+14 days' +%Y-%m-%d)
    CREATE_MR2=$(curl -s -X POST "$BASE_URL/api/mr" \
      -H "Authorization: Bearer $DEV_TOKEN" \
      -H "Content-Type: application/json" \
      -d "{
        \"arOrDtsNumbers\": [\"AR-TEST-002\"],
        \"projectId\": \"$PROJECT_ID\",
        \"description\": \"测试MR-无责任组场景\",
        \"mrUrl\": \"$MR_URL2\",
        \"mrTypes\": [\"BUGFIX\"],
        \"selfTestResult\": \"自测通过\",
        \"impactFactors\": [\"PERFORMANCE\"],
        \"plannedCommercialReviewDate\": \"${PLANNED_COMMERCIAL_DATE2}T00:00:00.000Z\",
        \"plannedMainReviewDate\": \"${PLANNED_MAIN_DATE2}T00:00:00.000Z\"
      }")
    
    ERROR_MSG2=$(echo "$CREATE_MR2" | jq -r '.message // .error // empty')
    MR_ID2=$(echo "$CREATE_MR2" | jq -r '.id // empty')
    
    if [ -z "$MR_ID2" ] || [ "$MR_ID2" = "null" ]; then
        if [[ "$ERROR_MSG2" == *"责任组"* ]] || [[ "$ERROR_MSG2" == *"属地SE"* ]]; then
            echo "✅ 正确阻止创建MR，错误信息: $ERROR_MSG2" | tee -a "$RESULT_FILE"
            
            # 验证错误提示包含"请联系PL"
            if [[ "$ERROR_MSG2" == *"请联系PL"* ]]; then
                echo "✅ 错误提示信息正确（包含'请联系PL'）" | tee -a "$RESULT_FILE"
            fi
        else
            echo "⚠️ MR创建失败，但错误信息不符合预期: $ERROR_MSG2" | tee -a "$RESULT_FILE"
        fi
    else
        echo "⚠️ 用户没有责任组但MR创建成功，这可能不符合预期" | tee -a "$RESULT_FILE"
    fi
else
    echo "⚠️ developuser登录失败，跳过此测试场景" | tee -a "$RESULT_FILE"
fi

# ============================================
# 测试场景3: 验证评审时间字段
# ============================================
echo -e "\n========================================" | tee -a "$RESULT_FILE"
echo "测试场景3: 验证评审时间字段" | tee -a "$RESULT_FILE"
echo "========================================" | tee -a "$RESULT_FILE"

if [ -n "$MR_ID" ] && [ "$MR_ID" != "null" ]; then
    # 获取MR详情
    MR_DETAIL=$(curl -s -X GET "$BASE_URL/api/mr/$MR_ID" \
      -H "Authorization: Bearer $TOKEN")
    
    PLANNED_MAIN_DATE=$(echo "$MR_DETAIL" | jq -r '.plannedMainReviewDate')
    echo "MR规划主干评审日期: $PLANNED_MAIN_DATE" | tee -a "$RESULT_FILE"
    
    # 获取主干评审记录
    # 使用主干评审专用接口 /reviews/main-branch
    REVIEW_DETAIL=$(curl -s -X GET "$BASE_URL/api/reviews/main-branch?mrRecordIds=$MR_ID&pageSize=10" \
      -H "Authorization: Bearer $TOKEN")
    
    REVIEW_TIME=$(echo "$REVIEW_DETAIL" | jq -r '.data[0].reviewTime // empty')
    echo "评审记录的评审时间: $REVIEW_TIME" | tee -a "$RESULT_FILE"
    
    if [ -n "$REVIEW_TIME" ] && [ "$REVIEW_TIME" != "null" ]; then
        echo "✅ 评审时间已设置" | tee -a "$RESULT_FILE"
    else
        echo "⚠️ 评审时间未设置" | tee -a "$RESULT_FILE"
    fi
else
    echo "⚠️ 没有可用的MR进行评审时间验证" | tee -a "$RESULT_FILE"
fi

# ============================================
# 测试总结
# ============================================
echo -e "\n========================================" | tee -a "$RESULT_FILE"
echo "测试总结" | tee -a "$RESULT_FILE"
echo "========================================" | tee -a "$RESULT_FILE"

# 统计结果
PASS_COUNT=0
FAIL_COUNT=0

# 检查关键验证点
if grep -q "✅ MR创建成功" "$RESULT_FILE"; then
    ((PASS_COUNT++))
else
    ((FAIL_COUNT++))
fi

if grep -q "✅ 主干评审记录已自动创建" "$RESULT_FILE"; then
    ((PASS_COUNT++))
else
    ((FAIL_COUNT++))
fi

if grep -q "✅ 分支类型验证通过" "$RESULT_FILE"; then
    ((PASS_COUNT++))
else
    ((FAIL_COUNT++))
fi

if grep -q "✅ 状态验证通过" "$RESULT_FILE"; then
    ((PASS_COUNT++))
else
    ((FAIL_COUNT++))
fi

echo "通过: $PASS_COUNT" | tee -a "$RESULT_FILE"
echo "失败: $FAIL_COUNT" | tee -a "$RESULT_FILE"

if [ $FAIL_COUNT -eq 0 ]; then
    echo -e "\n✅ 所有测试通过！" | tee -a "$RESULT_FILE"
    exit 0
else
    echo -e "\n❌ 存在测试失败" | tee -a "$RESULT_FILE"
    exit 1
fi
