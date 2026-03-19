项目规则
## 1. 项目描述
- 项目名称必须是OS内核质量服务平台
- 项目英文名称必须是Kernel Quality Service Platform
- 项目描述必须是OS内核质量服务平台，提供OS内核业务流程IT化、代码评审、质量管理、质量监控等功能；

## 2. 项目开发
- 非必要不要修改prisma schema, 除非有特殊需求
- 每次进行命令行操作，默认是在linux环境下直接执行linux命令
- 项目必须采用Git进行代码管理
- 项目开发生成的数据库表格需要有详细的设计说明和注释
- 每次开发必须要进行项目测试，参考test_rules.md中的测试规则
- 前后台服务拉起推荐使用 $HOME/kernel_dev_for_fun/manage.sh
- manage.sh start 不编译直接拉起服务
- manage.sh stop kill前后台服务
- manage.sh restart 前后台服务
- manage.sh front 编译并重启前台服务
- manage.sh backend 编译并重启后台服务
- manage.sh mock 重启mock server
- 如果只修改了backend代码那只需要重启后台服务
- 如果只修改了front代码那只需要重启前台服务
- 如果修改了用例需要重启前后台和mock 直接运行 manage.sh start 会不编译前后台直接重启所有服务

## 4. 项目测试
- 每次如果修改prisma/schema.prisma 文件，需要同步修改seed.ts 文件，并且执行$HOME/kernel_dev_for_fun/scripts/reset-db.sh 脚本，运行无错之后需要执行全量测试用例，确保所有测试用例都能通过
- 每次新增功能或修改功能后，都需要编写对应的测试用例，需要覆盖所有新增功能，参考$HOME/kernel_dev_for_fun/.trae/rules/test_rules.md中的要求执行
- 全量测试用例执行脚本路径：$HOME/kernel_dev_for_fun/tests/run-all-tests.sh

## 5. 项目代码管理
- 每完成一项功能之后，将相关代码和文档归档到项目仓库，并且生成一笔commit提交，包括但不限于：代码变更记录、测试用例、 文档
- 提交代码变更记录到项目仓库，并push到远程
- 每笔提交的commit message中 都需要包含必要的注释，说明变更的内容和原因
- 每笔提交都需要保证能正常运行，并且经过测试验证
- 如果改动涉及frontend相关的前端修改，需要使用trae内置浏览器进行调试，可以使用manage.sh拉起或者停止服务，并分析指定的前后端日志文件，如果有报错自动进行修复
- 代码提交要确保新增的文件都提交上去 不要有遗漏 
