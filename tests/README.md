# 测试用例说明文档 - OS内核质量服务平台

本目录包含用于测试OS内核质量服务平台的测试用例。
新增测试用例必须放置在tests/目录下面
## 目录结构

```
tests/
├── common.sh              # Bash测试公共函数
├── common.ts              # TypeScript测试公共函数
├── run-all-tests.sh       # 运行所有测试用例
├── analyze-results.sh     # 分析测试结果
├── results/               # 测试结果目录（自动创建）
│   ├── auth-login.out    # 登录测试结果
│   ├── api-projects.out  # API项目测试结果
│   ├── api-mr-create.out # API新增MR测试结果
│   ├── api-mr-branches.out # MR分支关联测试结果
│   ├── api-mr-impact-factors.out # MR影响因素测试结果
│   ├── api-mr-update-comprehensive.out # MR综合更新测试结果
│   ├── api-mr-review-dates.out # MR日期字段测试结果
│   ├── api-mr-date-filter.out # MR日期筛选测试结果
│   ├── api-user-create.out # API用户新增测试结果
│   ├── api-user-update.out # API用户更新测试结果
│   ├── database-user.out # 数据库用户测试结果
│   ├── database-projects.out # 数据库项目测试结果
│   ├── database-mr-schema.out # 数据库MR Schema测试结果
│   ├── ALL.out           # 所有测试汇总结果
│   └── ANALYSIS_REPORT.out # 测试结果分析报告
├── auth/
│   └── auth-login.sh     # 用户登录功能测试
├── api/
│   ├── api-system-info.sh  # 系统信息API接口测试
│   ├── api-projects.sh   # API项目接口测试
│   ├── api-mr-create.sh  # API新增MR功能测试
│   ├── api-mr-branches.sh # MR分支关联功能测试
│   ├── api-mr-impact-factors.sh # MR影响因素功能测试
│   ├── api-mr-impact-factors-fix.sh # MR影响因素输入框修复测试
│   ├── api-mr-creator-display.sh # MR创建人显示格式测试
│   ├── api-mr-permission.sh # MR权限控制测试
│   ├── api-mr-update-comprehensive.sh # MR综合更新功能测试
│   ├── api-mr-review-dates.sh # MR日期字段专项测试
│   ├── api-mr-date-filter.sh # MR日期筛选专项测试
│   ├── api-mr-local-chief-se.sh # MR创建时属地SE分配专项测试
│   ├── api-mr-hione-main-exclude.sh # hione_main分支排除验证测试
│   ├── api-user-create.sh # API用户新增功能测试
│   ├── api-user-update.sh # API用户更新功能测试
│   ├── api-feedback-count.sh # 意见数量统计功能测试
│   ├── api-feedback-module.sh # 意见模块配置CRUD测试
│   ├── api-syscall-custom-field-version-arch.sh # Syscall自定义字段值版本架构维度测试
│   ├── api-syscall-support-comparison.sh # Syscall版本对比功能测试
│   ├── api-syscall-support-crud.sh # Syscall Support CRUD完整功能测试
│   ├── api-syscall-import-custom-fields.sh # Syscall导入Excel含自定义字段列测试
│   ├── api-nodes.sh       # API节点管理接口测试
│   └── test-file-export.sh # 文件分析导出功能测试
├── database/
     ├── database-user.ts   # 数据库用户验证测试
     ├── database-projects.ts # 数据库项目查询测试
     └── database-mr-schema.ts # 数据库MR Schema验证测试
├── test_ai_agent_api.sh   # AI智能体API测试
├── test-syscall-custom-fields.sh # Syscall自定义字段API测试
└── frontend/              # 前端测试目录
```

## 使用方法

## 测试用户信息

系统提供了多个测试用户用于登录和测试：

### ADMINISTRATOR用户
- 用户名: `testuser`
- 密码: `test123456`
- 角色: `ADMINISTRATOR`

### XM用户
- 用户名: `xmuser`
- 密码: `test123456`
- 角色: `XM`

### DEVELOPER用户
- 用户名: `developuser`
- 密码: `test123456`
- 角色: `DEVELOPER`

## 测试用例分类

### 认证测试 (auth/)

#### 用户登录功能测试 (auth/auth-login.sh)

**测试内容：**
- 测试登录接口
- 测试获取当前用户信息
- 测试访问受保护的项目接口

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./tests/auth/auth-login.sh
```

**预期结果：**
- 登录成功并获取到Token
- 成功获取当前用户信息
- 成功访问受保护项目接口

### API接口测试 (api/)

#### 系统信息API接口测试 (api/api-system-info.sh)

**测试内容：**
- 测试系统信息接口HTTP状态码
- 验证JSON数据结构完整性
- 验证版本格式（vX.Y.Z 或 vX.Y.Z-hash）
- 验证启动时间格式（YYYY-MM-DD HH:mm:ss）
- 验证运行时间格式（X天 Y小时 Z分钟）
- 验证运行时间非零
- 验证时间戳有效性

**使用方法：**
```bash
cd /home/gxn/kernel_dev_for_fun
./tests/api/api-system-info.sh
```

**预期结果：**
- HTTP状态码200
- JSON数据结构完整
- 版本格式正确（包含Git哈希值）
- 启动时间格式正确
- 运行时间格式正确且大于0
- 时间戳在合理范围内

#### API项目接口测试 (api/api-projects.sh)

**测试内容：**
- 登录获取Token
- 访问项目接口并验证HTTP状态码

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./tests/api/api-projects.sh
```

**预期结果：**
- 登录成功
- 项目接口返回200状态码

