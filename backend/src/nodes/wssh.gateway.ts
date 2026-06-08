import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { Client, ClientChannel } from 'ssh2';
import iconv from 'iconv-lite';

export interface WsshSession {
  nodeId: string;
  socket: Socket;
  channel: ClientChannel;
  conn: Client;
}

@WebSocketGateway({
  path: '/wssh',
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
})
export class WsshGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(WsshGateway.name);
  private sessions: Map<string, WsshSession> = new Map();

  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    this.logger.log(`WebSocket client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`WebSocket client disconnected: ${client.id}`);
    // 关闭相关的SSH会话
    this.sessions.forEach((session, key) => {
      if (session.socket.id === client.id) {
        this.closeSession(key);
      }
    });
  }

  @SubscribeMessage('ssh_connect')
  handleConnect(
    @MessageBody() data: { nodeId: string; ipAddress: string; port: number; username: string; password: string },
    @ConnectedSocket() client: Socket,
  ) {
    this.logger.log(`SSH连接请求: nodeId=${data.nodeId}, ip=${data.ipAddress}`);
    
    const conn = new Client();
    
    conn.on('ready', () => {
      this.logger.log(`SSH连接成功: ${data.ipAddress}`);
      
      conn.shell(
        {
          cols: 80,
          rows: 24,
          term: 'xterm-256color',
        } as any,
        (err, channel) => {
          if (err) {
            conn.end();
            client.emit('ssh_error', { message: `创建shell失败: ${err.message}` });
            return;
          }

          const sessionId = `${data.nodeId}-${client.id}`;
          const session: WsshSession = {
            nodeId: data.nodeId,
            socket: client,
            channel,
            conn,
          };

          this.sessions.set(sessionId, session);

          // 监听SSH输出
          channel.on('data', (buffer: Buffer) => {
            const output = iconv.decode(buffer, 'utf-8');
            client.emit('output', { sessionId, data: output });
          });

          channel.stderr.on('data', (buffer: Buffer) => {
            const output = iconv.decode(buffer, 'utf-8');
            client.emit('output', { sessionId, data: output });
          });

          channel.on('close', () => {
            this.logger.log(`SSH通道关闭: ${data.ipAddress}`);
            this.sessions.delete(sessionId);
            client.emit('ssh_close', { sessionId });
          });

          channel.on('error', (err) => {
            this.logger.error(`SSH通道错误: ${err.message}`);
            client.emit('ssh_error', { message: err.message });
          });

          // 发送SSH连接成功消息
          client.emit('ssh_connected', { success: true, sessionId });
        },
      );
    });

    conn.on('error', (err) => {
      this.logger.error(`SSH连接失败: ${data.ipAddress}, 错误: ${err.message}`);
      client.emit('ssh_error', { message: `SSH连接失败: ${err.message}` });
    });

    try {
      conn.connect({
        host: data.ipAddress,
        port: data.port || 22,
        username: data.username,
        password: data.password,
        readyTimeout: 10000,
      });
    } catch (err: any) {
      this.logger.error(`SSH连接异常: ${err.message}`);
      client.emit('ssh_error', { message: err.message });
    }
  }

  @SubscribeMessage('input')
  handleInput(
    @MessageBody() data: { sessionId: string; data: string },
    @ConnectedSocket() client: Socket,
  ) {
    const session = this.sessions.get(data.sessionId);
    if (!session) {
      return;
    }

    try {
      session.channel.write(data.data);
    } catch (err: any) {
      this.logger.error(`输入发送失败: ${err.message}`);
    }
  }

  @SubscribeMessage('resize')
  handleResize(
    @MessageBody() data: { cols: number; rows: number },
    @ConnectedSocket() client: Socket,
  ) {
    // 查找该客户端的会话
    for (const [, session] of this.sessions) {
      if (session.socket.id === client.id) {
        try {
          session.channel.setWindow(data.rows, data.cols, 0, 0);
        } catch (err: any) {
          this.logger.error(`窗口调整失败: ${err.message}`);
        }
        break;
      }
    }
  }

  @SubscribeMessage('ssh_disconnect')
  async handleSshDisconnect(
    @MessageBody() data: { sessionId: string },
    @ConnectedSocket() client: Socket,
  ) {
    this.closeSession(data.sessionId);
    client.emit('disconnect', { success: true });
  }

  private closeSession(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      try {
        session.channel.end();
        session.conn.end();
      } catch (err) {
        this.logger.warn(`关闭会话失败: ${err.message}`);
      }
      this.sessions.delete(sessionId);
    }
  }
}