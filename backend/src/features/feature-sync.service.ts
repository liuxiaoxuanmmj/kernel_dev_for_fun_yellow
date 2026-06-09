/**
 * @file feature-sync.service.ts
 * @description 功能点启动同步服务
 *
 * 在应用启动时（onModuleInit）将内存注册表中的功能点元数据
 * 同步到数据库 Feature 表，确保代码中的功能点声明与数据库保持一致。
 *
 * 同步策略：
 * - 新增：代码中有、数据库中没有 → 插入
 * - 更新：代码中有、数据库中也有 → 更新 label/description，激活状态
 * - 删除：代码中没有、数据库中有 → 标记 isActive = false（软删除）
 * - 保护：绝不覆盖 moduleId（由管理员在页面上配置）
 *
 * @design 单一职责原则(SRP)：只负责"启动时同步功能点清单"，
 * 不涉及权限校验或授权管理。
 */

import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { featureRegistry } from './constants/feature-registry.js';

@Injectable()
export class FeatureSyncService implements OnModuleInit {
  private readonly logger = new Logger(FeatureSyncService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * 应用启动时执行同步
   *
   * 在 NestJS 所有模块初始化完成后调用，此时 featureRegistry
   * 中已收集到所有 Controller 上的 @RequireFeature 装饰器元数据。
   */
  async onModuleInit(): Promise<void> {
    this.logger.log('开始同步功能点清单到数据库...');

    const registeredFeatures = featureRegistry.getAll();

    if (registeredFeatures.length === 0) {
      this.logger.log('未发现功能点声明，跳过同步');
      return;
    }

    // 1. Upsert：同步代码中的功能点到数据库
    for (const feature of registeredFeatures) {
      await this.prisma.feature.upsert({
        where: { featureKey: feature.key },
        update: {
          label: feature.label,
          description: feature.description ?? null,
          isActive: true,
          // moduleId 不更新，保留管理员在页面上的配置
        },
        create: {
          featureKey: feature.key,
          label: feature.label,
          description: feature.description ?? null,
          // moduleId 默认为 null，管理员后续在页面上配置
        },
      });
    }

    // 2. 清理：代码中已删除的功能点，标记为 inactive
    const registeredKeys = new Set(registeredFeatures.map((f) => f.key));
    const dbFeatures = await this.prisma.feature.findMany({
      where: { isActive: true },
    });

    for (const dbFeature of dbFeatures) {
      if (!registeredKeys.has(dbFeature.featureKey)) {
        await this.prisma.feature.update({
          where: { id: dbFeature.id },
          data: { isActive: false },
        });
        this.logger.log(`功能点已标记为失效: ${dbFeature.featureKey}`);
      }
    }

    this.logger.log(
      `功能点同步完成，共 ${registeredFeatures.length} 个功能点`,
    );
  }
}