#### API新增MR功能测试 (api/api-mr-create.sh)
**测试内容：**
- 登录获取Token
- 获取项目列表（用于获取项目ID）
- 创建新的MR记录
- 查询刚创建的MR记录
- 获取用户MR列表验证

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./tests/api/api-mr-create.sh
```

**预期结果：**
- 登录成功
- 成功获取项目ID
- 新增MR记录成功（返回201状态码）
- 查询MR记录成功
- 获取用户MR列表成功

#### MR日期字段专项测试 (api/api-mr-review-dates.sh)

**测试内容：**
- 登录获取Token
- 创建MR设置两个有效日期（商评日期、主干评审日期）
- 创建MR只设置商评日期（预期400错误）
- 创建MR只设置主干评审日期（预期400错误）
- 创建MR不设置日期（预期400错误）
- 创建MR日期格式非法（预期400错误）
- 更新MR日期字段
- 按商评日期范围筛选
- 按主干评审日期范围筛选
- 同时按两个日期范围筛选
- 边界场景测试（闰年日期、极端未来日期、时区处理）

**使用方法：**
```bash
cd /home/chen/kernel_dev_for_fun
./tests/api/api-mr-review-dates.sh
```

**预期结果：**
- 登录成功
- 创建MR设置两个有效日期成功（返回201状态码）
- 必填校验正确返回400错误
- 日期格式校验正确返回400错误
- 更新MR日期字段成功（返回200状态码）
- 日期筛选功能正常
- 边界场景测试通过

#### MR日期筛选专项测试 (api/api-mr-date-filter.sh)

**测试内容：**
- 登录获取Token
- 创建多条MR记录用于筛选测试
- 按商评日期范围筛选
- 按主干评审日期范围筛选
- 同时按两个日期范围筛选（AND逻辑）
- 只设置startDate筛选
- 只设置endDate筛选
- 日期范围边界值测试
- 无匹配结果的日期范围测试

**使用方法：**
```bash
cd /home/chen/kernel_dev_for_fun
./tests/api/api-mr-date-filter.sh
```

**预期结果：**
- 登录成功
- 创建测试MR记录成功
- 商评日期筛选功能正常
- 主干评审日期筛选功能正常
- 组合日期筛选功能正常（AND逻辑）
- 单边界筛选功能正常
- 边界值测试通过
- 测试数据清理成功

#### Syscall支持字段过滤功能测试 (api/api-syscall-support-filter.sh)

**测试内容：**
- 登录获取Token
- 创建isSupported=true, supportLevel=CONSISTENT的记录
- 创建isSupported=true, supportLevel=DIFFERENT的记录
- 创建isSupported=false, supportLevel=UNSUPPORTED的记录
- 创建无support记录的数据（空白状态）
- 按版本和架构查询，验证support数据正确返回
- 验证isSupported字段正确存储（true/false）
- 验证differenceDesc字段正确存储
- 验证remark字段正确存储
- 测试isSupported=false时supportLevel联动为UNSUPPORTED
- 测试批量更新support字段（support/batch-update接口）
- 验证无support记录的数据状态（前端过滤时显示为空白）

**使用方法：**
```bash
cd /home/huawei/kernel_dev_for_fun
./tests/api/api-syscall-support-filter.sh
```

**预期结果：**
- 登录成功
- 各类型support记录创建成功
- isSupported字段true/false正确存储和返回
- supportLevel字段CONSISTENT/DIFFERENT/UNSUPPORTED正确存储
- differenceDesc和remark字段正确存储
- isSupported=false联动supportLevel=UNSUPPORTED验证通过
- 批量更新support字段功能正常
- 无support记录的数据正确显示为空白状态
- 测试数据清理成功

#### MR创建时属地SE分配专项测试 (api/api-mr-local-chief-se.sh)

**测试内容：**
- 登录获取Token（有责任组和属地SE的用户）
- 正常场景：创建MR并验证属地SE成为评审人
- 异常场景：无责任组用户创建MR应被阻止
- 异常场景：责任组无属地SE时创建MR应被阻止
- 验证错误提示信息包含"请联系PL为您所属的责任组配置属地SE"

**使用方法：**
```bash
cd /home/chen/kernel_dev_for_fun
./tests/api/api-mr-local-chief-se.sh
```

**预期结果：**
- 登录成功
- 正常用户创建MR成功
- 主干评审记录自动创建
- 评审人分配为属地SE
- 无责任组用户创建MR被正确阻止（400错误）
- 错误提示信息正确

#### hione_main分支排除验证测试 (api/api-mr-hione-main-exclude.sh)

**测试内容：**
- 登录获取Token
- 获取所有活跃分支列表
- 验证hione_main分支存在于系统中
- 验证hione_dev分支存在（MR创建必需）
- 验证分支数据结构完整性
- 说明前端过滤逻辑（排除hione_dev、hione_main、hmcc）

**使用方法：**
```bash
cd /home/chen/kernel_dev_for_fun
./tests/api/api-mr-hione-main-exclude.sh
```

**预期结果：**
- 登录成功
- hione_main分支存在于系统中
- 前端正确过滤，不在"其他分支MR"选择器中显示
- API返回完整的分支列表

#### MR影响因素输入框修复测试 (api/api-mr-impact-factors-fix.sh)

**测试内容：**
- 登录获取Token
- 创建MR测试兼容性影响因素
- 创建MR测试一致性影响因素
- 创建MR测试多个影响因素
- 验证影响因素数据正确保存

**使用方法：**
```bash
cd /home/chen/kernel_dev_for_fun
./tests/api/api-mr-impact-factors-fix.sh
```

**预期结果：**
- 登录成功
- 兼容性影响因素验证通过
- 一致性影响因素验证通过
- 多个影响因素验证通过
- 测试数据清理成功

#### MR创建人显示格式测试 (api/api-mr-creator-display.sh)

**测试内容：**
- 登录获取Token
- 获取当前用户信息
- 创建MR
- 查询MR详情验证创建人信息
- 查询MR列表验证创建人显示
- 验证创建人信息正确性

**使用方法：**
```bash
cd /home/chen/kernel_dev_for_fun
./tests/api/api-mr-creator-display.sh
```

**预期结果：**
- 登录成功
- MR详情包含User对象
- 创建人信息验证通过
- 创建人显示格式为"姓名 工号"
- 测试数据清理成功

#### MR权限控制测试 (api/api-mr-permission.sh)

**测试内容：**
- ADMINISTRATOR用户登录
- DEVELOPER用户登录
- 测试DEVELOPER编辑自己的MR（应该成功）
- 测试ADMINISTRATOR编辑其他人的MR（应该成功）
- 测试DEVELOPER尝试编辑ADMINISTRATOR的MR（应该失败，返回403）
- 测试DEVELOPER删除自己的MR（应该成功）
- 测试ADMINISTRATOR删除其他人的MR（应该成功）
- 测试DEVELOPER尝试删除ADMINISTRATOR的MR（应该失败，返回403）

**使用方法：**
```bash
cd /home/chen/kernel_dev_for_fun
./tests/api/api-mr-permission.sh
```

**预期结果：**
- ADMINISTRATOR登录成功
- DEVELOPER登录成功
- DEVELOPER编辑自己的MR成功（HTTP 200）
- ADMINISTRATOR编辑其他人的MR成功（HTTP 200）
- DEVELOPER编辑ADMINISTRATOR的MR被拒绝（HTTP 403）
- DEVELOPER删除自己的MR成功（HTTP 200）
- ADMINISTRATOR删除其他人的MR成功（HTTP 200）
- DEVELOPER删除ADMINISTRATOR的MR被拒绝（HTTP 403）
- 测试数据清理成功

#### API用户新增功能测试 (api/api-user-create.sh)

**测试内容：**
- 登录获取Token
- 新增用户（指定用户id、用户名、邮箱、密码、角色）
- 验证用户创建成功
- 使用新用户登录验证
- 清理测试数据

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./tests/api/api-user-create.sh
```

**预期结果：**
- 登录成功
- 用户新增成功
- 用户信息验证成功
- 新用户登录成功
- 测试数据清理成功

#### 新增角色用户创建和登录测试 (api/api-user-create-new-roles.sh)

**测试内容：**
- 登录获取Token
- 创建5种新角色用户（PROJECT_MANAGER、COMMERCIAL_REVIEW_SE、PLATFORM_PM、SECURITY_SE、TSE）
- 验证用户角色正确
- 使用seed用户登录验证（使用email登录）
- 验证登录用户角色正确

**使用方法：**
```bash
cd /home/chen/kernel_dev_for_fun
./tests/api/api-user-create-new-roles.sh
```

**预期结果：**
- 登录成功
- 5种新角色用户创建成功
- 角色验证通过
- seed用户登录成功
- 登录用户角色正确

#### API用户更新功能测试 (api/api-user-update.sh)

**测试内容：**
- 登录获取Token
- 创建测试用户
- 修改用户密码
- 使用新密码登录验证
- 修改用户角色
- 验证角色修改成功
- 清理测试数据

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./tests/api/api-user-update.sh
```

**预期结果：**
- 登录成功
- 密码修改成功
- 新密码登录成功
- 角色修改成功
- 角色验证成功
- 测试数据清理成功

#### 责任组管理页面添加成员Tab页默认加载测试 (api/api-group-member-default-load.sh)

**测试内容：**
- 登录获取Token
- 获取责任组列表
- 测试搜索用户API - 空关键词(默认加载)
- 测试搜索用户API - 带关键词
- 测试搜索用户API - 分页功能
- 测试获取责任组成员

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./tests/api/api-group-member-default-load.sh
```

**预期结果：**
- 登录成功
- 获取责任组列表成功
- 空关键词搜索返回所有用户(支持默认加载)
- 带关键词搜索返回匹配用户
- 分页功能正常
- 获取责任组成员成功

#### 项目列表分页API测试 (api/api-project-pagination.sh)

**测试内容：**
- 登录获取Token
- 获取项目列表（默认分页）
- 获取项目列表（指定分页参数 page=2, pageSize=5）
- 获取项目MR列表（分页）
- 验证项目数据包含mrCount和memberCount字段

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./tests/api/api-project-pagination.sh
```

**预期结果：**
- 登录成功
- 默认分页返回正确的数据结构（data, total, page, pageSize）
- 指定分页参数正确应用
- 项目MR列表分页功能正常
- 项目数据包含mrCount和memberCount字段

#### 前端用户编辑测试 (api/frontend-user-edit.sh)

**测试内容：**
- 登录获取Token
- 创建测试用户
- 测试编辑用户（不传密码，模拟前端留空）
- 测试编辑用户（传空密码，模拟前端清空密码）
- 测试编辑用户（传有效密码）
- 测试使用新密码登录
- 清理测试数据

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./tests/api/frontend-user-edit.sh
```

**预期结果：**
- 登录成功
- 测试用户创建成功
- 编辑用户成功（不传密码）
- 编辑用户成功（传空密码）
- 编辑用户成功（传有效密码）
- 新密码登录成功
- 测试数据清理成功

#### XM团队管理功能测试 (api/api-xmteam.sh)

**测试内容：**
- ADMINISTRATOR用户登录
- DEVELOPER用户登录验证
- 创建XM角色测试用户
- XM用户登录
- 创建XM团队（ADMINISTRATOR权限）
- 验证新增团队默认active=true
- 创建XM团队（XM权限，指定自己为XM）
- 创建XM团队（名称重复校验）
- 查询XM团队列表（全部）
- 查询XM团队列表（仅有效）
- 查询单个XM团队
- 查询XM用户列表
- 更新XM团队（XM权限，只能更新自己率领的团队）
- 更新XM团队（XM权限，尝试更新不属于自己的团队）
- 删除XM团队（XM权限，尝试删除不属于自己的团队）
- 删除XM团队（ADMINISTRATOR权限，软删除团队）
- 验证团队已被软删除（active=false）
- DEVELOPER用户无权限创建XM团队
- 清理测试数据

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./tests/api/api-xmteam.sh
```

**预期结果：**
- ADMINISTRATOR登录成功
- DEVELOPER登录成功
- XM用户创建成功
- XM用户登录成功
- ADMINISTRATOR创建XM团队成功
- 新增团队默认active=true
- XM创建XM团队成功
- 名称重复校验成功（返回409）
- 查询XM团队列表（全部）成功
- 查询XM团队列表（仅有效）成功
- 查询单个XM团队成功
- 查询XM用户列表成功
- XM更新自己率领的团队成功
- 权限校验成功（XM无法更新不属于自己的团队，返回403）
- 权限校验成功（XM无法删除不属于自己的团队，返回403）
- ADMINISTRATOR删除XM团队成功（软删除）
- 团队已被软删除（active=false）
- DEVELOPER无权限创建XM团队（返回403）
- 测试数据清理成功

#### API项目MR数量和详情测试 (api/api-project-mr-count.sh)

**测试内容：**
- 登录获取Token
- 获取项目列表
- 提取第一个项目ID
- 获取项目的MR列表
- 验证MR数量
- 验证MR详情数据完整性

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./tests/api/api-project-mr-count.sh
```

