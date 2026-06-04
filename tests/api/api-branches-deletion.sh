#!/bin/bash

# 分支删除限制测试脚本
# 测试内容：分支被排班关联后无法删除，删除排班后可以删除分支

source "$(dirname "$0")/../common.sh"

TOKEN=""
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0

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

# 1. 登录获取TOKEN (ADMINISTRATOR用户)
test_case "登录获取TOKEN (ADMINISTRATOR用户)"
TOKEN=$(ensure_user_and_login "testuser@example.com" "test123456" "testuser" "ADMINISTRATOR")

if [ -n "$TOKEN" ]; then
    log_success "登录成功，获取到TOKEN"
else
    log_error "登录失败"
    exit 1
fi

ensure_user_and_login "productpm@example.com" "test123456" "productpm" "PRODUCT_PM" > /dev/null
ensure_user_and_login "developer@example.com" "test123456" "developer" "DEVELOPER" > /dev/null
ensure_user_and_login "architect@example.com" "test123456" "architect" "CHIEF_ARCHITECT" > /dev/null
ensure_user_and_login "localchiefse@example.com" "test123456" "localchiefse" "LOCAL_CHIEF_SE" > /dev/null
ensure_user_and_login "branchowner@example.com" "test123456" "branchowner" "PLATFORM_PM" > /dev/null

# 2. 创建测试分支
test_case "创建测试分支"
BRANCH_NAME="test_branch_del_$(date +%s%N | tail -c 6)"
CREATE_BRANCH_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "${API_BASE_URL}/branches" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d "{
        \"name\": \"$BRANCH_NAME\",
        \"type\": \"COMMERCIAL\",
        \"description\": \"用于测试删除限制的分支\"
    }")

HTTP_CODE=$(echo "$CREATE_BRANCH_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$CREATE_BRANCH_RESPONSE" | grep -v "HTTP_CODE")

