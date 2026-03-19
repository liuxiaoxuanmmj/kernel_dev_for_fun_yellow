#!/bin/bash
# 测试新增角色的用户创建和登录

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

print_header "测试新增角色用户创建和登录"

# 登录获取管理员token
LOGIN_RESPONSE=$(login_and_get_token)
ADMIN_TOKEN=$(extract_token "$LOGIN_RESPONSE")

if [ -z "$ADMIN_TOKEN" ]; then
    print_failure "管理员登录失败"
    exit 1
fi
print_success "管理员登录成功"

# 测试数据
NEW_ROLES=("PROJECT_MANAGER" "COMMERCIAL_REVIEW_SE" "PLATFORM_PM" "SECURITY_SE" "TSE")
ROLE_LABELS=("项目经理" "商分评审SE" "基础平台项目经理" "安全系统工程师" "测试系统工程师")

for i in "${!NEW_ROLES[@]}"; do
    ROLE="${NEW_ROLES[$i]}"
    LABEL="${ROLE_LABELS[$i]}"
    USER_ID="TEST_${ROLE}_002"
    USERNAME="测试${LABEL}2"
    EMAIL="test_${ROLE,,}2@example.com"
    
    echo ""
    echo "========================================"
    echo "测试 ${LABEL} (${ROLE}) 角色"
    echo "========================================"
    
    # 创建用户
    echo "1. 创建${LABEL}用户..."
    CREATE_RESPONSE=$(curl -s -X POST "${API_BASE_URL}/users" \
        -H "Authorization: Bearer ${ADMIN_TOKEN}" \
        -H "Content-Type: application/json" \
        -d "{
            \"id\": \"${USER_ID}\",
            \"username\": \"${USERNAME}\",
            \"email\": \"${EMAIL}\",
            \"password\": \"test123456\",
            \"role\": \"${ROLE}\"
        }")
    
    if echo "$CREATE_RESPONSE" | jq -e '.id' > /dev/null 2>&1; then
        print_success "${LABEL}用户创建成功"
        echo "   用户ID: $(echo "$CREATE_RESPONSE" | jq -r '.id')"
        echo "   用户名: $(echo "$CREATE_RESPONSE" | jq -r '.username')"
        echo "   角色: $(echo "$CREATE_RESPONSE" | jq -r '.role')"
    else
        print_failure "${LABEL}用户创建失败"
        echo "$CREATE_RESPONSE" | jq .
        continue
    fi
    
    # 验证用户角色
    echo "2. 验证用户角色..."
    USER_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/users/${USER_ID}" \
        -H "Authorization: Bearer ${ADMIN_TOKEN}")
    
    ACTUAL_ROLE=$(echo "$USER_RESPONSE" | jq -r '.role')
    if [ "$ACTUAL_ROLE" = "$ROLE" ]; then
        print_success "角色验证通过: ${ACTUAL_ROLE}"
    else
        print_failure "角色验证失败: 期望 ${ROLE}, 实际 ${ACTUAL_ROLE}"
    fi
done

# 测试使用seed用户登录（使用email登录）
echo ""
echo "========================================"
echo "测试seed用户登录（使用email）"
echo "========================================"

SEED_USERS=(
    "projectmanager@example.com:test123456:PROJECT_MANAGER:项目经理"
    "commercialreviewse@example.com:test123456:COMMERCIAL_REVIEW_SE:商分评审SE"
    "platformpm@example.com:test123456:PLATFORM_PM:基础平台项目经理"
    "securityse@example.com:test123456:SECURITY_SE:安全系统工程师"
    "tse@example.com:test123456:TSE:测试系统工程师"
)

for USER_INFO in "${SEED_USERS[@]}"; do
    IFS=':' read -r EMAIL PASSWORD ROLE LABEL <<< "$USER_INFO"
    
    echo ""
    echo "测试 ${LABEL} (${ROLE}) 登录..."
    
    LOGIN_RESP=$(curl -s -X POST "${API_BASE_URL}/auth/login" \
        -H "Content-Type: application/json" \
        -d "{
            \"username\": \"${EMAIL}\",
            \"password\": \"${PASSWORD}\"
        }")
    
    if echo "$LOGIN_RESP" | jq -e '.access_token' > /dev/null 2>&1; then
        print_success "${LABEL}登录成功"
        ACTUAL_ROLE=$(echo "$LOGIN_RESP" | jq -r '.user.role')
        if [ "$ACTUAL_ROLE" = "$ROLE" ]; then
            print_success "登录用户角色正确: ${ACTUAL_ROLE}"
        else
            print_failure "登录用户角色错误: 期望 ${ROLE}, 实际 ${ACTUAL_ROLE}"
        fi
    else
        print_failure "${LABEL}登录失败"
        echo "$LOGIN_RESP" | jq .
    fi
done

print_test_passed "新增角色测试"