**预期结果：**
- 登录成功
- 成功获取项目列表
- 成功提取项目ID
- 成功获取项目MR列表
- MR数量验证通过
- MR详情数据完整性验证通过

#### 文件分析导出功能测试 (api/test-file-export.sh)

**测试内容：**
- 登录获取Token
- 获取文件分析记录列表
- 获取文件分析记录详情
- 测试导出表数据为Excel功能
- 验证Excel文件格式
- 验证导出功能性能（流式导出）

**使用方法：**
```bash
cd /home/gxn/kernel_dev_for_fun
./tests/api/test-file-export.sh
```

**预期结果：**
- 登录成功
- 成功获取文件分析记录列表
- 成功获取文件分析记录详情
- 导出功能返回200状态码
- 导出的Excel文件格式正确
- 流式导出功能支持大数据量（无内存溢出）

#### API节点管理接口测试 (api/api-nodes.sh)

**测试内容：**
- 登录获取Token
- 创建节点（含hostname、ipAddress、SSH配置等）
- 查询所有节点列表
- 查询单个节点详情
- 更新节点信息
- 节点心跳
- 查询在线节点
- 查询空闲节点
- 选择最佳Worker节点
- 获取节点负载统计
- 节点上报负载信息
- 获取节点负载历史
- 计算节点负载评分
- 删除节点（清理测试数据）

**使用方法：**
```bash
cd /home/libo/kernel_dev_for_fun
./tests/api/api-nodes.sh
```

**预期结果：**
- 登录成功
- 创建节点成功
- 查询节点列表成功
- 查询节点详情成功，hostname正确
- 更新节点信息成功
- 节点心跳成功
- 查询在线节点成功
- 查询空闲节点成功
- 选择Worker节点接口正常
- 获取节点负载统计成功
- 节点上报负载信息成功
- 获取节点负载历史成功
- 计算节点负载评分成功
- 删除节点成功

#### AI智能体API测试 (test_ai_agent_api.sh)

**测试内容：**
- 登录获取Token
- 获取智能体运行状态
- 获取智能体统计数据
- 获取任务列表
- 创建用例生成任务
- 创建用例审查任务
- 创建代码修复任务
- 按类型筛选任务
- 分页查询任务

**使用方法：**
```bash
cd /home/huawei/kernel_dev_for_fun
./tests/test_ai_agent_api.sh
```

**预期结果：**
- 登录成功
- 获取智能体状态成功
- 获取统计数据成功
- 获取任务列表成功
- 创建任务成功
- 筛选任务成功
- 分页查询成功

#### 特定用户编辑测试 (api/specific-user-edit.sh)

**测试内容：**
- 登录获取Token
- 检查用户是否存在（不存在则创建）
- 测试编辑用户（使用PATCH方法）
- 测试前端使用的PATCH方法（模拟前端请求）

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./tests/api/specific-user-edit.sh
```

**预期结果：**
- 登录成功
- 用户存在或创建成功
- 编辑用户成功（使用PATCH方法）
- 前端编辑用户成功

### 数据库测试 (database/)

#### 数据库用户验证测试 (database/database-user.ts)

**测试内容：**
- 查询数据库中的测试用户
- 验证密码是否正确加密

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun/tests/database
npx ts-node database-user.ts
```

**预期结果：**
- 成功查询到测试用户
- 密码验证通过

#### 数据库项目查询测试 (database/database-projects.ts)

**测试内容：**
- 查询数据库中的项目数据
- 验证数据完整性

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun/tests/database
npx ts-node database-projects.ts
```

**预期结果：**
- 成功查询项目数据
- 数据验证通过

## 一键执行所有测试用例

### 使用归一化脚本执行所有测试

```bash
cd /home/guoxuenan/kernel_dev_for_fun
./tests/run-all-tests.sh
```

### 执行特定目录的测试用例

```bash
cd /home/guoxuenan/kernel_dev_for_fun

# 只执行认证测试
./tests/run-all-tests.sh auth

# 只执行API测试
./tests/run-all-tests.sh api

# 只执行数据库测试
./tests/run-all-tests.sh database

# 执行多个目录的测试
./tests/run-all-tests.sh auth api
```

### 脚本特性

`run-all-tests.sh` 脚本具有以下特性：

1. **自动识别测试类型**
   - `.sh` 后缀的文件使用 `bash` 执行
   - `.ts` 后缀的文件使用 `npx ts-node` 执行
   - `.spec.ts` 后缀的文件使用 `npx playwright test` 执行

2. **分阶段并发执行**
   - 阶段1：并发执行普通API测试（最大并发数: 10）
   - 阶段2：串行执行重度操作测试 + 并发执行Playwright测试（最大并发数: 2）
   - 使用 `--sequential` 参数可切换为全串行执行

3. **灵活的执行方式**
   - 无参数：执行所有测试目录下的所有测试用例（并发模式）
   - `--sequential`：串行执行所有测试用例
   - 带目录名参数：执行指定目录下的测试用例

4. **自动扫描测试文件**
   - 自动扫描指定目录下的所有 `.sh` 和 `.ts` 文件
   - 按文件名顺序执行测试用例

5. **清晰的测试报告**
   - 显示总测试用例数
   - 显示通过和失败的测试用例数量
   - 列出所有失败的测试用例名称

**测试报告示例：**
```
=========================================
测试执行报告
=========================================
总测试用例数: 4
通过: 4
失败: 0

=========================================
测试执行结果: 全部通过 ✓
=========================================
```

## 公共函数和工具

### Shell脚本公共函数 (common.sh)

所有 `.sh` 测试脚本都可以使用以下公共函数：

**输出函数：**
- `print_header(title)`: 打印测试标题
- `print_step(step, description)`: 打印测试步骤
- `print_success(message)`: 打印成功消息
- `print_failure(message)`: 打印失败消息
- `print_test_passed(test_name)`: 打印测试通过
- `print_test_failed(test_name)`: 打印测试失败
- `print_test_info()`: 打印测试用户信息

**认证函数：**
- `login_and_get_token()`: 登录并获取Token
- `extract_token(response)`: 从响应中提取Token
- `check_login_success(response)`: 检查登录是否成功
- `ensure_user_and_login(email, password, username, role)`: 确保用户存在并登录

**API请求函数：**
- `api_request(method, endpoint, token, data)`: 发送API请求
- `api_request_with_status(method, endpoint, token, data)`: 发送API请求并获取状态码
- `extract_http_code(response)`: 提取HTTP状态码
- `extract_response_body(response)`: 提取响应体

**测试数据管理函数：**
- `generate_unique_id()`: 生成唯一标识符（格式：test_时间戳_随机数）
- `create_test_user(username, password, role, token)`: 创建测试用户
- `delete_test_user(user_id, token)`: 删除测试用户
- `create_test_data(token, data_type)`: 创建通用测试数据（支持user、project类型）
- `cleanup_test_data(data_id, token, data_type)`: 清理测试数据
- `with_test_user(role, callback, token)`: 管理测试用户生命周期（自动创建和清理）

公共变量：
- `TEST_USERNAME`: 测试用户名
- `TEST_PASSWORD`: 测试密码
- `TEST_ROLE`: 测试用户角色
- `API_BASE_URL`: API基础URL

### TypeScript公共函数 (common.ts)

所有 `.ts` 测试脚本都可以使用以下公共函数和类：

**输出函数：**
- `printHeader(title)`: 打印测试标题
- `printStep(step, description)`: 打印测试步骤
- `printSuccess(message)`: 打印成功消息
- `printFailure(message)`: 打印失败消息
- `printTestPassed(testName)`: 打印测试通过
- `printTestFailed(testName)`: 打印测试失败
- `printTestInfo()`: 打印测试用户信息
- `withPrisma(callback)`: 使用Prisma客户端执行操作

**测试数据管理函数：**
- `generateUniqueId()`: 生成唯一标识符
- `createTestUser(role, token?)`: 创建测试用户
- `deleteTestUser(userId, token?)`: 删除测试用户
- `withTestUser(role, callback, token?)`: 管理测试用户生命周期（自动创建和清理）
- `createTestProject(name, description, token)`: 创建测试项目
- `deleteTestProject(projectId, token)`: 删除测试项目
- `withTestProject(name, description, token, callback)`: 管理测试项目生命周期
- `withTransaction(callback)`: 使用数据库事务执行操作

**常量：**
- `TEST_USERNAME`: 测试用户名
- `TEST_PASSWORD`: 测试密码
- `TEST_ROLE`: 测试用户角色
- `TEST_USER_ID`: 测试用户ID

**TestRunner类：**
```typescript
const runner = new TestRunner('测试用例名称');

