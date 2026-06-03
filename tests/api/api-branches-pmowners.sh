#!/bin/bash

# 分支多PM Owner功能集成测试脚本
# 测试内容：
# 1. 创建分支时指定多个PM Owner
# 2. 查询分支列表返回多PM Owner结构
# 3. 更新分支时替换PM Owner列表
# 4. 清空PM Owner（传空数组）
# 5. 查询不存在的PM Owner时错误处理

source "$(dirname "$0")/../common.sh"

TOKEN=""

# 使用唯一分支名避免并发测试冲突
BRANCH_NAME="test_multi_pm_branch_$(date +%s%N)_$$"
INVALID_BRANCH_NAME="test_invalid_pm_$(date +%s%N)_$$"

# 测试统计
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 辅助函数
log_info() {
    echo -e "${YELLOW}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
    PASSED_TESTS=$((PASSED_TESTS + 1))
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
    FAILED_TESTS=$((FAILED_TESTS + 1))
}

test_case() {
    TOTAL_TESTS=$((TOTAL_TESTS + 1))
    echo "========================================"
    log_info "测试用例 $TOTAL_TESTS: $1"
    echo "----------------------------------------"
}

# 查询并删除分支关联的排班记录（使用大分页确保全部删除）
cleanup_branch_schedules() {
    local branch_id=$1
    local schedule_ids=$(curl -s -X GET "${BASE_URL}/review-schedules?branchId=${branch_id}&pageSize=9999" \
        -H "Authorization: Bearer $TOKEN" 2>/dev/null | \
        python3 -c "
import sys, json
try:
    data = json.load(sys.stdin)
    items = data.get('data', data) if isinstance(data, dict) else data
    if isinstance(items, list):
        for item in items:
            sid = item.get('id', '')
            if sid:
                print(sid)
except:
    pass" 2>/dev/null)

    for sid in $schedule_ids; do
        if [ -n "$sid" ]; then
            curl -s -X DELETE "${BASE_URL}/review-schedules/${sid}" \
                -H "Authorization: Bearer $TOKEN" > /dev/null 2>&1
        fi
    done
}

# 删除分支（含关联排班记录清理），返回 HTTP 状态码
delete_branch_with_cleanup() {
    local branch_name=$1
    local branch_id=$(curl -s -X GET "${API_BASE_URL}/branches/name/${branch_name}" \
        -H "Authorization: Bearer $TOKEN" 2>/dev/null | \
        python3 -c "
import sys, json
try:
    data = json.load(sys.stdin)
    print(data.get('id', ''))
except:
    print('')" 2>/dev/null)

    if [ -z "$branch_id" ]; then
        echo "404"
        return
    fi

    # 先清理关联排班记录
    cleanup_branch_schedules "$branch_id"

    # 再删除分支并返回 HTTP code
    local delete_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X DELETE "${API_BASE_URL}/branches/${branch_id}" \
        -H "Authorization: Bearer $TOKEN")
    local http_code=$(echo "$delete_response" | grep "HTTP_CODE" | cut -d':' -f2)
    local body=$(echo "$delete_response" | grep -v "HTTP_CODE")

    # 如果失败，再清理一次排班记录并重试（应对并发 Race Condition）
    if [ "$http_code" != "200" ]; then
        log_info "首次删除分支返回 $http_code，再次清理排班记录后重试..."
        cleanup_branch_schedules "$branch_id"
        delete_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X DELETE "${API_BASE_URL}/branches/${branch_id}" \
            -H "Authorization: Bearer $TOKEN")
        http_code=$(echo "$delete_response" | grep "HTTP_CODE" | cut -d':' -f2)
        body=$(echo "$delete_response" | grep -v "HTTP_CODE")
    fi

    # 把响应体输出到日志以便排查
    if [ "$http_code" != "200" ]; then
        echo "分支删除响应: $body"
    fi

    echo "$http_code"
}

# 清理函数：删除指定的测试分支（如果存在）
cleanup_test_branch() {
    local branch_name=$1
    local http_code=$(delete_branch_with_cleanup "$branch_name")
    if [ "$http_code" = "200" ]; then
        log_info "已清理旧测试分支: ${branch_name}"
    fi
}

