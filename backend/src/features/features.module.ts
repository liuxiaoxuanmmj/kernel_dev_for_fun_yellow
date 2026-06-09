/**
 * @file features.module.ts
 * @description 功能点模块
 *
 * 导出 FeatureRegistry、装饰器、Guard 和 SyncService，
 * 供其他模块使用功能点权限能力。
 */

import { Module } from '@nestjs/common';
import { FeaturesController } from './features.controller.js';
import { FeaturesService } from './features.service.js';
import { FeatureSyncService } from './feature-sync.service.js';
import { FeatureGuard } from './guards/feature.guard.js';
import { AdminRoleGuard } from './guards/admin-role.guard.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [FeaturesController],
  providers: [
    FeaturesService,
    FeatureSyncService,
    FeatureGuard,
    AdminRoleGuard,
  ],
  exports: [FeatureGuard, AdminRoleGuard],
})
export class FeaturesModule {}