runner.step('步骤描述');
runner.assert(条件, '成功消息', '失败消息');
runner.finish();
```

## 测试结果判断

每个测试用例都遵循以下结果判断标准：

- **通过 (✓)**: 测试用例执行成功，所有测试步骤都通过
- **失败 (✗)**: 测试用例执行失败，至少有一个测试步骤失败

测试用例通过退出码表示执行结果：
- `exit 0`: 测试通过
- `exit 1`: 测试失败

## 前置条件

在执行测试之前，请确保：

1. 后端服务器正在运行（默认端口：3000）
2. 数据库连接正常
3. Redis服务正在运行（如果需要）
4. 测试用户已存在于数据库中（可通过 `npx prisma db seed` 创建）

## 故障排除

如果测试失败，请检查：

1. **后端服务器状态**
   ```bash
   curl http://localhost:3000
   ```

2. **数据库连接**
   ```bash
   npx prisma db push
   ```

3. **测试用户是否存在**
   ```bash
   npx prisma db seed
   ```

4. **JWT配置**
   - 检查 `.env` 文件中的JWT密钥配置

5. **CORS配置**
   - 检查后端CORS配置是否允许测试请求

## 测试日志

测试执行过程中会输出详细的日志信息，包括：
- 测试用例名称
- 测试步骤描述
- 测试结果（通过/失败）
- 错误信息（如果失败）

### 前端测试 (frontend/)

#### 任务下发模块测试

**测试内容：**
- 获取本地设备列表
- 获取远程设备列表
- 获取测试用例前缀
- 获取测试用例套件
- 获取任务列表
- 提交任务
- 获取任务详情
- 获取任务状态

##### 获取本地设备列表测试 (frontend/task-dispatch-local-devices.sh)

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./tests/frontend/task-dispatch-local-devices.sh
```

**预期结果：**
- 登录成功
- 获取本地设备列表成功
- 返回数据包含success、devices、ip_address字段

##### 获取远程设备列表测试 (frontend/task-dispatch-remote-devices.sh)

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./tests/frontend/task-dispatch-remote-devices.sh
```

**预期结果：**
- 登录成功
- 获取远程设备列表成功
- 返回数据包含forwarders、total、online字段

##### 获取测试用例前缀测试 (frontend/task-dispatch-testcase-prefixes.sh)

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./tests/frontend/task-dispatch-testcase-prefixes.sh
```

**预期结果：**
- 登录成功
- 获取测试用例前缀列表成功
- 返回数据包含prefixes、total字段

##### 获取测试用例套件测试 (frontend/task-dispatch-testcase-suites.sh)

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./tests/frontend/task-dispatch-testcase-suites.sh
```

**预期结果：**
- 登录成功
- 获取套件列表成功
- 返回数据包含prefix、suites、total字段

##### 获取任务列表测试 (frontend/task-dispatch-tasks-list.sh)

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./tests/frontend/task-dispatch-tasks-list.sh
```

**预期结果：**
- 登录成功
- 获取任务列表成功
- 返回数据包含tasks、total字段

##### 提交任务测试 (frontend/task-dispatch-submit-task.sh)

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./tests/frontend/task-dispatch-submit-task.sh
```

**预期结果：**
- 登录成功
- 提交任务成功
- 返回数据包含task_id、device_id、status字段

##### 获取任务详情测试 (frontend/task-dispatch-task-detail.sh)

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./tests/frontend/task-dispatch-task-detail.sh
```

**预期结果：**
- 登录成功
- 获取任务详情成功
- 返回数据包含task_id、device_id、test_cases、status字段

##### 获取任务状态测试 (frontend/task-dispatch-task-status.sh)

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./tests/frontend/task-dispatch-task-status.sh
```

**预期结果：**
- 登录成功
- 获取任务状态成功
- 返回数据包含status字段

#### Playwright前端UI测试 (frontend/tests/)

任务下发、任务列表、任务详情模块的前端UI测试使用Playwright框架进行自动化测试。

**测试内容：**

##### 任务下发页面测试 (task-dispatch.spec.ts)
- 页面标题显示正确
- 设备类型切换按钮功能
- 本地设备和远程设备切换
- 刷新按钮功能
- 测试用例类型卡片显示（10种测试类型）
- 测试用例选择模态框
- 测试用例树形结构展开
- 测试用例懒加载
- 测试用例选择功能
- 已选内容面板
- 提交任务按钮
- 任务列表显示
- 导航功能
- 页面布局结构

##### 任务列表页面测试 (task-list.spec.ts)
- 页面标题显示正确
- 任务表格列显示
- 测试类型中文名称显示
- 任务状态颜色显示
- 任务详情导航
- 刷新按钮功能
- 过滤控件显示
- 状态过滤功能
- 任务ID搜索功能
- 搜索输入框清空
- 表格样式验证
- 分页功能
- 空任务列表处理

##### 任务详情页面测试 (task-detail.spec.ts)
- 页面标题显示正确
- 任务基本信息显示
- 任务ID、设备ID显示
- 任务状态标签显示
- 测试用例执行情况显示
- 测试用例表格列显示
- 返回按钮功能
- 刷新按钮功能
- 导航返回功能
- 网格布局验证
- 创建时间显示
- 测试用例数量显示
- 测试用例状态标签
- 分页功能

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun/frontend
npx playwright test tests/task-dispatch.spec.ts tests/task-list.spec.ts tests/task-detail.spec.ts --reporter=list
```

**预期结果：**
- 所有66个测试用例通过
- 页面元素正确渲染
- 按钮交互功能正常
- 导航功能正常

## 扩展测试用例

如需添加新的测试用例，请遵循以下规范：

1. 使用有意义的文件名（如 `user-api.sh` 或 `project-query.ts`）
2. 将测试用例放置在对应的分类目录中（auth/、api/、database/、frontend/）
3. 在测试用例中包含清晰的步骤说明
4. 使用统一的输出格式（✓ 表示通过，✗ 表示失败）
5. 使用正确的退出码（0表示成功，1表示失败）
6. 使用公共函数和工具避免代码重复
7. 更新本文档，添加新测试用例的说明

**注意：** 添加新的测试用例后，无需修改 `run-all-tests.sh` 脚本，它会自动扫描并执行新添加的测试用例。

## 版本历史

- **v1.0** (2026-02-25): 初始版本，包含4个基础测试用例
- **v1.1** (2026-02-25): 重构测试用例，增加分类目录结构
- **v2.0** (2026-02-25): 进一步重构，增加公共函数和自动扫描功能
- **v2.1** (2026-02-25): 去掉测试用例编号，简化命名
- **v2.2** (2026-03-05): 新增任务下发模块前端测试用例（8个）
- **v2.3** (2026-03-05): 新增Playwright前端UI测试用例（13个）
- **v2.4** (2026-03-06): 扩展Playwright前端UI测试用例，新增任务列表和任务详情页面测试，总计66个测试用例
- **v2.5** (2026-03-10): 新增XM团队管理功能测试用例,包含权限校验、CRUD操作等19个测试步骤,新增DEVELOPER用户登录测试
- **v2.6** (2026-03-11): 新增责任组管理页面添加成员Tab页默认加载测试用例,验证空关键词搜索、分页功能
- **v2.7** (2026-03-12): 新增MR页面表单改动测试用例，包含分支关联、影响因素、综合更新和数据库Schema验证测试
- **v2.8** (2026-03-12): 新增MR页面问题修复测试用例，包含影响因素输入框修复、创建人显示格式、权限控制测试
- **v2.9** (2026-03-16): 新增MR日期字段专项测试和日期筛选专项测试，更新api-mr-create.sh和api-mr-update-comprehensive.sh使用新的日期字段
- **v2.10** (2026-03-19): 新增项目列表分页API测试用例，验证项目列表分页功能和项目MR列表分页功能；重构责任组成员默认加载测试和项目列表分页测试，移动到api目录下
- **v2.11** (2026-03-19): 新增仪表盘统计API测试用例，验证仪表盘数据从数据库实时获取，修复前端硬编码数据问题
- **v3.0** (2026-03-17): 新增评审排班模块测试用例，包含CRUD测试、Excel导入测试、Excel导出测试、权限控制测试、模板下载测试、分支删除限制测试
- **v3.1** (2026-03-17): 评审排班模块测试用例更新，将5个与会人字段（项目经理、基础平台与会人、SE、安全SE、TSE）合并为统一的participants字段，Excel格式简化为4列
- **v3.2** (2026-03-19): 新增XM团队导入导出功能测试用例，包含模板下载、导出、正常导入、异常场景（重复名称、空名称、不存在的XM用户）、权限控制测试
- **v3.3** (2026-03-20): 新增数据一致性统计API测试用例，验证数据一致性任务详情页面的统计信息接口；重构评审记录表结构，将reviewerIds数组改为一对多关联表ReviewRecordReviewer，新增评审人管理API测试用例
- **v3.4** (2026-03-22): 新增MR创建自动创建主干评审记录测试用例，验证MR创建时自动创建HIONE_MAIN分支类型的评审记录，评审人为创建人责任组的属地SE
- **v3.5** (2026-04-01): 移除问题标签相关测试（前端已移除该功能），新增属地SE分配专项测试和hione_main分支排除验证测试
- **v3.5** (2026-03-28): 新增AI智能体API测试用例，包含智能体状态、统计数据、任务列表、创建任务、筛选任务、分页查询等8个测试步骤
- **v3.6** (2026-04-22): 新增主干评审拒绝级联测试用例，验证主干评审修改结论为拒绝/仅带小白鼠时自动拒绝商分评审记录，以及并发场景下的MR状态校验