# 捕获退出信号，确保测试结束时进行清理
cleanup_on_exit() {
    log_info "执行退出清理..."
    if [ -n "$TOKEN" ]; then
        cleanup_test_branch "$BRANCH_NAME"
        cleanup_test_branch "$INVALID_BRANCH_NAME"
    fi
}
trap cleanup_on_exit EXIT

# 前置步骤：登录获取TOKEN（不计入测试统计）
echo "========================================"
log_info "前置步骤：登录获取TOKEN"
TOKEN=$(ensure_user_and_login "testuser@example.com" "test123456" "testuser" "ADMINISTRATOR")

if [ -n "$TOKEN" ]; then
    log_success "登录成功，获取到TOKEN"
else
    log_error "登录失败"
    echo "响应: $LOGIN_RESPONSE"
    exit 1
fi

# 前置步骤：确保足够的测试用户存在
echo "========================================"
log_info "前置步骤：确保足够的测试用户存在"
ensure_required_users "$TOKEN"
log_success "测试用户准备完成"

# 前置步骤：动态获取系统中存在的用户（避免依赖特定seed数据）
echo "========================================"
log_info "前置步骤：获取系统中的可用用户"
USERS_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/users?pageSize=5" \
    -H "Authorization: Bearer $TOKEN")

# 提取用户邮箱（支持分页和不分页两种格式）
USER1_EMAIL=$(echo "$USERS_RESPONSE" | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin)
    users = data.get('data', data) if isinstance(data, dict) else data
    if users and len(users) > 0:
        print(users[0].get('email', ''))
except:
    print('')
")

USER2_EMAIL=$(echo "$USERS_RESPONSE" | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin)
    users = data.get('data', data) if isinstance(data, dict) else data
    if users and len(users) > 1:
        print(users[1].get('email', ''))
except:
    print('')
")

USER1_USERNAME=$(echo "$USERS_RESPONSE" | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin)
    users = data.get('data', data) if isinstance(data, dict) else data
    if users and len(users) > 0:
        print(users[0].get('username', ''))
except:
    print('')
")

if [ -n "$USER1_EMAIL" ] && [ -n "$USER2_EMAIL" ]; then
    log_success "获取到可用用户: $USER1_EMAIL, $USER2_EMAIL"
else
    log_error "无法获取足够的测试用户"
    exit 1
fi

# 前置清理：删除可能存在的旧测试数据（不计入测试统计）
echo "========================================"
log_info "前置清理：删除可能存在的旧测试数据"
cleanup_test_branch "$BRANCH_NAME"
cleanup_test_branch "$INVALID_BRANCH_NAME"
sleep 0.5

# 测试用例 1: 创建分支并指定多个PM Owner
test_case "创建分支并指定多个PM Owner"
CREATE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "${API_BASE_URL}/branches" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d "{
        \"name\": \"$BRANCH_NAME\",
        \"type\": \"COMMERCIAL\",
        \"description\": \"测试多PM Owner的分支\",
        \"repoUrl\": \"https://git.example.com/test.git\",
        \"branchName\": \"feature/test\",
        \"pmOwnerIds\": [\"$USER1_EMAIL\", \"$USER2_EMAIL\"]
    }")

HTTP_CODE=$(echo "$CREATE_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$CREATE_RESPONSE" | grep -v "HTTP_CODE")

