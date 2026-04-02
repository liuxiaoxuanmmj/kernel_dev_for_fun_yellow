import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AIAgentController } from './ai-agent.controller';
import { PublicAIAgentController } from './public-ai-agent.controller';
import { AIAgentService } from './ai-agent.service';
import { AgentMonitorService } from './agent-monitor.service';
import { PrismaModule } from '../prisma/prisma.module';
import { RedisModule } from '../redis/redis.module';

@Module({
  imports: [
    PrismaModule,
    RedisModule,
    ScheduleModule.forRoot(), // 导入ScheduleModule以支持定时任务
  ],
  controllers: [AIAgentController, PublicAIAgentController],
  providers: [
    AIAgentService,
    AgentMonitorService, // 注册AgentMonitorService
  ],
  exports: [AIAgentService],
})
export class AIAgentModule {}
