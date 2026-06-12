import { Injectable, Logger } from '@nestjs/common';
import { Node } from '../../generated/prisma';
import { Client, ClientChannel } from 'ssh2';
import iconv from 'iconv-lite';

export interface NodeStats {
  hostname: string;
  ipAddress: string;
  cpuUsage: number; // CPU利用率百分比
  memUsage: number; // 内存利用率百分比
  totalMemory: number; // 总内存字节
  usedMemory: number; // 已用内存字节
  totalSpace: number; // 总空间字节
  usedSpace: number; // 已用空间字节
  availSpace: number; // 剩余空间字节
  storagePercent: number; // 空间使用率
  deviceCount: number; // 设备数量
  osType: string;
}

export interface SshSession {
  nodeId: bigint;
  channel: ClientChannel;
  conn: Client;
  buffer: string; // 累积的输出缓冲区
}

@Injectable()
export class SshService {
  private readonly logger = new Logger(SshService.name);
  private sessions: Map<bigint, SshSession> = new Map();

  /**
   * 执行SSH命令
   * @param node 节点信息
   * @param command 要执行的命令
   * @param useDocker 是否使用docker exec执行命令
   * @param containerName Docker容器名称，默认为robot
   */
  async executeCommand(
    node: Node,
    command: string,
    useDocker: boolean = false,
    containerName: string = 'robot',
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const conn = new Client();

      conn
        .on('ready', () => {
          // 如果使用docker exec，包装命令（对容器名做 shell 单引号转义防止注入）
          const escapedContainerName = containerName.replace(/'/g, "'\\''");
          const actualCommand = useDocker
            ? `docker exec -i '${escapedContainerName}' ${command}`
            : command;

          conn.exec(actualCommand, (err, stream) => {
            if (err) {
              conn.end();
              return reject(err);
            }

            let data = '';
            stream
              .on('close', () => {
                conn.end();
                resolve(data.trim());
              })
              .on('data', (chunk) => {
                // 使用iconv-lite正确处理UTF-8字符编码，解决中文乱码问题
                data += iconv.decode(chunk, 'utf-8');
              })
              .stderr.on('data', (chunk) => {
                this.logger.warn(`SSH stderr: ${iconv.decode(chunk, 'utf-8')}`);
              });
          });
        })
        .on('error', (err) => {
          reject(err);
        })
        .connect({
          host: node.ipAddress,
          port: node.sshPort || 22,
          username: node.sshUsername || undefined,
          password: node.sshPassword || undefined,
          readyTimeout: 15000,
        });
    });
  }

  /**
   * 检测节点是否运行在Docker环境中
   */
  private async checkDockerEnvironment(node: Node): Promise<{ isDocker: boolean; containerName: string }> {
    try {
      // 尝试执行docker ps命令，看是否能列出容器
      const output = await this.executeCommand(node, 'docker ps --format "{{.Names}}"');
      if (output && output.includes('robot')) {
        return { isDocker: true, containerName: 'robot' };
      }
      return { isDocker: false, containerName: '' };
    } catch (err) {
      this.logger.log(`节点 ${node.hostname} 不在Docker环境中或无法访问Docker`);
      return { isDocker: false, containerName: '' };
    }
  }

  /**
   * 获取Linux节点的CPU利用率（总使用率）
   */
  private async getLinuxCpuUsage(node: Node): Promise<number> {
    try {
      // 使用top命令获取总CPU使用率（减去空闲率）
      const output = await this.executeCommand(
        node,
        'top -bn1 | grep "Cpu(s)"',
      );
      // 解析类似: Cpu(s):  0.7%us,  0.3%sy,  0.0%ni, 99.0%id,  0.0%wa
      const idleMatch = output.match(/(\d+\.?\d*)%id/);
      if (idleMatch) {
        const idlePercent = parseFloat(idleMatch[1]);
        return 100 - idlePercent; // 总使用率 = 100% - 空闲率
      }
      return 0;
    } catch (err) {
      this.logger.error(`获取CPU利用率失败: ${err.message}`);
      throw err;
    }
  }

  /**
   * 获取Linux节点的内存利用率
   */
  private async getLinuxMemoryUsage(node: Node): Promise<{ used: number; total: number; percent: number }> {
    try {
      // 强制使用英文环境输出，避免中文系统环境导致解析失败
      const output = await this.executeCommand(node, 'LC_ALL=C free -b');
      // 解析free命令输出（支持英文Mem:和中文内存:）
      const lines = output.split('\n');
      const memLine = lines.find((line) => line.startsWith('Mem:') || line.startsWith('内存:'));
      if (memLine) {
        const parts = memLine.trim().split(/\s+/);
        const total = parseInt(parts[1], 10);
        const available = parseInt(parts[6], 10); // available = free + buffers + cache
        const used = total - available; // 真实使用量 = 总量 - 可用量
        return {
          total,
          used,
          percent: (used / total) * 100,
        };
      }
      return { total: 0, used: 0, percent: 0 };
    } catch (err) {
      this.logger.error(`获取内存信息失败: ${err.message}`);
      throw err;
    }
  }

  /**
   * 获取Linux节点的存储信息
   */
  private async getLinuxStorageInfo(node: Node): Promise<{ total: number; used: number; avail: number; percent: number }> {
    try {
      // 强制使用英文环境输出，避免中文系统环境导致解析失败
      const output = await this.executeCommand(node, 'LC_ALL=C df -B1 /');
      // 解析df命令输出，获取根目录挂载点信息
      const lines = output.split('\n');
      const dataLine = lines[1]; // 跳过标题行
      if (dataLine) {
        const parts = dataLine.trim().split(/\s+/);
        const total = parseInt(parts[1], 10);
        const used = parseInt(parts[2], 10);
        const avail = parseInt(parts[3], 10);
        return {
          total,
          used,
          avail,
          percent: (used / total) * 100,
        };
      }
      return { total: 0, used: 0, avail: 0, percent: 0 };
    } catch (err) {
      this.logger.error(`获取存储信息失败: ${err.message}`);
      throw err;
    }
  }

  /**
   * 获取已连接的设备数量（hdc list targets）
   */
  private async getDeviceCount(node: Node): Promise<number> {
    try {
      const output = await this.executeCommand(node, 'hdc list targets 2>/dev/null || echo ""');
      if (!output || output.trim() === '') {
        return 0;
      }
      // 计算非空行数量（排除可能的标题行）
      const lines = output
        .split('\n')
        .filter((line) => line.trim() !== '' && !line.includes('List of devices'));
      return lines.length;
    } catch (err) {
      this.logger.error(`获取设备数量失败: ${err.message}`);
      throw err;
    }
  }

  /**
   * 获取Windows节点的CPU利用率
   */
  private async getWindowsCpuUsage(node: Node): Promise<number> {
    try {
      const output = await this.executeCommand(
        node,
        'wmic cpu get loadpercentage /value',
      );
      const match = output.match(/LoadPercentage=(\d+)/);
      if (match) {
        return parseFloat(match[1]);
      }
      return 0;
    } catch (err) {
      this.logger.error(`获取Windows CPU利用率失败: ${err.message}`);
      throw err;
    }
  }

  /**
   * 获取Windows节点的内存利用率
   */
  private async getWindowsMemoryUsage(node: Node): Promise<{ used: number; total: number; percent: number }> {
    try {
      const output = await this.executeCommand(
        node,
        'wmic os get TotalVisibleMemorySize,FreePhysicalMemory /value',
      );
      const totalMatch = output.match(/TotalVisibleMemorySize=(\d+)/);
      const freeMatch = output.match(/FreePhysicalMemory=(\d+)/);
      
      if (totalMatch && freeMatch) {
        const total = parseInt(totalMatch[1], 10) * 1024; // 转换为字节
        const free = parseInt(freeMatch[1], 10) * 1024;
        const used = total - free;
        return {
          total,
          used,
          percent: (used / total) * 100,
        };
      }
      return { total: 0, used: 0, percent: 0 };
    } catch (err) {
      this.logger.error(`获取Windows内存信息失败: ${err.message}`);
      throw err;
    }
  }

  /**
   * 获取Windows节点的存储信息
   */
  private async getWindowsStorageInfo(node: Node): Promise<{ total: number; used: number; avail: number; percent: number }> {
    try {
      const output = await this.executeCommand(
        node,
        'wmic logicaldisk where "DeviceID=\'C:\'" get Size,FreeSpace /value',
      );
      const sizeMatch = output.match(/Size=(\d+)/);
      const freeMatch = output.match(/FreeSpace=(\d+)/);
      
      if (sizeMatch && freeMatch) {
        const total = parseInt(sizeMatch[1], 10);
        const avail = parseInt(freeMatch[1], 10);
        const used = total - avail;
        return {
          total,
          used,
          avail,
          percent: (used / total) * 100,
        };
      }
      return { total: 0, used: 0, avail: 0, percent: 0 };
    } catch (err) {
      this.logger.error(`获取Windows存储信息失败: ${err.message}`);
      throw err;
    }
  }

  /**
   * 获取节点的完整统计信息
   */
  async getNodeStats(node: Node): Promise<NodeStats> {
    this.logger.log(`正在获取节点 ${node.hostname} (${node.ipAddress}) 的状态信息...`);

    const isLinux = !node.osType || node.osType.toLowerCase() === 'linux';

    let [cpuUsage, memInfo, storageInfo, deviceCount] = await Promise.all([
      isLinux ? this.getLinuxCpuUsage(node) : this.getWindowsCpuUsage(node),
      isLinux ? this.getLinuxMemoryUsage(node) : this.getWindowsMemoryUsage(node),
      isLinux ? this.getLinuxStorageInfo(node) : this.getWindowsStorageInfo(node),
      this.getDeviceCount(node),
    ]);

    return {
      hostname: node.hostname,
      ipAddress: node.ipAddress,
      cpuUsage: Math.round(cpuUsage * 10) / 10,
      memUsage: Math.round(memInfo.percent * 10) / 10,
      totalMemory: memInfo.total,
      usedMemory: memInfo.used,
      totalSpace: storageInfo.total,
      usedSpace: storageInfo.used,
      availSpace: storageInfo.avail,
      storagePercent: Math.round(storageInfo.percent * 10) / 10,
      deviceCount,
      osType: isLinux ? 'Linux' : 'Windows',
    };
  }

  /**
   * 批量获取多个节点的统计信息
   */
  async getNodesStats(nodes: Node[]): Promise<NodeStats[]> {
    const statsPromises = nodes.map((node) => this.getNodeStats(node));
    return Promise.all(statsPromises);
  }

  /**
   * 创建SSH会话（使用pty获取完整shell体验）
   */
  async createSession(node: Node): Promise<SshSession> {
    return new Promise((resolve, reject) => {
      const conn = new Client();

      conn.on('ready', () => {
        // 使用pty获取完整的shell体验，包括提示符
        conn.shell({
          term: 'xterm',
          cols: 80,
          rows: 24,
        }, (err, channel) => {
          if (err) {
            conn.end();
            return reject(err);
          }

          const session: SshSession = {
            nodeId: node.id,
            channel,
            conn,
            buffer: '', // 初始化输出缓冲区
          };

          // 持续监听输出并累积到buffer
          channel.on('data', (data: Buffer) => {
            // 使用iconv-lite正确处理UTF-8字符编码，解决中文乱码问题
            session.buffer += iconv.decode(data, 'utf-8');
          });

          channel.stderr.on('data', (data: Buffer) => {
            session.buffer += iconv.decode(data, 'utf-8');
          });

          this.sessions.set(node.id, session);
          resolve(session);
        });
      });

      conn.on('error', (err) => {
        reject(err);
      });

      conn.connect({
        host: node.ipAddress,
        port: node.sshPort || 22,
        username: node.sshUsername || undefined,
        password: node.sshPassword || undefined,
        readyTimeout: 15000,
      });
    });
  }

  /**
   * 在会话中执行命令（输出会自动累积到buffer中）
   */
  async executeInSession(nodeId: bigint, command: string): Promise<void> {
    const session = this.sessions.get(nodeId);
    if (!session) {
      throw new Error('SSH会话不存在');
    }

    return new Promise((resolve, reject) => {
      // 发送命令，输出会自动通过之前设置的监听器累积到buffer中
      session.channel.write(command + '\n');
      
      // 简单等待命令发送成功
      setTimeout(() => {
        resolve();
      }, 100);
    });
  }

  /**
   * 获取会话的累积输出
   */
  getSessionOutput(nodeId: bigint): string {
    const session = this.sessions.get(nodeId);
    if (!session) {
      throw new Error('SSH会话不存在');
    }
    return session.buffer;
  }

  /**
   * 获取会话的增量输出并清空buffer
   */
  getSessionOutputAndClear(nodeId: bigint): string {
    const session = this.sessions.get(nodeId);
    if (!session) {
      throw new Error('SSH会话不存在');
    }
    const output = session.buffer;
    session.buffer = '';
    return output;
  }

  /**
   * 关闭SSH会话
   */
  closeSession(nodeId: bigint): void {
    const session = this.sessions.get(nodeId);
    if (session) {
      session.channel.end();
      session.conn.end();
      this.sessions.delete(nodeId);
    }
  }
}
