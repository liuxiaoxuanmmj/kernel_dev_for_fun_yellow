import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SshService } from '../nodes/ssh.service.js';
import { SubmitSecurityTestDto } from './dto/submit-security-test.dto.js';
import { SecurityTestResponseDto } from './dto/security-test-response.dto.js';
import { Node, TaskStatusEnum } from '../../generated/prisma';

@Injectable()
export class SecurityService {
  private readonly logger = new Logger(SecurityService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly sshService: SshService,
  ) {}

  /**
   * 提交安全测试任务
   */
  async submitTask(dto: SubmitSecurityTestDto, currentUser: any): Promise<SecurityTestResponseDto> {
    const preCheckSteps: any = {};

    // Shell 转义函数（在整个方法中共享使用）
    // 单引号转义：将值中的单引号替换为 '\''（适用于单引号包裹的上下文）
    const shellEscape = (val: string) => val.replace(/'/g, "'\\''");
    // 双引号转义：转义双引号上下文中的特殊字符 \, ", $, `（适用于 bash -c "..." 中的值）
    const shellEscapeDouble = (val: string) =>
      val.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\$/g, '\\$').replace(/`/g, '\\`');

    // ========== 步骤1：验证节点 ==========
    const node = await this.prisma.node.findUnique({
      where: { id: BigInt(dto.nodeId) },
    });

    if (!node || !node.enabled) {
      preCheckSteps.nodeCheck = { status: 'failed', message: '目标节点不存在或未启用' };
      return { success: false, message: '目标节点不存在或未启用', step: 'node_check', currentTest: { preCheckSteps } };
    }
    preCheckSteps.nodeCheck = { status: 'passed', message: `节点 ${node.hostname} (${node.ipAddress}) 可用` };

    // ========== 步骤2：前置验证 ==========
    const containerName = dto.dockerContainerName || 'robot';

    // 2.1 验证 Docker 容器运行状态
    try {
      const dockerResult = await this.sshService.executeCommand(
        node as Node,
        `docker inspect --format='{{.State.Running}}' '${shellEscape(containerName)}'`,
        false,
      );

      if (dockerResult.trim() !== 'true') {
        preCheckSteps.dockerCheck = { status: 'failed', message: `Docker 容器 ${containerName} 不存在或未运行` };
        return { success: false, message: `Docker 容器 ${containerName} 不存在或未运行`, step: 'docker_check', currentTest: { preCheckSteps } };
      }
      preCheckSteps.dockerCheck = { status: 'passed', message: `容器 ${containerName} 运行中` };
    } catch (err) {
      preCheckSteps.dockerCheck = { status: 'failed', message: `无法通过 SSH 连接到目标节点或检查 Docker: ${err.message}` };
      return { success: false, message: '无法通过 SSH 连接到目标节点', step: 'ssh_connect', currentTest: { preCheckSteps } };
    }

    // 2.2 验证 brainafk 服务（8000 后端 + 9990 前端）
    try {
      const backendHealth = await this.sshService.executeCommand(
        node as Node,
        `curl -s -o /dev/null -w '%{http_code}' http://localhost:8000/api/health`,
        true,
        containerName,
      );

      if (backendHealth.trim() !== '200') {
        preCheckSteps.brainafkCheck = { status: 'failed', message: 'brainafk 后端服务不可用（8000端口无响应）' };
        return { success: false, message: 'brainafk 后端服务不可用（8000端口无响应）', step: 'brainafk_check', currentTest: { preCheckSteps } };
      }

      const frontendHealth = await this.sshService.executeCommand(
        node as Node,
        `curl -s -o /dev/null -w '%{http_code}' http://localhost:9990/`,
        true,
        containerName,
      );

      if (frontendHealth.trim() !== '200' && frontendHealth.trim() !== '302') {
        // 前端不强制阻断，只记录警告
        preCheckSteps.brainafkCheck = { status: 'passed', message: `8000端口正常, 9990端口返回${frontendHealth.trim()}（警告）` };
      } else {
        preCheckSteps.brainafkCheck = { status: 'passed', message: '8000端口正常, 9990端口正常' };
      }
    } catch (err) {
      preCheckSteps.brainafkCheck = { status: 'failed', message: `brainafk 服务检查失败: ${err.message}` };
      return { success: false, message: 'brainafk 服务不可用', step: 'brainafk_check', currentTest: { preCheckSteps } };
    }

    // 2.3 确保 logs 目录
    try {
      await this.sshService.executeCommand(
        node as Node,
        `mkdir -p logs`,
        true,
        containerName,
      );
    } catch (err) {
      this.logger.warn(`创建 logs 目录失败: ${err.message}`);
    }

    // ========== 步骤3：修改 TOML 配置文件注入 API Key ==========
    let configPath = 'brainafk.toml'; // 默认使用原始配置
    let tomlUpdateMessage = '使用原始 brainafk.toml（未注入 API key）';

    if (dto.apiKey) {
      try {
        // 先备份原始配置到 brainafk_scan.toml
        await this.sshService.executeCommand(
          node as Node,
          `cp brainafk.toml brainafk_scan.toml`,
          true,
          containerName,
        );

        // 使用 sed 增量修改：注入 claude_base_url 和 claude_auth_token
        // 注意：所有 sed 命令通过 bash -c "..." 执行（双引号上下文），因此值需要使用 shellEscapeDouble
        const apiBaseUrl = dto.apiBaseUrl || '';
        const apiKey = dto.apiKey;

        // 修改 claude_base_url
        if (apiBaseUrl) {
          const escapedBaseUrl = shellEscapeDouble(apiBaseUrl);
          const sedBaseUrl = `if grep -q 'claude_base_url' brainafk_scan.toml; then ` +
            `sed -i 's/^claude_base_url = .*/claude_base_url = \"${escapedBaseUrl}\"/' brainafk_scan.toml; ` +
            `else ` +
            `sed -i '/^\\[agent\\]/a claude_base_url = \"${escapedBaseUrl}\"' brainafk_scan.toml; ` +
            `fi`;

          await this.sshService.executeCommand(
            node as Node,
            `bash -c "${sedBaseUrl}"`,
            true,
            containerName,
          );
        }

        // 修改 claude_auth_token
        const escapedApiKey = shellEscapeDouble(apiKey);
        const sedAuthToken = `if grep -q 'claude_auth_token' brainafk_scan.toml; then ` +
          `sed -i 's/^claude_auth_token = .*/claude_auth_token = \"${escapedApiKey}\"/' brainafk_scan.toml; ` +
          `else ` +
          `sed -i '/^\\[agent\\]/a claude_auth_token = \"${escapedApiKey}\"' brainafk_scan.toml; ` +
          `fi`;

        await this.sshService.executeCommand(
          node as Node,
          `bash -c "${sedAuthToken}"`,
          true,
          containerName,
        );

        configPath = 'brainafk_scan.toml';
        tomlUpdateMessage = '已注入 claude_auth_token 到 brainafk_scan.toml';
        if (apiBaseUrl) {
          tomlUpdateMessage += `, claude_base_url=${apiBaseUrl}`;
        }
        preCheckSteps.tomlUpdate = { status: 'passed', message: tomlUpdateMessage };
      } catch (err) {
        // TOML 修改失败 → 回退使用原始 brainafk.toml
        this.logger.warn(`TOML 修改失败，回退使用原始配置: ${err.message}`);
        preCheckSteps.tomlUpdate = { status: 'failed', message: `配置修改失败: ${err.message}，将使用原始 brainafk.toml` };
        configPath = 'brainafk.toml';
      }
    } else {
      preCheckSteps.tomlUpdate = { status: 'skipped', message: '未提供 API Key，使用原始 brainafk.toml' };
    }

    // ========== 步骤4：创建 TaskStatus 记录 ==========
    const logFile = dto.logFile || `brainafk_scan_${Date.now()}.log`;
    const taskName = dto.description || `brainafk scan - ${dto.scanModulePath}`;
    const taskId = `security_${Date.now()}_${process.pid}_${Math.floor(Math.random() * 1000000)}`;

    const scanProcessInfo = {
      configPath,
      logFile: `logs/${logFile}`,
      containerName,
      scanModulePath: dto.scanModulePath,
      scanModules: dto.scanModules,
      description: dto.description,
      phases: dto.phases,
      nodeId: dto.nodeId,
    };

    const currentTest = {
      preCheckSteps,
      scanProcess: scanProcessInfo,
    };

    const dbTask = await this.prisma.taskStatus.create({
      data: {
        taskId,
        taskName,
        status: 'CREATED',
        createdBy: currentUser?.email || 'system@example.com',
        creatorId: currentUser?.id?.toString(),
        creatorName: currentUser?.name || currentUser?.username,
        taskSource: 'PERSONAL',
        currentTest,
        testType: 'SECURITY_TEST',
        isLocal: false,
        message: '安全测试任务已创建，等待执行',
      },
    });

    // ========== 步骤5：执行扫描命令 ==========
    let scanCommand = `brainafk scan '${shellEscape(dto.scanModulePath)}'`;
    scanCommand += ` --config ${configPath}`;
    if (dto.scanModules) {
      scanCommand += ` --modules-json '${shellEscape(dto.scanModules)}'`;
    }
    if (dto.description) {
      scanCommand += ` --description '${shellEscape(dto.description)}'`;
    }
    if (dto.phases) {
      scanCommand += ` --phases '${shellEscape(dto.phases)}'`;
    }
    scanCommand += ` -d`;

    const nohupCommand = `mkdir -p logs && nohup ${scanCommand} > 'logs/${shellEscape(logFile)}' 2>&1 & echo \\$!`;

    try {
      const pidResult = await this.sshService.executeCommand(
        node as Node,
        `bash -c "${nohupCommand}"`,
        true,
        containerName,
      );

      const pid = parseInt(pidResult.trim(), 10);

      if (!pid || isNaN(pid)) {
        // 扫描命令执行失败
        await this.prisma.taskStatus.update({
          where: { id: dbTask.id },
          data: {
            status: 'FAILED',
            message: 'brainafk 扫描命令执行失败：无法获取进程 PID',
            currentTest: {
              ...currentTest,
              scanProcess: { ...scanProcessInfo, command: scanCommand, pidResult: pidResult.trim() },
            },
          },
        });

        return {
          success: false,
          message: 'brainafk 扫描命令执行失败：无法获取进程 PID',
          step: 'scan_exec',
          task_id: Number(dbTask.id),
          currentTest,
        };
      }

      // 更新状态为 RUNNING，记录 PID
      const updatedCurrentTest = {
        ...currentTest,
        scanProcess: {
          ...scanProcessInfo,
          pid,
          command: scanCommand,
        },
      };

      await this.prisma.taskStatus.update({
        where: { id: dbTask.id },
        data: {
          status: 'RUNNING',
          message: `brainafk 扫描任务运行中 (PID: ${pid})`,
          currentTest: updatedCurrentTest,
          startedAt: new Date(),
        },
      });

      return {
        success: true,
        task_id: Number(dbTask.id),
        message: `安全测试任务已提交，PID: ${pid}`,
        currentTest: updatedCurrentTest,
      };
    } catch (err) {
      // 扫描命令执行异常
      await this.prisma.taskStatus.update({
        where: { id: dbTask.id },
        data: {
          status: 'FAILED',
          message: `brainafk 扫描命令执行失败：${err.message}`,
          currentTest: {
            ...currentTest,
            scanProcess: { ...scanProcessInfo, command: scanCommand, error: err.message },
          },
        },
      });

      return {
        success: false,
        message: `brainafk 扫描命令执行失败：${err.message}`,
        step: 'scan_exec',
        task_id: Number(dbTask.id),
        currentTest,
      };
    }
  }

  /**
   * 查询任务状态
   */
  async getTaskStatus(taskId: number): Promise<any> {
    const task = await this.prisma.taskStatus.findUnique({
      where: { id: BigInt(taskId) },
    });

    if (!task) {
      return { success: false, message: '任务不存在' };
    }

    const currentTest = task.currentTest as any || {};
    const scanProcess = currentTest.scanProcess || {};
    const result: any = {
      success: true,
      task_id: Number(task.id),
      status: task.status,
      message: task.message,
      currentTest: task.currentTest,
    };

    // 如果状态是 RUNNING 且有 PID 和 nodeId 信息，检查进程状态并读取日志
    if (task.status === 'RUNNING' && scanProcess.pid && scanProcess.nodeId) {
      try {
        const nodeRecord = await this.prisma.node.findUnique({
          where: { id: BigInt(scanProcess.nodeId) },
        });

        if (nodeRecord && nodeRecord.enabled) {
          const containerName = scanProcess.containerName || 'robot';
          const logFilePath = scanProcess.logFile || `logs/brainafk_scan_${taskId}.log`;

          // 读取日志尾部（无论进程是否存活都先读取日志）
          let logContent = '';
          try {
            logContent = await this.sshService.executeCommand(
              nodeRecord as Node,
              `tail -50 ${logFilePath}`,
              true,
              containerName,
            );
          } catch (logErr) {
            this.logger.warn(`读取日志失败: ${logErr.message}`);
          }

          // 检查进程是否存活
          try {
            const psResult = await this.sshService.executeCommand(
              nodeRecord as Node,
              `ps -p ${scanProcess.pid} -o pid=`,
              true,
              containerName,
            );
            // 进程存活（ps 返回了 PID 行）
            result.logTail = logContent;
          } catch (psErr) {
            // 进程已结束（ps 返回非零退出码）
            // 检查日志中的完成标记，判断最终状态
            let newStatus: TaskStatusEnum = 'COMPLETED';
            if (logContent.includes('ERROR') || logContent.includes('FAILED') || logContent.includes('Traceback')) {
              newStatus = 'FAILED';
            } else if (logContent.includes('CANCELLED')) {
              newStatus = 'CANCELLED';
            }

            // 读取更多日志以确认
            try {
              const fullLog = await this.sshService.executeCommand(
                nodeRecord as Node,
                `tail -200 ${logFilePath}`,
                true,
                containerName,
              );
              if (fullLog.includes('ERROR') || fullLog.includes('FAILED') || fullLog.includes('Traceback')) {
                newStatus = 'FAILED';
              } else if (fullLog.includes('CANCELLED')) {
                newStatus = 'CANCELLED';
              }
              result.logTail = fullLog;
            } catch (fullLogErr) {
              result.logTail = logContent;
            }

            await this.prisma.taskStatus.update({
              where: { id: task.id },
              data: {
                status: newStatus,
                message: `brainafk 扫描任务已结束 (${newStatus})`,
                completedAt: new Date(),
              },
            });

            result.status = newStatus;
            result.message = `brainafk 扫描任务已结束 (${newStatus})`;
          }
        }
      } catch (err) {
        this.logger.warn(`检查任务进程状态失败: ${err.message}`);
      }
    }

    return result;
  }

  /**
   * 取消任务
   */
  async cancelTask(taskId: number): Promise<SecurityTestResponseDto> {
    const task = await this.prisma.taskStatus.findUnique({
      where: { id: BigInt(taskId) },
    });

    if (!task) {
      return { success: false, message: '任务不存在' };
    }

    const terminalStates = ['COMPLETED', 'FAILED', 'CANCELLED', 'ERROR'];
    if (terminalStates.includes(task.status)) {
      return { success: false, message: `任务已处于终态 (${task.status})，无法取消` };
    }

    const currentTest = task.currentTest as any || {};
    const scanProcess = currentTest.scanProcess || {};

    if (scanProcess.pid && scanProcess.nodeId) {
      try {
        const nodeRecord = await this.prisma.node.findUnique({
          where: { id: BigInt(scanProcess.nodeId) },
        });

        if (nodeRecord) {
          const containerName = scanProcess.containerName || 'robot';

          await this.sshService.executeCommand(
            nodeRecord as Node,
            `kill ${scanProcess.pid}`,
            true,
            containerName,
          );
        }
      } catch (err) {
        this.logger.warn(`取消进程失败: ${err.message}`);
      }
    }

    await this.prisma.taskStatus.update({
      where: { id: task.id },
      data: {
        status: 'CANCELLED',
        message: '任务已手动取消',
        cancelledAt: new Date(),
      },
    });

    return { success: true, task_id: Number(task.id), message: '任务已取消' };
  }
}