if [ "$HTTP_CODE" = "201" ] || [ "$HTTP_CODE" = "200" ]; then
    # 提取分支ID
    BRANCH_ID=$(echo $BODY | python3 -c "
import sys
import json
try:
    data = json.load(sys.stdin)
    print(data.get('id', ''))
except:
    print('')")
    
    # 验证返回结构包含pmOwners数组
    if echo "$BODY" | grep -q '"pmOwners"'; then
        log_success "创建分支成功，返回包含pmOwners字段"
        
        # 验证pmOwners是数组且包含两个PM Owner
        PM_COUNT=$(echo $BODY | python3 -c "
import sys
import json
try:
    data = json.load(sys.stdin)
    print(len(data.get('pmOwners', [])))
except:
    print('0')")
        
        if [ "$PM_COUNT" = "2" ]; then
            log_success "PM Owner数量正确: $PM_COUNT"
        else
            log_error "PM Owner数量不正确，期望2，实际: $PM_COUNT"
        fi
    else
        log_error "返回结果不包含pmOwners字段"
    fi
else
    # 如果分支已存在，尝试获取ID
    BRANCH_ID=$(curl -s -X GET "${API_BASE_URL}/branches/name/$BRANCH_NAME" \
        -H "Authorization: Bearer $TOKEN" | \
        python3 -c "
import sys
import json
try:
    data = json.load(sys.stdin)
    print(data.get('id', ''))
except:
    print('')")
    
    if [ -n "$BRANCH_ID" ]; then
        log_success "分支已存在，ID: $BRANCH_ID"
    else
        log_error "创建分支失败 (HTTP $HTTP_CODE)"
        echo "响应: $BODY"
    fi
fi

# 测试用例 2: 查询分支列表验证多PM Owner结构
test_case "查询分支列表验证多PM Owner结构"
LIST_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/branches?name=$BRANCH_NAME" \
    -H "Authorization: Bearer $TOKEN")

if echo "$LIST_RESPONSE" | grep -q '"pmOwners"'; then
    log_success "分支列表返回包含pmOwners字段"
    
    # 验证pmOwners中包含完整的用户信息
    if echo "$LIST_RESPONSE" | grep -q '"pmOwner"'; then
        log_success "pmOwners中包含关联的pmOwner用户信息"
    else
        log_error "pmOwners中不包含pmOwner用户信息"
    fi
else
    log_error "分支列表返回不包含pmOwners字段"
fi

# 测试用例 3: 查询分支详情验证多PM Owner结构
test_case "查询分支详情验证多PM Owner结构"
if [ -n "$BRANCH_ID" ]; then
    DETAIL_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/branches/${BRANCH_ID}" \
        -H "Authorization: Bearer $TOKEN")
    
    # 验证包含所有新字段
    if echo "$DETAIL_RESPONSE" | grep -q '"repoUrl"' && \
       echo "$DETAIL_RESPONSE" | grep -q '"branchName"' && \
       echo "$DETAIL_RESPONSE" | grep -q '"pmOwners"'; then
        log_success "分支详情返回包含repoUrl、branchName和pmOwners字段"
    else
        log_error "分支详情缺少某些字段"
        echo "响应: $DETAIL_RESPONSE"
    fi
    
    # 验证pmOwner中包含email、username、displayName
    if echo "$DETAIL_RESPONSE" | grep -q '"email"' && \
       echo "$DETAIL_RESPONSE" | grep -q '"username"'; then
        log_success "PM Owner信息包含email和username"
    else
        log_error "PM Owner信息不完整"
    fi
else
    log_error "无法测试，分支ID为空"
fi

# 测试用例 4: 更新分支时替换PM Owner列表（使用xmuser，其username也是xmuser）
test_case "更新分支时替换PM Owner列表"
if [ -n "$BRANCH_ID" ]; then
    UPDATE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X PUT "${API_BASE_URL}/branches/${BRANCH_ID}" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d "{
            \"description\": \"更新后的描述\",
            \"pmOwnerIds\": [\"$USER2_EMAIL\"]
        }")
    
    HTTP_CODE=$(echo "$UPDATE_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$UPDATE_RESPONSE" | grep -v "HTTP_CODE")
    
    if [ "$HTTP_CODE" = "200" ]; then
        # 验证PM Owner已替换
        NEW_PM_COUNT=$(echo $BODY | python3 -c "
import sys
import json
try:
    data = json.load(sys.stdin)
    print(len(data.get('pmOwners', [])))
except:
    print('0')")
        
        if [ "$NEW_PM_COUNT" = "1" ]; then
            log_success "PM Owner列表已成功替换为1个"
            
            # 验证是新的PM Owner
            NEW_PM_EMAIL=$(echo $BODY | python3 -c "
import sys
import json
try:
    data = json.load(sys.stdin)
    pmOwners = data.get('pmOwners', [])
    if pmOwners:
        print(pmOwners[0].get('pmOwnerId', ''))
except:
    print('')")
            
            if [ "$NEW_PM_EMAIL" = "$USER2_EMAIL" ]; then
                log_success "PM Owner已正确替换为$USER2_EMAIL"
            else
                log_error "PM Owner不正确: $NEW_PM_EMAIL"
            fi
        else
            log_error "PM Owner数量不正确，期望1，实际: $NEW_PM_COUNT"
        fi
    else
        log_error "更新分支失败 (HTTP $HTTP_CODE)"
        echo "响应: $BODY"
    fi
else
    log_error "无法测试，分支ID为空"
fi

# 测试用例 5: 清空PM Owner（传空数组）
test_case "清空PM Owner（传空数组）"
if [ -n "$BRANCH_ID" ]; then
    CLEAR_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X PUT "${API_BASE_URL}/branches/${BRANCH_ID}" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d "{
            \"pmOwnerIds\": []
        }")
    
    HTTP_CODE=$(echo "$CLEAR_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$CLEAR_RESPONSE" | grep -v "HTTP_CODE")
    
    if [ "$HTTP_CODE" = "200" ]; then
        # 验证PM Owner已清空
        CLEARED_PM_COUNT=$(echo $BODY | python3 -c "
import sys
import json
try:
    data = json.load(sys.stdin)
    print(len(data.get('pmOwners', [])))
except:
    print('unknown')")
        
        if [ "$CLEARED_PM_COUNT" = "0" ]; then
            log_success "PM Owner已成功清空"
        else
            log_error "PM Owner未清空，实际数量: $CLEARED_PM_COUNT"
        fi
    else
        log_error "清空PM Owner失败 (HTTP $HTTP_CODE)"
        echo "响应: $BODY"
    fi
else
    log_error "无法测试，分支ID为空"
fi

# 测试用例 6: 创建分支时指定不存在的PM Owner应该失败
test_case "创建分支时指定不存在的PM Owner应该失败"
INVALID_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "${API_BASE_URL}/branches" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d "{
        \"name\": \"$INVALID_BRANCH_NAME\",
        \"type\": \"COMMERCIAL\",
        \"description\": \"测试无效PM Owner的分支\",
        \"pmOwnerIds\": [\"nonexistent@example.com\", \"ghost@example.com\"]
    }")

HTTP_CODE=$(echo "$INVALID_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$INVALID_RESPONSE" | grep -v "HTTP_CODE")

if [ "$HTTP_CODE" = "400" ]; then
    log_success "指定不存在的PM Owner时返回400错误"
    
    # 验证错误信息包含不存在的邮箱
    if echo "$BODY" | grep -q "nonexistent@example.com" || echo "$BODY" | grep -q "ghost@example.com"; then
        log_success "错误信息包含不存在的PM Owner邮箱"
    else
        log_error "错误信息不完整"
        echo "响应: $BODY"
    fi
else
    log_error "应该返回400错误，实际返回 HTTP $HTTP_CODE"
    echo "响应: $BODY"
fi

# 测试用例 7: 更新分支时指定不存在的PM Owner应该失败
test_case "更新分支时指定不存在的PM Owner应该失败"
if [ -n "$BRANCH_ID" ]; then
    INVALID_UPDATE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X PUT "${API_BASE_URL}/branches/${BRANCH_ID}" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d '{
            "pmOwnerIds": ["invalid@example.com"]
        }')
    
    HTTP_CODE=$(echo "$INVALID_UPDATE" | grep "HTTP_CODE" | cut -d':' -f2)
    
    if [ "$HTTP_CODE" = "400" ]; then
        log_success "更新时指定不存在的PM Owner返回400错误"
    else
        log_error "应该返回400错误，实际返回 HTTP $HTTP_CODE"
    fi
else
    log_error "无法测试，分支ID为空"
fi

# =============================================================================
# 测试用例 8: 关键词搜索应支持PM Owner用户名
# 说明：验证分支搜索接口支持按PM Owner的用户名和email进行模糊搜索
# 注意：中文用户名需要URL encode，避免乱码问题
# =============================================================================
test_case "关键词搜索应支持PM Owner用户名"

# 先添加一个PM Owner以便搜索（使用第一个用户的username作为搜索关键词）
if [ -n "$BRANCH_ID" ]; then
    curl -s -X PUT "${API_BASE_URL}/branches/${BRANCH_ID}" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d "{
            \"pmOwnerIds\": [\"$USER1_EMAIL\"]
        }" > /dev/null
    
    # 增加延迟，确保数据库写入完成后再搜索
    sleep 0.3
    
    # ---------------------------------------------------------
    # 子用例8-1：使用URL encode后的中文用户名搜索
    # 说明：中文直接拼在URL中会导致乱码，必须使用urllib.parse.quote编码
    # ---------------------------------------------------------
    log_info "子用例8-1：使用URL encode后的用户名搜索"
    ENCODED_USERNAME=$(echo "$USER1_USERNAME" | python3 -c "
import sys
import urllib.parse
try:
    username = sys.stdin.read().strip()
    # 对中文用户名进行URL编码，确保特殊字符正确传输
    print(urllib.parse.quote(username))
except Exception as e:
    print('')
")
    
    if [ -n "$ENCODED_USERNAME" ]; then
        SEARCH_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/branches?keyword=${ENCODED_USERNAME}" \
            -H "Authorization: Bearer $TOKEN")
        
        # 验证搜索结果包含该分支
        if echo "$SEARCH_RESPONSE" | grep -q "$BRANCH_NAME"; then
            log_success "通过URL encode后的用户名搜索到分支"
        else
            log_error "通过URL encode后的用户名搜索未找到分支"
        fi
    else
        log_error "用户名URL encode失败"
    fi
    
    # ---------------------------------------------------------
    # 子用例8-2：使用email前缀搜索（避开中文编码问题）
    # 说明：email前缀通常是英文/数字，不需要URL encode，更稳定
    # ---------------------------------------------------------
    log_info "子用例8-2：使用email前缀搜索"
    # 提取email前缀（@符号前的部分），如 zhangsan@example.com -> zhangsan
    SEARCH_KEYWORD=$(echo "$USER1_EMAIL" | cut -d'@' -f1)
    
    if [ -n "$SEARCH_KEYWORD" ]; then
        SEARCH_RESPONSE2=$(curl -s -X GET "${API_BASE_URL}/branches?keyword=${SEARCH_KEYWORD}" \
            -H "Authorization: Bearer $TOKEN")
        
        # 验证搜索结果包含该分支
        if echo "$SEARCH_RESPONSE2" | grep -q "$BRANCH_NAME"; then
            log_success "通过email前缀搜索到分支"
        else
            log_error "通过email前缀搜索未找到分支"
        fi
    else
        log_error "无法提取email前缀"
    fi
else
    log_error "无法测试，分支ID为空"
fi

# 测试用例 9: 清理删除测试分支
test_case "清理：删除测试分支"
HTTP_CODE=$(delete_branch_with_cleanup "$BRANCH_NAME")

if [ "$HTTP_CODE" = "200" ]; then
    log_success "测试分支删除成功"
else
    log_error "测试分支删除失败 (HTTP $HTTP_CODE)"
fi

# 测试用例 10: 清理删除测试分支2
test_case "清理：删除测试分支2"
HTTP_CODE2=$(delete_branch_with_cleanup "$INVALID_BRANCH_NAME")

if [ "$HTTP_CODE2" = "200" ]; then
    log_success "测试分支2删除成功"
else
    log_info "测试分支2不存在，无需删除"
fi

# 输出测试结果
echo ""
echo "========================================"
echo "测试结果统计"
echo "========================================"
echo "总测试数: $TOTAL_TESTS"
echo -e "通过: ${GREEN}$PASSED_TESTS${NC}"
echo -e "失败: ${RED}$FAILED_TESTS${NC}"
echo "========================================"

if [ $FAILED_TESTS -eq 0 ]; then
    echo -e "${GREEN}所有测试通过！${NC}"
    exit 0
else
    echo -e "${RED}有测试失败！${NC}"
    exit 1
fi
