import { Module } from '@nestjs/common';
import { ProblemTagsService } from './problem-tags.service.js';
import { ProblemTagsController } from './problem-tags.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  controllers: [ProblemTagsController],
  providers: [ProblemTagsService],
  exports: [ProblemTagsService],
})
export class ProblemTagsModule {}