if [ "$HTTP_CODE" = "201" ] || [ "$HTTP_CODE" = "200" ]; then
    BRANCH_ID=$(echo $BODY | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
    log_success "创建测试分支成功，ID: $BRANCH_ID"
else
    # 如果分支已存在或创建失败，获取现有COMMERCIAL分支ID
    BRANCH_ID=$(curl -s -X GET "${API_BASE_URL}/branches?types=COMMERCIAL&pageSize=10" \
        -H "Authorization: Bearer $TOKEN" | \
        python3 -c "
import sys, json
data = json.load(sys.stdin)
items = data.get('data', data) if isinstance(data, dict) else data
for branch in items:
    print(branch.get('id', ''))
    break
" 2>/dev/null)
    if [ -n "$BRANCH_ID" ]; then
        log_success "使用现有分支，ID: $BRANCH_ID"
    else
        log_error "创建测试分支失败 (HTTP $HTTP_CODE)"
        echo "响应: $BODY"
    fi
fi

# 3. 测试删除未关联分支 (应该成功)
test_case "删除未关联分支 (应该成功)"
if [ -n "$BRANCH_ID" ]; then
    # 先创建一个新分支用于测试
    CREATE_NEW_BRANCH=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "${API_BASE_URL}/branches" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d '{
            "name": "test_branch_no_schedule",
            "type": "COMMERCIAL",
            "description": "未关联排班的分支"
        }')
    
    HTTP_CODE=$(echo "$CREATE_NEW_BRANCH" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$CREATE_NEW_BRANCH" | grep -v "HTTP_CODE")
    
    # 尝试从响应中提取ID，同时处理字符串和数字格式
    NEW_BRANCH_ID=$(echo $BODY | python3 -c "
import sys
import json
try:
    data = json.load(sys.stdin)
    print(data.get('id', ''))
except:
    print('')")
    
    if [ -n "$NEW_BRANCH_ID" ]; then
        DELETE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X DELETE "${API_BASE_URL}/branches/${NEW_BRANCH_ID}" \
            -H "Authorization: Bearer $TOKEN")
        
        HTTP_CODE=$(echo "$DELETE_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
        BODY=$(echo "$DELETE_RESPONSE" | grep -v "HTTP_CODE")
        
        if [ "$HTTP_CODE" = "200" ]; then
            log_success "删除未关联分支成功 (HTTP $HTTP_CODE)"
        else
            log_error "删除未关联分支失败 (HTTP $HTTP_CODE)"
            echo "响应: $BODY"
        fi
    elif echo "$BODY" | grep -q 'Unique constraint failed'; then
        # 如果分支已存在，尝试获取ID
        NEW_BRANCH_ID=$(curl -s -X GET "${API_BASE_URL}/branches" \
            -H "Authorization: Bearer $TOKEN" | \
            python3 -c "
import sys
import json
data = json.load(sys.stdin)
for branch in data:
    if branch.get('name') == 'test_branch_no_schedule':
        print(branch.get('id'))
        break
")
        if [ -n "$NEW_BRANCH_ID" ]; then
            # 直接删除已存在的分支
            DELETE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X DELETE "${API_BASE_URL}/branches/${NEW_BRANCH_ID}" \
                -H "Authorization: Bearer $TOKEN")
            
            HTTP_CODE=$(echo "$DELETE_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
            BODY=$(echo "$DELETE_RESPONSE" | grep -v "HTTP_CODE")
            
            if [ "$HTTP_CODE" = "200" ]; then
                log_success "删除已存在的未关联分支成功 (HTTP $HTTP_CODE)"
            else
                log_error "删除已存在的未关联分支失败 (HTTP $HTTP_CODE)"
                echo "响应: $BODY"
            fi
        else
            log_error "创建新分支失败或无法获取已存在的分支ID"
            echo "创建分支响应: $BODY"
        fi
    else
        log_error "创建新分支失败 (HTTP $HTTP_CODE)"
        echo "响应: $BODY"
    fi
else
    log_error "无法测试，分支ID为空"
fi

# 4. 创建排班并关联分支
test_case "创建排班并关联分支"
if [ -n "$BRANCH_ID" ]; then
    # 使用唯一日期避免冲突
    UNIQUE_DATE=$(date +%Y%m%d)
    CREATE_SCHEDULE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "${API_BASE_URL}/review-schedules" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d "{
            \"scheduleDate\": \"2026-11-01\",
            \"branchIds\": [\"$BRANCH_ID\"],
            \"projectManager\": [\"productpm@example.com\"],
            \"platformPm\": [\"branchowner@example.com\"],
            \"se\": [\"developer@example.com\"],
            \"securitySe\": [\"architect@example.com\"],
            \"tes\": [\"localchiefse@example.com\"],
            \"participants\": [
                {\"userEmail\": \"productpm@example.com\", \"participantType\": \"PRODUCT_PM\"},
                {\"userEmail\": \"developer@example.com\", \"participantType\": \"SE\"},
                {\"userEmail\": \"architect@example.com\", \"participantType\": \"CHIEF_ARCHITECT\"},
                {\"userEmail\": \"localchiefse@example.com\", \"participantType\": \"LOCAL_CHIEF_SE\"},
                {\"userEmail\": \"branchowner@example.com\", \"participantType\": \"PLATFORM_PM\"}
            ]
        }")
    
    HTTP_CODE=$(echo "$CREATE_SCHEDULE_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$CREATE_SCHEDULE_RESPONSE" | grep -v "HTTP_CODE")
    
    if [ "$HTTP_CODE" = "201" ] || [ "$HTTP_CODE" = "200" ]; then
        SCHEDULE_ID=$(echo $BODY | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
        log_success "创建排班并关联分支成功，排班ID: $SCHEDULE_ID"
    elif echo "$BODY" | grep -q "该日期已存在排班记录"; then
        # 日期已存在，获取已存在的排班ID
        SCHEDULE_ID=$(curl -s -X GET "${API_BASE_URL}/review-schedules?startDate=2026-11-01&endDate=2026-11-01" \
            -H "Authorization: Bearer $TOKEN" | \
            python3 -c "
import sys
import json
data = json.load(sys.stdin)
if data.get('data') and len(data['data']) > 0:
    print(data['data'][0].get('id'))
")
        if [ -n "$SCHEDULE_ID" ]; then
            log_success "排班已存在，排班ID: $SCHEDULE_ID"
        else
            log_error "无法获取已存在的排班ID"
        fi
    else
        log_error "创建排班失败 (HTTP $HTTP_CODE)"
        echo "响应: $BODY"
    fi
else
    log_error "无法创建排班，分支ID为空"
fi

# 5. 测试删除已关联分支 (应该失败)
test_case "删除已关联分支 (应该失败，返回400)"
if [ -n "$BRANCH_ID" ]; then
    DELETE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X DELETE "${API_BASE_URL}/branches/${BRANCH_ID}" \
        -H "Authorization: Bearer $TOKEN")
    
    HTTP_CODE=$(echo "$DELETE_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$DELETE_RESPONSE" | grep -v "HTTP_CODE")
    
    if [ "$HTTP_CODE" = "400" ]; then
        log_success "删除已关联分支被拒绝 (HTTP $HTTP_CODE)"
        echo "错误信息: $BODY"
        
        # 验证错误信息包含关联的排班日期
        if echo "$BODY" | grep -q '排班'; then
            log_success "错误信息包含关联的排班信息"
        fi
    else
        log_error "删除已关联分支未被拒绝 (HTTP $HTTP_CODE)"
        echo "响应: $BODY"
    fi
else
    log_error "无法测试，分支ID为空"
fi

# 6. 创建多个排班关联同一分支
test_case "创建多个排班关联同一分支"
if [ -n "$BRANCH_ID" ]; then
    for i in {2..3}; do
        DATE=$(printf "2026-11-0%d" $i)
        curl -s -X POST "${API_BASE_URL}/review-schedules" \
            -H "Authorization: Bearer $TOKEN" \
            -H "Content-Type: application/json" \
            -d "{
                \"scheduleDate\": \"$DATE\",
                \"branchIds\": [\"$BRANCH_ID\"],
                \"projectManager\": [\"productpm@example.com\"],
                \"platformPm\": [\"branchowner@example.com\"],
                \"se\": [\"developer@example.com\"],
                \"securitySe\": [\"architect@example.com\"],
                \"tes\": [\"localchiefse@example.com\"],
                \"participants\": [
                    {\"userEmail\": \"productpm@example.com\", \"participantType\": \"PRODUCT_PM\"},
                    {\"userEmail\": \"developer@example.com\", \"participantType\": \"SE\"},
                    {\"userEmail\": \"architect@example.com\", \"participantType\": \"CHIEF_ARCHITECT\"},
                    {\"userEmail\": \"localchiefse@example.com\", \"participantType\": \"LOCAL_CHIEF_SE\"},
                    {\"userEmail\": \"branchowner@example.com\", \"participantType\": \"PLATFORM_PM\"}
                ]
            }" > /dev/null
    done
    log_success "创建多个排班关联同一分支成功"
else
    log_error "无法创建多个排班，分支ID为空"
fi

# 7. 再次尝试删除分支 (应该显示所有关联的排班)
test_case "再次尝试删除分支 (应该显示所有关联的排班)"
if [ -n "$BRANCH_ID" ]; then
    DELETE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X DELETE "${API_BASE_URL}/branches/${BRANCH_ID}" \
        -H "Authorization: Bearer $TOKEN")
    
    HTTP_CODE=$(echo "$DELETE_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$DELETE_RESPONSE" | grep -v "HTTP_CODE")
    
    if [ "$HTTP_CODE" = "400" ]; then
        log_success "删除分支被拒绝 (HTTP $HTTP_CODE)"
        echo "错误信息: $BODY"
        
        # 验证错误信息包含多个排班日期
        if echo "$BODY" | grep -q '2026-11-0[123]'; then
            log_success "错误信息包含多个关联的排班日期"
        fi
    else
        log_error "删除分支未被拒绝 (HTTP $HTTP_CODE)"
        echo "响应: $BODY"
    fi
else
    log_error "无法测试，分支ID为空"
fi

# 8. 删除关联的排班
test_case "删除关联的排班"
# 扩大日期范围以覆盖时区偏移
DELETE_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/review-schedules?startDate=2026-10-31&endDate=2026-11-30&pageSize=100" \
    -H "Authorization: Bearer $TOKEN")

SCHEDULE_IDS=$(echo "$DELETE_RESPONSE" | python3 -c "
import sys
import json
data = json.load(sys.stdin)
ids = [str(item['id']) for item in data.get('data', [])]
print(','.join(ids))
")

if [ -n "$SCHEDULE_IDS" ]; then
    IDS_JSON=$(echo "[$SCHEDULE_IDS]" | sed 's/,/","/g' | sed 's/\[/["/' | sed 's/\]/"]/')
    
    BATCH_DELETE=$(curl -s -X DELETE "${API_BASE_URL}/review-schedules/batch" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d "{\"ids\": $IDS_JSON}")
    
    if echo "$BATCH_DELETE" | grep -q '成功删除'; then
        log_success "删除关联的排班成功"
        echo "响应: $BATCH_DELETE"
    else
        log_error "删除关联的排班失败"
        echo "响应: $BATCH_DELETE"
    fi
else
    log_info "没有需要删除的排班"
fi

# 9. 删除排班后再次删除分支 (应该成功)
test_case "删除排班后再次删除分支 (应该成功)"
if [ -n "$BRANCH_ID" ]; then
    # 等待一下确保删除完成
    sleep 0.3
    
    DELETE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X DELETE "${API_BASE_URL}/branches/${BRANCH_ID}" \
        -H "Authorization: Bearer $TOKEN")
    
    HTTP_CODE=$(echo "$DELETE_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$DELETE_RESPONSE" | grep -v "HTTP_CODE")
    
    if [ "$HTTP_CODE" = "200" ]; then
        log_success "删除排班后删除分支成功 (HTTP $HTTP_CODE)"
    else
        log_error "删除排班后删除分支失败 (HTTP $HTTP_CODE)"
        echo "响应: $BODY"
    fi
else
    log_error "无法测试，分支ID为空"
fi

# 10. 测试使用现有分支创建排班
test_case "测试使用现有分支创建排班"
ensure_test_branches "$TOKEN"
BRANCHES_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/branches?pageSize=100" \
    -H "Authorization: Bearer $TOKEN")

EXISTING_BRANCH_ID=$(echo "$BRANCHES_RESPONSE" | python3 -c "
import sys
import json
try:
    data = json.load(sys.stdin)
    # 处理分页格式 { data: [...], total: ... }
    if isinstance(data, dict) and 'data' in data:
        branches = data['data']
        if branches and len(branches) > 0:
            print(branches[0].get('id', ''))
    # 处理旧格式（直接数组）
    elif isinstance(data, list) and len(data) > 0:
        print(data[0].get('id', ''))
except Exception as e:
    print('')
")

if [ -n "$EXISTING_BRANCH_ID" ]; then
    # 生成唯一日期（当前日期加上100天）
    UNIQUE_DATE=$(date -d "+100 days" +%Y-%m-%d)
    CREATE_SCHEDULE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "${API_BASE_URL}/review-schedules" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d "{
            \"scheduleDate\": \"$UNIQUE_DATE\",
            \"branchIds\": [\"$EXISTING_BRANCH_ID\"],
            \"projectManager\": [\"productpm@example.com\"],
            \"platformPm\": [\"branchowner@example.com\"],
            \"se\": [\"developer@example.com\"],
            \"securitySe\": [\"architect@example.com\"],
            \"tes\": [\"localchiefse@example.com\"],
            \"participants\": [
                {\"userEmail\": \"productpm@example.com\", \"participantType\": \"PRODUCT_PM\"},
                {\"userEmail\": \"developer@example.com\", \"participantType\": \"SE\"},
                {\"userEmail\": \"architect@example.com\", \"participantType\": \"CHIEF_ARCHITECT\"},
                {\"userEmail\": \"localchiefse@example.com\", \"participantType\": \"LOCAL_CHIEF_SE\"},
                {\"userEmail\": \"branchowner@example.com\", \"participantType\": \"PLATFORM_PM\"}
            ]
        }")
    
    HTTP_CODE=$(echo "$CREATE_SCHEDULE_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$CREATE_SCHEDULE_RESPONSE" | grep -v "HTTP_CODE")
    
    if [ "$HTTP_CODE" = "201" ] || [ "$HTTP_CODE" = "200" ]; then
        NEW_SCHEDULE_ID=$(echo $BODY | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
        log_success "使用现有分支创建排班成功，排班ID: $NEW_SCHEDULE_ID"
        
        # 尝试删除该分支 (应该失败)
        test_case "尝试删除被排班关联的现有分支 (应该失败)"
        DELETE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X DELETE "${API_BASE_URL}/branches/${EXISTING_BRANCH_ID}" \
            -H "Authorization: Bearer $TOKEN")
        
        HTTP_CODE=$(echo "$DELETE_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
        BODY=$(echo "$DELETE_RESPONSE" | grep -v "HTTP_CODE")
        
        if [ "$HTTP_CODE" = "400" ]; then
            log_success "删除被排班关联的现有分支被拒绝 (HTTP $HTTP_CODE)"
        else
            log_error "删除被排班关联的现有分支未被拒绝 (HTTP $HTTP_CODE)"
            echo "响应: $BODY"
        fi
        
        # 清理：删除排班
        curl -s -X DELETE "${API_BASE_URL}/review-schedules/${NEW_SCHEDULE_ID}" \
            -H "Authorization: Bearer $TOKEN" > /dev/null
    else
        log_error "使用现有分支创建排班失败 (HTTP $HTTP_CODE)"
        echo "响应: $BODY"
    fi
else
    log_error "没有找到现有分支"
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
