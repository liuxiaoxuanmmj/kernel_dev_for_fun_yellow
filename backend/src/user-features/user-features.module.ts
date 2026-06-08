/**
 * @file user-features.module.ts
 * @description 用户功能授权模块
 */

import { Module } from '@nestjs/common';
import { UserFeaturesController } from './user-features.controller.js';
import { UserFeaturesService } from './user-features.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [UserFeaturesController],
  providers: [UserFeaturesService],
  exports: [UserFeaturesService],
})
export class UserFeaturesModule {}
