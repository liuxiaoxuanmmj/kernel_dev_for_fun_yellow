import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  ParseIntPipe,
} from '@nestjs/common';
import { AIAgentService } from './ai-agent.service';
import { PublicCreateTaskDto } from './dto/public-create-task.dto';
import { QueryAIAgentTaskDto } from './dto/query-task.dto';

@Controller('public/ai-agent')
export class PublicAIAgentController {
  constructor(private readonly aiAgentService: AIAgentService) {}

  private readonly DEFAULT_USER = 'testuser@example.com';

  @Get('status')
  async getAgentStatus() {
    const data = await this.aiAgentService.getAgentStatus();
    return { success: true, data };
  }

  @Get('statistics')
  async getStatistics() {
    const data = await this.aiAgentService.getStatistics();
    return { success: true, data };
  }

  @Get('tasks')
  async getTaskList(@Query() query: QueryAIAgentTaskDto) {
    const data = await this.aiAgentService.getTaskList(query);
    return { success: true, data };
  }

  @Get('tasks/:id')
  async getTaskById(@Param('id', ParseIntPipe) id: bigint) {
    const data = await this.aiAgentService.getTaskById(id);
    return { success: true, data };
  }

  @Post('tasks')
  async createTask(@Body() dto: PublicCreateTaskDto) {
    const data = await this.aiAgentService.createTaskWithAuth(
      {
        agentType: dto.agentType,
        source: dto.source,
        result: dto.result,
      },
      dto.username,
      dto.password
    );
    return { success: true, data };
  }

  @Post('tasks/:id/start')
  async startTask(@Param('id', ParseIntPipe) id: bigint) {
    const data = await this.aiAgentService.startTask(id);
    return { success: true, data };
  }

  @Post('tasks/:id/stop')
  async stopTask(@Param('id', ParseIntPipe) id: bigint) {
    const data = await this.aiAgentService.stopTask(id);
    return { success: true, data };
  }
}
