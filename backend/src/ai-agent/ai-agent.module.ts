import { Module } from '@nestjs/common';
import { AIAgentController } from './ai-agent.controller';
import { PublicAIAgentController } from './public-ai-agent.controller';
import { AIAgentService } from './ai-agent.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [AIAgentController, PublicAIAgentController],
  providers: [AIAgentService],
  exports: [AIAgentService],
})
export class AIAgentModule {}
