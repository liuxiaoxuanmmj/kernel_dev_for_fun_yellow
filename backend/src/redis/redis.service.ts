import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private client: Redis;
  private readonly logger = new Logger(RedisService.name);
  private isConnected = false;

  constructor(private configService: ConfigService) {}

  onModuleInit() {
    this.client = new Redis({
      host: this.configService.get('REDIS_HOST', 'localhost'),
      port: this.configService.get('REDIS_PORT', 6379),
      password: this.configService.get('REDIS_PASSWORD'),
      lazyConnect: true, // 延迟连接,允许手动处理连接错误
    });

    // 尝试连接Redis
    this.client.connect().then(() => {
      this.isConnected = true;
      this.logger.log('Redis connected successfully');
    }).catch((error) => {
      this.isConnected = false;
      this.logger.warn('Redis connection failed. Running without Redis cache.');
      this.logger.warn(`Error: ${error.message}`);
      this.logger.warn('Some features may not work properly without Redis.');
    });

    // 监听连接错误事件
    this.client.on('error', (error) => {
      if (this.isConnected) {
        this.logger.error('Redis connection error:', error.message);
      }
    });

    // 监听重连事件
    this.client.on('reconnecting', () => {
      this.logger.log('Attempting to reconnect to Redis...');
    });

    // 监听连接成功事件
    this.client.on('connect', () => {
      this.isConnected = true;
      this.logger.log('Redis connection established');
    });
  }

  onModuleDestroy() {
    if (this.client && this.isConnected) {
      this.client.disconnect();
    }
  }

  getClient(): Redis {
    return this.client;
  }

  isRedisConnected(): boolean {
    return this.isConnected;
  }
}
