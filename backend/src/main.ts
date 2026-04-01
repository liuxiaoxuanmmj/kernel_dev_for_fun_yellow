import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { HttpExceptionFilter } from './common/http-exception.filter.js';
import { ValidationPipe } from '@nestjs/common';
import morgan from 'morgan';
import express from 'express';
import path from 'path';
import session from 'express-session';
import bodyParser from 'body-parser';

(BigInt.prototype as any).toJSON = function () {
  return this.toString();
};

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // 增加请求体大小限制,支持大批量数据导入
  app.use(bodyParser.json({ limit: '50mb' }));
  app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

  // 添加session支持（OAuth需要）
  app.use(
    session({
      secret: process.env.JWT_SECRET || 'oauth-session-secret',
      resave: false,
      saveUninitialized: false,
      cookie: {
        maxAge: 60000 * 60 * 24, // 24小时
        httpOnly: true,
        secure: false, // 开发环境设为false，生产环境设为true
      },
    }),
  );

  // CORS 配置
  const corsOrigins = process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',')
    : ['http://localhost:3001', 'http://localhost:8080'];

  app.enableCors({
    origin: corsOrigins,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
    allowedHeaders: 'Content-Type,Authorization,Accept,x-api-key',
  });

  app.setGlobalPrefix('api');

  // 配置静态文件服务 - 用于访问上传的文件
  app.use(
    '/uploads',
    express.static(path.join(process.cwd(), 'uploads'), {
      maxAge: '1d',
      etag: true,
      lastModified: true,
    }),
  );

  // 配置前端静态文件服务
  const frontendDistPath = path.join(process.cwd(), '..', 'frontend', 'dist');
  if (require('fs').existsSync(frontendDistPath)) {
    // 对于所有非 API 的请求，返回 index.html
    const expressApp = app.getHttpAdapter().getInstance();
    expressApp.use((req: any, res: any, next: any) => {
      // 如果是 API 请求，跳过
      if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
        return next();
      }
      // 其他请求返回前端静态文件
      express.static(frontendDistPath)(req, res, next);
    });

    // 如果没有匹配到静态文件，返回 index.html
    expressApp.use((req: any, res: any, next: any) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
        return next();
      }
      res.sendFile(path.join(frontendDistPath, 'index.html'));
    });
  }

  // 配置morgan中间件，输出访问日志
  app.use(morgan('combined'));

  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  const port = process.env.PORT ?? 3000;
  await app.listen(port);

  console.log(`Application is running on: http://localhost:${port}`);
  console.log(`CORS origins: ${corsOrigins.join(', ')}`);
}
bootstrap();