#### 主干评审拒绝级联测试 (api/api-main-branch-review-reject-cascade.sh)

**测试内容：**
- 主干评审被拒绝时，MR状态为MOUSE_REVIEW_REJECTED，规划日期不重置
- 主干评审从通过改为拒绝时，自动拒绝商分评审记录，content填写原因
- 主干评审从通过改为仅带小白鼠时，自动拒绝商分评审记录，content填写原因
- 主干修改结论后，商分评审提交被拦截（MR状态校验）
- 主干修改结论后，商分评审撤回被拦截（MR状态校验）
- 主干修改结论后，商分评审转他人被拦截（MR状态校验）

**使用方法：**
```bash
cd /home/chen/kernel_dev_for_fun
./tests/api/api-main-branch-review-reject-cascade.sh
```

**预期结果：**
- MR状态正确更新
- 商分评审记录被自动拒绝
- 拒绝原因文案正确填写
- 并发场景下的操作被正确拦截

#### 修改评审结论分支场景测试 (frontend/bs-modify-conclusion.spec.ts)

**测试内容：**
- BS-013: 主干评审从通过改为拒绝（商分评审被自动拒绝）
- BS-014: 主干评审从通过改为仅带小白鼠（商分评审被自动拒绝）
- BS-015: 主干评审从仅带小白鼠改为通过（不创建商分ReviewRecord）
- BS-018: 主干评审修改结论后，商分评审提交被拦截

**使用方法：**
```bash
cd /home/chen/kernel_dev_for_fun/tests/frontend
npx playwright test bs-modify-conclusion.spec.ts
```

**预期结果：**
- MR状态正确更新
- 商分评审记录被自动拒绝
- 拒绝原因文案正确填写
- 修改结论后的商分操作被正确拦截

#### MR创建自动创建主干评审记录测试 (api/api-mr-auto-create-review.sh)

**测试内容：**
- 登录获取Token
- 获取项目列表和分支信息
- 获取责任组信息
- 创建MR并验证评审记录自动创建
- 验证评审记录的分支类型为HIONE_MAIN
- 验证评审记录的状态为PENDING
- 验证评审人为创建人责任组的SE
- 测试用户没有责任组的情况（应阻止创建MR）
- 测试责任组没有SE的情况（应阻止创建MR）
- 验证评审时间字段设置正确

**使用方法：**
```bash
cd /home/chen/kernel_dev_for_fun
./tests/api/api-mr-auto-create-review.sh
```

**预期结果：**
- 登录成功
- MR创建成功
- 主干评审记录自动创建
- 分支类型验证通过（HIONE_MAIN）
- 状态验证通过（PENDING）
- 评审人已分配
- 无责任组用户创建MR被正确阻止
- 评审时间字段设置正确

#### 数据一致性统计API测试 (api/api-consist-statistics.sh)

**测试内容：**
- 登录获取Token
- 获取任务列表
- 测试获取统计信息API
- 验证响应数据结构
- 测试清除统计缓存API
- 验证缓存清除响应

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./tests/api/api-consist-statistics.sh
```

**预期结果：**
- 登录成功
- 获取任务列表成功
- 统计API返回正确状态码
- 响应数据结构正确
- 缓存清除功能正常

#### 评审人管理API测试 (api/api-review-reviewers.sh)

**测试内容：**
- 登录获取Token
- 获取用户列表（用于选择评审人）
- 获取MR列表（用于创建评审）
- 创建评审记录（带多个评审人）
- 验证评审人数据正确存储
- 测试添加单个评审人
- 测试移除单个评审人
- 验证最终评审人列表
- 测试批量分配评审人
- 清理测试数据

**使用方法：**
```bash
cd /home/chen/kernel_dev_for_fun
./tests/api/api-review-reviewers.sh
```

**预期结果：**
- 登录成功
- 创建评审记录时可以同时指定多个评审人
- 评审人数据通过关联表正确存储
- 支持添加单个评审人
- 支持移除单个评审人
- 支持批量分配评审人
- 删除评审记录时级联删除评审人关联
- 测试数据清理成功

#### XM团队导入导出功能测试 (api/api-xmteam-import-export.sh)

**测试内容：**
- ADMINISTRATOR用户登录
- 创建XM角色测试用户
- 下载导入模板
- 导出全部团队
- 导出仅有效团队
- 创建测试Excel文件
- 正常导入功能测试
- 验证导入的团队数据
- 导入重复团队名称（应失败）
- 导入空团队名称（应失败）
- 导入不存在的XM用户（应失败）
- DEVELOPER用户无权限导入（返回403）
- DEVELOPER用户可以导出
- DEVELOPER用户可以下载模板
- 清理测试数据

**使用方法：**
```bash
cd /home/chen/kernel_dev_for_fun
./tests/api/api-xmteam-import-export.sh
```

**预期结果：**
- ADMINISTRATOR登录成功
- XM用户创建成功
- 下载导入模板成功
- 导出功能正常
- 正常导入成功
- 导入数据验证通过
- 异常场景检测正确（重复名称、空名称、不存在的XM用户）
- 权限控制正确（DEVELOPER无法导入但可以导出和下载模板）
- 测试数据清理成功

#### 项目更新API测试 (api/api-project-update.sh)

**测试内容：**
- 登录获取Token
- 获取项目列表和用户列表
- 测试更新项目名称
- 测试更新项目描述
- 测试更新项目负责人（使用email）
- 测试更新项目状态为INACTIVE
- 测试更新项目状态为ACTIVE
- 测试使用不存在的email更新负责人（应返回404）

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./tests/api/api-project-update.sh
```

**预期结果：**
- 登录成功
- 项目名称更新成功
- 项目描述更新成功
- 项目负责人更新成功（使用email）
- 项目状态更新成功
- 不存在的email被正确拒绝

#### 项目删除API测试 (api/api-project-delete.sh)

**测试内容：**
- 登录获取Token
- 创建新项目用于删除测试
- 测试删除无MR关联的项目（应成功）
- 测试删除有MR关联的项目（应被拒绝，返回400）

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./tests/api/api-project-delete.sh
```

**预期结果：**
- 登录成功
- 创建测试项目成功
- 删除无MR关联项目成功
- 删除有MR关联项目被正确拒绝

#### 项目MR导出API测试 (api/api-project-mr-export.sh)

**测试内容：**
- 登录获取Token
- 获取项目列表
- 获取项目MR列表（分页）
- 获取项目所有MR记录（用于导出）
- 验证MR数据字段完整性

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./tests/api/api-project-mr-export.sh
```

**预期结果：**
- 登录成功
- 获取项目列表成功
- 获取MR列表成功
- 获取所有MR记录成功
- MR数据字段完整

#### 评审排班CRUD测试 (api/api-review-schedule-crud.sh)

**测试内容：**
- 登录获取TOKEN (PRODUCT_PM用户)
- 创建排班记录
- 查询排班列表
- 查询单个排班
- 更新排班
- 按日期范围查询
- 批量删除排班
- 删除单个排班
- 测试重复日期创建
- 测试权限控制 (DEVELOPER用户无权创建)

**使用方法：**
```bash
cd /home/chen/kernel_dev_for_fun
./tests/api/api-review-schedule-crud.sh

#### 内部问题管理API测试 (api/api-inner-issue.sh)

**功能描述：**
测试内部问题管理接口，包括创建问题和查询问题列表。

**测试内容：**
- 测试创建问题接口HTTP状态码（201）
- 验证响应数据是有效的JSON格式
- 验证必要字段存在（id, version, sn, innerIssueTrackings）
- 验证task字段为null（问题独立于任务）
- 验证issueAbstract和remark字段正确
- 测试查询问题列表接口HTTP状态码（200）
- 验证刚创建的问题在列表中

**使用方法：**
```bash
cd /home/huawei/chenlong/kernel_dev_for_fun
./tests/api/api-inner-issue.sh
```

**预期结果：**
- POST接口返回HTTP 201
- task字段为null
- GET接口返回HTTP 200
- 查询列表包含刚创建的问题

#### 仪表盘统计API测试 (api/api-dashboard-stats.sh)

**测试内容：**
- 测试仪表盘统计接口HTTP状态码
- 验证响应数据是有效的JSON格式
- 验证所有必要字段存在（userCount, projectCount, branchCount, mrCount, reviewCount, buildCount, testCount, approvalCount）
- 验证所有字段数据类型正确（数字类型）

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./tests/api/api-dashboard-stats.sh
```

**预期结果：**
- HTTP状态码200
- 响应是有效的JSON格式
- 所有必要字段都存在
- 所有字段类型正确（数字类型）

#### 项目列表分页API测试 (test_project_pagination.sh)

**测试内容：**
- 登录获取Token
- 获取项目列表（默认分页）
- 获取项目列表（指定分页参数 page=2, pageSize=5）
- 获取项目MR列表（分页）
- 验证项目数据包含mrCount和memberCount字段

