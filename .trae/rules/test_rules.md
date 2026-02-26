# 代码测试规则
测试规则：测试用例执行细节见$HOME/kernel_dev_for_fun/tests/README.md
1. 测试之前要先拉起测试服务，服务拉起/终止/重拉，推荐使用 $HOME/kernel_dev_for_fun/manage.sh start/stop/restart 
2. 要对api进行验证,并将用例归档在$HOME/kernel_dev_for_fun/tests/ 目录下
3. 要执行所有$HOME/kernel_dev_for_fun/tests/目录下所有用例,用例均执行成功才行，如果存在失败需要修正之后进一步迭代执行 直到成功为止
4. 前台服务日志文件路径在 $HOME/kernel_dev_for_fun/frontend/frontend.log, 每次要对日志文件进行分析处理直到没有报错为止
5. 后台服务日志文件路径在 $HOME/kernel_dev_for_fun/backend/backend.log,每次要对日志文件进行分析处理直到没有报错为止
6. 测试用例执行结果存放在tests/results目录下，用例执行完毕之后需要全量检查下results下的结果，如果存在错误需要查看错误日志并修复


# 注意事项
- 用例放置在tests目录下
- 测试用例必须覆盖所有新增功能
- 每次prisma schema 变更之后，都需要同步更新seed.ts, 并执行scripts/reset-db.sh 脚本，更新数据库
- 用例新增需要同步修改$HOME/kernel_dev_for_fun/tests/README.md文件
