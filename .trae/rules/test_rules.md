# 代码测试规则
测试规则：
1. start stop restart 前后台服务使用 $HOME/kernel_dev_for_fun/manage.sh 脚本
2. 要对api进行验证
3. 要对前后台访问进行验证
4. 前台服务日志文件路径在 $HOME/kernel_dev_for_fun/frontend/frontend.log, 后台服务日志文件路径在 $HOME/kernel_dev_for_fun/backend.log,每次要对两个日志文件进行验证