**使用方法：**
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./tests/test_project_pagination.sh
```

**预期结果：**
- 登录成功
- 创建排班成功
- 查询排班列表成功
- 更新排班成功
- 批量删除成功
- 重复日期检测成功
- 权限控制测试成功

#### 评审排班Excel导入测试 (api/api-review-schedule-import.sh)

**测试内容：**
- 正常导入 - 单个分支单个人员
- 多个分支导入 (单元格内换行)
- 多个人员导入 (单元格内换行)
- Excel内日期重复检测
- 数据库日期重复检测
- 日期格式错误检测
- 分支不存在检测
- 导出文件直接导入 (自动跳过星期列)
- 空文件导入检测
- 批量导入多条记录
- 非例行评审导入

**使用方法：**
```bash
cd /home/chen/kernel_dev_for_fun
./tests/api/api-review-schedule-import.sh
```

**预期结果：**
- 正常导入成功
- 多分支/多人员解析正确
- 日期重复检测正确
- 格式验证正确
- 导出文件可直接导入

#### 评审排班Excel导出测试 (api/api-review-schedule-export.sh)

**测试内容：**
- 基本导出功能
- 验证导出文件列标题
- 验证日期格式 (YYYYMMDD)
- 验证星期计算
- 按日期范围筛选导出
- 按是否例行评审筛选导出
- 无权限用户导出 (所有认证用户可导出)
- 空结果导出
- 验证人员格式 (姓名 工号)

**使用方法：**
```bash
cd /home/chen/kernel_dev_for_fun
./tests/api/api-review-schedule-export.sh
```

**预期结果：**
- 导出成功
- 列标题正确
- 日期格式正确
- 星期计算正确
- 筛选功能正常
- 所有认证用户可导出

#### 评审排班权限控制测试 (api/api-review-schedule-permission.sh)

**测试内容：**
- ADMINISTRATOR用户权限测试 (创建、查询、更新、删除、导入、导出)
- PRODUCT_PM用户权限测试 (创建、查询、更新、删除、导入、导出)
- DEVELOPER用户权限测试 (只能查询、导出、下载模板)
- XM用户权限测试 (只能查询、导出、下载模板)

**使用方法：**
```bash
cd /home/chen/kernel_dev_for_fun
./tests/api/api-review-schedule-permission.sh
```

**预期结果：**
- ADMINISTRATOR和PRODUCT_PM可以进行增删改和导入
- 所有认证用户可以查询、导出、下载模板
- 其他角色无法进行增删改和导入操作

#### 评审排班模板下载测试 (api/api-review-schedule-template.sh)

**测试内容：**
- 下载导入模板
- 验证模板列标题
- 验证模板包含示例数据
- 验证模板文件名
- 所有认证用户都可以下载模板
- 使用模板填写数据后导入
- 验证模板列宽设置

**模板格式说明：**
- 模板包含4列：日期、是否例行评审、评审分支、与会人
- 与会人列支持填写多个人员（换行分隔）

**使用方法：**
```bash
cd /home/chen/kernel_dev_for_fun
./tests/api/api-review-schedule-template.sh
```

**预期结果：**
- 下载模板成功
- 模板格式正确（4列）
- 模板可导入

#### 分支删除限制测试 (api/api-branches-deletion.sh)

**测试内容：**
- 创建测试分支
- 删除未关联分支 (应该成功)
- 创建排班并关联分支
- 删除已关联分支 (应该失败，返回400)
- 创建多个排班关联同一分支
- 再次尝试删除分支 (应该显示所有关联的排班)
- 删除关联的排班
- 删除排班后再次删除分支 (应该成功)
- 测试使用现有分支创建排班

**使用方法：**
```bash
cd /home/chen/kernel_dev_for_fun
./tests/api/api-branches-deletion.sh
```

**预期结果：**
- 删除未关联分支成功
- 删除已关联分支被拒绝
- 错误信息包含关联的排班日期
- 删除排班后可以删除分支
- **v3.6** (2026-04-03): 新增系统信息API接口测试用例,验证系统版本、启动时间、运行时间等信息的正确性,使用归一化测试框架
- **v4.1** (2026-06-10): 新增兼容性测试结果CRUD功能测试用例，验证CompatTestResult的创建、查询、筛选、更新、删除、统计、版本列表、架构列表等功能
- **v3.7** (2026-04-12): 新增意见数量统计功能测试用例,验证模块意见数量的自动更新机制
- **v3.8** (2026-04-28): 新增文件分析功能测试用例，验证SQLite数据库文件上传、解析、查询、删除等功能
- **v3.9** (2026-04-30): 新增文件类型分析功能测试用例，验证空间维度分析中文件类别和扩展名容量分布功能
- **v3.10** (2026-05-15): 新增Syscall支持字段过滤功能测试用例，验证isSupported、supportLevel、differenceDesc、remark字段的存储和查询，以及批量更新support字段功能
- **v3.11** (2026-05-18): 新增Syscall详情重复数据检测功能测试用例，验证添加和导入时对重复数据（系统调用、参数、参数选项三者一致）的检测和跳过处理；更新重新导入测试用例，验证重复数据被跳过而非更新
- **v3.12** (2026-05-19): 新增论文分析人模糊过滤功能测试用例，验证按分析人模糊搜索、大小写不敏感、组合过滤等功能；更新论文统计功能测试用例，增加papersByAnalyst字段验证
- **v3.13** (2026-05-20): 新增Syscall自定义字段API测试用例，验证自定义字段的CRUD、排序、字段值upsert/批量upsert/删除、级联删除等功能
- **v3.14** (2026-05-21): 新增Syscall自定义字段值版本架构维度测试、版本对比功能测试、Support CRUD完整功能测试、导入Excel含自定义字段列测试；修复PUT/DELETE /support路由被参数化路由优先匹配的bug
- **v4.0** (2026-05-23): 测试框架优化 - 实现分阶段并发执行（普通API测试并发数10、重度操作测试串行、Playwright测试并发数2）；增强common.sh/common.ts公共函数库，添加测试数据管理函数（generate_unique_id、create_test_user、delete_test_user、with_test_user等）；优化测试用例不依赖seed数据，自行创建和清理测试数据；修复并发环境下的数据冲突问题（唯一日期、唯一标识符、重试机制）；减少测试用例中的sleep等待时间

#### 文件分析功能测试 (test-file-analysis.sh)

**测试内容：**
- 登录获取Token
- 获取文件分析列表
- 上传SQLite数据库文件
- 获取文件分析详情
- 获取表数据
- 搜索文件分析记录
- 删除文件分析记录
- 上传非SQLite文件（应失败）

**使用方法：**
```bash
cd /home/gxn/kernel_dev_for_fun
./tests/test-file-analysis.sh
```

**预期结果：**
- 登录成功
- 文件分析列表获取成功
- SQLite文件上传成功
- 文件详情获取成功
- 表数据获取成功
- 搜索功能正常
- 删除功能正常
- 非SQLite文件被正确拒绝

#### 文件类型分析功能测试 (test-file-type-analysis.sh)

**测试内容：**
- 登录获取Token
- 获取文件分析列表
- 上传SQLite数据库文件
- 分析数据库获取空间维度数据
- 验证空间维度分析数据结构
- 验证文件类别容量分布数据（categoryCapacity）
- 验证文件扩展名容量分布数据（extensionCapacity）
- 验证原有字段仍然存在

**使用方法：**
```bash
cd /home/gxn/kernel_dev_for_fun
./tests/test-file-type-analysis.sh
```

**预期结果：**
- 登录成功
- 文件上传成功
- spaceDimension 字段存在
- categoryCapacity 数据存在且结构正确
- extensionCapacity 数据存在且结构正确
- 原有字段（sizeRangeCapacity、largeFilesTop20）仍然存在

#### 意见数量统计功能测试 (api/api-feedback-count.sh)

**测试内容：**
- 登录获取Token
- 创建模块配置
- 验证初始意见数量为0
- 创建第一条意见
- 验证意见数量增加到1
- 创建第二条意见
- 验证意见数量增加到2
- 删除第一条意见
- 验证意见数量减少到1
- 清理测试数据

**使用方法：**
```bash
cd /home/gxn/kernel_dev_for_fun
./tests/api/api-feedback-count.sh
```

**预期结果：**
- 登录成功
- 创建模块成功
- 初始意见数量为0
- 创建意见后数量自动增加
- 删除意见后数量自动减少
- 所有验证通过
- 测试数据清理成功

#### 意见模块配置CRUD测试 (api/api-feedback-module.sh)

**测试内容：**
- 登录获取Token
- 获取模块配置列表
- 创建模块配置
- 创建意见
- 尝试删除有意见的模块（应失败，返回400）
- 删除意见
- 删除模块（应成功）
- 获取统计报表

**使用方法：**
```bash
cd /home/gxn/kernel_dev_for_fun
./tests/api/api-feedback-module.sh
```

**预期结果：**
- 登录成功
- 模块配置CRUD操作成功
- 删除保护机制正常（有意见时无法删除）
- 统计报表获取成功
- 测试数据清理成功

#### 论文管理功能测试 (api/api-paper-crud.sh)

**测试内容：**
- 登录获取Token
- 创建论文（包含论文名、会议、年份、链接、备注、分析人）
- 查询论文列表（验证分页、数据结构）
- 查询单个论文（验证所有字段）
- 更新论文（验证所有字段更新）
- 设置论文责任人
- 删除论文（验证删除成功）
- 验证必填字段（缺少论文名称）
- 验证更新不存在的论文（404）
- 验证删除不存在的论文（404）

**使用方法：**
```bash
cd /home/huawei/kernel_dev_for_fun
./tests/api/api-paper-crud.sh
```

**预期结果：**
- 登录成功
- 论文CRUD操作成功
- 数据验证通过
- 异常场景验证正确
- 测试数据清理成功

#### 论文标签管理功能测试 (api/api-paper-tags.sh)

**测试内容：**
- 登录获取Token
- 创建多个标签（验证名称、颜色）
- 查询标签列表
- 查询单个标签
- 更新标签（验证名称、颜色更新）
- 创建论文用于标签关联测试
- 为论文设置单个标签
- 为论文设置多个标签
- 查询论文列表验证标签关联
- 删除标签（验证级联删除）
- 验证标签名称唯一性（重复名称返回409）
- 创建不带颜色的标签
- 清理测试数据

**使用方法：**
```bash
cd /home/huawei/kernel_dev_for_fun
./tests/api/api-paper-tags.sh
```

**预期结果：**
- 登录成功
- 标签CRUD操作成功
- 论文与标签多对多关联功能正常
- 标签名称唯一性验证正确
- 测试数据清理成功

#### 论文统计功能测试 (api/api-paper-statistics.sh)

**测试内容：**
- 登录获取Token
- 获取论文统计（验证空数据结构）
- 创建测试论文（带分析人）
- 创建测试标签
- 为论文设置标签
- 创建不同年份和分析人的论文
- 获取更新后的统计
- 验证按年份统计数据结构
- 验证按标签统计数据结构
- 验证按分析人统计数据结构（papersByAnalyst包含analyst和count字段）
- 创建带标签的论文验证标签统计
- 再次获取统计验证标签和分析人统计
- 清理测试数据

**使用方法：**
```bash
cd /home/huawei/kernel_dev_for_fun
./tests/api/api-paper-statistics.sh
```

**预期结果：**
- 登录成功
- 统计数据包含totalPapers、papersByYear、papersByTag、papersByAnalyst字段
- 按年份统计数据结构正确
- 按标签统计数据结构正确
- 按分析人统计数据结构正确（包含analyst和count字段）
- 测试数据清理成功

#### 论文导入导出功能测试 (api/api-paper-import-export.sh)

**测试内容：**
- 登录获取Token
- 导出论文列表（验证文件存在、格式正确）
- 导出带过滤条件的论文列表
- 创建测试数据
- 创建Excel导入文件
- 测试不存在的文件导入（验证400/404）
- 验证导出文件下载
- 验证导出文件Content-Type和Content-Disposition
- 清理临时文件

**使用方法：**
```bash
cd /home/huawei/kernel_dev_for_fun
./tests/api/api-paper-import-export.sh
```

**预期结果：**
- 登录成功
- 导出功能正常（返回Excel文件）
- 导出文件格式正确（spreadsheet格式）
- 导出文件包含附件下载头
- 异常场景验证正确

#### 论文过滤功能测试 (api/api-paper-filter.sh)

**测试内容：**
- 登录获取Token
- 创建多种类型的测试论文（不同会议、年份）
- 按会议过滤（ICSE、ASE等）
- 按年份过滤（2024、2025等）
- 创建测试标签
- 创建带标签的论文
- 按标签ID过滤
- 按创建时间过滤（startDate、endDate）
- 组合过滤（会议+年份）
- 分页功能验证
- 无过滤条件查询所有论文
- 清理测试数据

**使用方法：**
```bash
cd /home/huawei/kernel_dev_for_fun
./tests/api/api-paper-filter.sh
```

**预期结果：**
- 登录成功
- 各种过滤功能正常（会议、年份、时间、标签）
- 组合过滤功能正常
- 分页功能正常
- 测试数据清理成功

#### 论文分析人模糊过滤功能测试 (api/api-paper-analyst-filter.sh)

**测试内容：**
- 登录获取Token
- 创建带不同分析人的测试论文（张三、李四、张三丰、王五、Zhang San）
- 按分析人模糊过滤 - 张三（验证包含'张三'和'张三丰'）
- 按分析人模糊过滤 - 张（验证部分匹配）
- 按分析人过滤 - 李四
- 按分析人过滤 - 不存在的分析人（验证返回0条）
- 按分析人英文名模糊过滤 - Zhang
- 大小写不敏感过滤 - zhang（验证匹配'Zhang San'）
- 组合过滤 - 分析人+会议
- 清理测试数据

**使用方法：**
```bash
cd /home/huawei/kernel_dev_for_fun
./tests/api/api-paper-analyst-filter.sh
```

**预期结果：**
- 登录成功
- 中文分析人模糊过滤功能正常
- 英文分析人模糊过滤功能正常
- 大小写不敏感过滤功能正常
- 组合过滤功能正常
- 不存在的分析人返回0条记录
- 测试数据清理成功

#### 论文数据库Schema验证测试 (database/database-paper-schema.ts)

**测试内容：**
- 验证paper表存在
- 验证paper表包含所有必要字段（id、paper_name、conference、year、paper_url、remark、created_by、created_at、updated_at、analyst）
- 验证papertag表存在
- 验证papertag表包含所有必要字段（id、name、color、created_at、updated_at）
- 验证paper_to_tag表存在（多对多关联表）
- 验证paper_to_tag表包含所有必要字段（paper_id、tag_id、created_at）
- 验证paper_to_attachment表存在
- 验证paper_to_attachment表包含所有必要字段（id、paper_id、attachment_path、attachment_name、created_at）
- 验证papertag表的name字段唯一性
- 验证paper_to_tag表的外键关系
- 验证paper表索引（paper_name、conference、year、created_by、created_at）
- 验证paper_to_tag表的复合主键

**使用方法：**
```bash
cd /home/huawei/kernel_dev_for_fun/tests/database
npx ts-node database-paper-schema.ts
```

**预期结果：**
- 所有表存在验证通过
- 所有字段验证通过
- 索引验证通过
- 外键关系验证通过
- 主键约束验证通过

#### Syscall详情CRUD功能测试 (api/api-syscall-crud.sh)

**测试内容：**
- 登录获取Token
- 创建syscall详情记录（包含测试用例）
- 查询单个syscall详情
- 查询syscall详情列表
- 更新syscall详情（基本信息）
- 更新测试用例
- 创建support记录
- 更新support记录（测试upsert功能）
- 删除syscall详情
- 验证删除成功

**使用方法：**
```bash
cd /home/huawei/kernel_dev_for_fun
./tests/api/api-syscall-crud.sh
```

**预期结果：**
- 登录成功
- 创建syscall详情成功
- 查询功能正常
- 更新基本信息成功
- 更新测试用例成功
- support记录创建和更新成功（upsert功能正常）
- 删除功能正常
- 测试数据清理成功

#### Syscall统计功能测试 (api/api-syscall-statistics.sh)

**测试内容：**
- 登录获取Token
- 创建测试数据（有测试用例）
- 创建测试数据（无测试用例）
- 创建support记录（不同支持程度）
- 获取统计数据
- 验证统计字段（totalCount、supportedCount、partialSupportedCount、notSupportedCount、moduleStatistics）
- 验证测试用例覆盖度
- 验证按模块统计
- 获取版本列表
- 获取架构列表

**使用方法：**
```bash
cd /home/huawei/kernel_dev_for_fun
./tests/api/api-syscall-statistics.sh
```

**预期结果：**
- 登录成功
- 测试数据创建成功
- 统计数据包含所有必要字段
- 测试用例覆盖度计算正确
- 按模块统计正确
- 版本和架构列表获取成功
- 测试数据清理成功

#### Syscall导入导出功能测试 (api/api-syscall-import-export.sh)

**测试内容：**
- 登录获取Token
- 创建测试数据
- 创建测试Excel文件
- 导入Excel文件
- 验证导入数据
- 测试空文件导入（应失败）
- 测试缺少必填字段的导入（应跳过）

**使用方法：**
```bash
cd /home/huawei/kernel_dev_for_fun
./tests/api/api-syscall-import-export.sh
```

**预期结果：**
- 登录成功
- 测试数据创建成功
- Excel文件创建成功
- 导入功能正常
- 导入数据验证通过
- 异常场景检测正确（空文件、缺少必填字段）
- 测试数据清理成功

#### Syscall详情重新导入重复数据跳过功能测试 (api/api-syscall-reimport-update.sh)

**测试内容：**
- 登录获取Token
- 创建初始Excel文件并首次导入
- 查询首次导入的记录，记录原始值
- 创建相同syscallName+parameter+parameterOption的Excel并重新导入
- 验证重复数据被跳过而非更新（原始记录保持不变）

**使用方法：**
```bash
cd /home/huawei/kernel_dev_for_fun
./tests/api/api-syscall-reimport-update.sh
```

**预期结果：**
- 登录成功
- 首次导入成功
- 重新导入时重复数据被跳过（skipped计数增加）
- 原始记录未被修改（module、parameterDesc、moduleOwner保持原值）
- 测试数据清理成功

#### Syscall详情重复数据检测功能测试 (api/api-syscall-duplicate-check.sh)

**测试内容：**
- 登录获取Token
- 创建初始syscall详情记录
- 尝试创建重复记录（系统调用、参数、参数选项三者一致，应返回409）
- 创建不同参数选项的记录（应成功）
- 创建不同参数的记录（应成功）
- 创建不同系统调用的记录（应成功）
- 导入包含重复数据的Excel文件（应跳过，提示重复数据）
- 导入包含新数据的Excel文件（不同参数选项，应成功导入）
- 导入混合Excel文件（包含重复和新数据）
- 验证原始记录未被重复导入修改

**使用方法：**
```bash
cd /home/huawei/kernel_dev_for_fun
./tests/api/api-syscall-duplicate-check.sh
```

**预期结果：**
- 登录成功
- 重复数据创建被正确拒绝（HTTP 409）
- 不同参数选项/参数/系统调用的记录创建成功
- 导入时重复数据被正确跳过
- 导入时新数据正常导入
- 混合导入正确处理（导入新数据、跳过重复数据）
- 原始记录未被修改
- 测试数据清理成功

#### Syscall筛选功能测试 (api/api-syscall-filter.sh)

**测试内容：**
- 登录获取Token
- 创建不同模块的测试数据（fs、process、ipc）
- 创建不同支持程度的support记录（FULL、PARTIAL、NONE）
- 测试按版本和架构查询
- 验证模块数据
- 验证系统调用名称数据
- 验证参数数据
- 验证模块Owner数据
- 测试批量更新
- 验证批量更新结果
- 测试批量删除

**使用方法：**
```bash
cd /home/huawei/kernel_dev_for_fun
./tests/api/api-syscall-filter.sh
```

**预期结果：**
- 登录成功
- 测试数据创建成功
- 按版本和架构查询成功
- 各维度数据验证通过
- 批量更新功能正常
- 批量删除功能正常
- 测试数据清理成功

#### Syscall自定义字段API测试 (test-syscall-custom-fields.sh)

**测试内容：**
- 登录获取Token
- 获取所有自定义字段（GET /syscall-detail/custom-fields）
- 创建自定义字段dev_rhythm（POST /syscall-detail/custom-fields，409冲突时自动获取已有ID）
- 创建自定义字段priority（POST /syscall-detail/custom-fields）
- 验证自定义字段已存在（GET /syscall-detail/custom-fields）
- 更新自定义字段标签为"开发节奏(更新)"（PUT /syscall-detail/custom-fields/{id}）
- 更新自定义字段排序（PUT /syscall-detail/custom-fields/sort）
- 创建测试syscall详情记录（POST /syscall-detail）
- Upsert自定义字段值（POST /syscall-detail/custom-field-values）
- 批量Upsert自定义字段值（POST /syscall-detail/custom-field-values/batch）
- 验证syscall详情包含customFieldValues（GET /syscall-detail）
- 删除自定义字段值（DELETE /syscall-detail/custom-field-values/{id}）
- 删除自定义字段，级联删除值（DELETE /syscall-detail/custom-fields/{id}）
- 清理测试数据（DELETE /syscall-detail/{id}）

**使用方法：**
```bash
cd /home/huawei/kernel_dev_for_fun
./tests/test-syscall-custom-fields.sh
```

**预期结果：**
- 登录成功
- 自定义字段CRUD操作成功
- 字段排序更新成功
- 字段值upsert和批量upsert成功
- syscall详情包含customFieldValues
- 自定义字段值删除成功
- 自定义字段删除成功（级联删除关联值）
- 测试数据清理成功

#### Syscall自定义字段值版本架构维度测试 (api/api-syscall-custom-field-version-arch.sh)

**测试内容：**
- 登录获取Token
- 创建自定义字段test_va_field
- 创建2个测试syscall详情记录
- Upsert自定义字段值 - 版本6.6/aarch64（值=Sprint A）
- Upsert自定义字段值 - 版本5.10/aarch64（值=Sprint B）
- Upsert自定义字段值 - 版本6.6/x86_64（值=Sprint C）
- Upsert自定义字段值 - 版本5.10/x86_64（值=Sprint D）
- 查询syscall详情按版本6.6+架构aarch64过滤，验证只返回Sprint A
- 查询syscall详情按版本5.10+架构aarch64过滤，验证只返回Sprint B
- 查询syscall详情按版本6.6+架构x86_64过滤，验证只返回Sprint C
- 查询syscall详情不带版本架构过滤，验证返回所有自定义字段值
- Upsert更新已有值（6.6/aarch64从Sprint A更新为Sprint A-Updated）
- 验证更新后的值正确
- 验证其他版本架构值不受更新影响
- 批量Upsert自定义字段值
- 验证customFieldValues包含field关联信息
- 删除自定义字段值
- 清理测试数据

**使用方法：**
```bash
cd /home/huawei/kernel_dev_for_fun
./tests/api/api-syscall-custom-field-version-arch.sh
```

**预期结果：**
- 登录成功
- 同一扩展字段在不同版本+架构下有不同值
- 按版本+架构过滤只返回匹配的自定义字段值
- 不带过滤返回所有自定义字段值
- Upsert更新不影响其他版本架构的值
- 批量Upsert功能正常
- customFieldValues包含field关联信息
- 测试数据清理成功

#### Syscall版本对比功能测试 (api/api-syscall-support-comparison.sh)

**测试内容：**
- 登录获取Token
- 创建5个测试syscall详情记录（不同支持程度组合）
- 调用版本对比API（GET /syscall-detail/support/comparison）
- 验证响应数据结构（totalCount、baseVersion、targetVersion、architecture、baseStats、targetStats、diff、details）
- 验证基线和目标版本统计正确
- 验证diff统计（improved、regressed、same）
- 验证details数组包含正确的变更类型
- 测试缺少参数的版本对比API（不崩溃）
- 测试不存在的版本对比（返回totalCount=0）
- 获取版本列表API（GET /syscall-detail/support/versions）
- 获取架构列表API（GET /syscall-detail/support/architectures）
- 清理测试数据

**使用方法：**
```bash
cd /home/huawei/kernel_dev_for_fun
./tests/api/api-syscall-support-comparison.sh
```

**预期结果：**
- 登录成功
- 版本对比API返回200
- 响应数据结构完整
- 基线/目标版本统计正确
- improved/regressed/same计数正确
- 缺少参数API不崩溃
- 不存在的版本返回空结果
- 版本和架构列表API正常
- 测试数据清理成功

#### Syscall Support CRUD完整功能测试 (api/api-syscall-support-crud.sh)

**测试内容：**
- 登录获取Token
- 创建3个测试syscall详情记录
- 创建Support记录（POST /syscall-detail/support，upsert模式）
- Upsert已存在的Support记录（更新supportLevel）
- 验证Upsert更新后的值
- PUT更新Support记录（更新remark和differenceDesc）
- 验证PUT更新后的值
- 批量更新Support（POST /syscall-detail/support/batch-update）
- 验证批量更新后的值
- DELETE删除Support记录（DELETE /syscall-detail/support）
- 验证Support记录已删除
- 验证其他记录的Support不受影响
- 为同一syscall创建不同版本和架构的Support记录
- 验证同一syscall在不同版本架构下有独立的Support记录
- 验证删除syscall详情时级联删除Support记录
- 清理测试数据

**使用方法：**
```bash
cd /home/huawei/kernel_dev_for_fun
./tests/api/api-syscall-support-crud.sh
```

**预期结果：**
- 登录成功
- Support记录创建成功（upsert模式）
- Upsert更新功能正常
- PUT更新功能正常
- 批量更新功能正常
- DELETE删除功能正常
- 其他记录不受删除影响
- 同一syscall在不同版本架构下有独立Support记录
- 删除详情时级联删除Support
- 测试数据清理成功

#### Syscall导入Excel含自定义字段列测试 (api/api-syscall-import-custom-fields.sh)

**测试内容：**
- 登录获取Token
- 创建自定义字段import_test_field
- 创建包含自定义字段列的Excel文件
- 导入Excel文件（POST /syscall-detail/import）
- 验证导入的syscall详情包含自定义字段值
- 验证自定义字段值的version和architecture与导入时指定的一致
- 验证自定义字段值正确存储（如"自定义值A"）
- 验证空自定义字段值不创建记录
- 清理测试数据

**使用方法：**
```bash
cd /home/huawei/kernel_dev_for_fun
./tests/api/api-syscall-import-custom-fields.sh
```

**预期结果：**
- 登录成功
- 自定义字段创建成功
- Excel文件创建成功
- 导入成功（imported>=1）
- 导入的详情包含自定义字段值
- 自定义字段值的version/architecture与导入时指定的一致
- 自定义字段值正确存储
- 空自定义字段值不创建记录
- 测试数据清理成功
