import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  Req,
  Logger,
} from '@nestjs/common';
import { AIAgentService } from './ai-agent.service';
import { CreateAIAgentTaskDto } from './dto/create-task.dto';
import { QueryAIAgentTaskDto } from './dto/query-task.dto';
import { UpdateAIAgentTaskDto } from './dto/update-task.dto';
import { PublicCreateTaskDto } from './dto/public-create-task.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('ai-agent')
export class AIAgentController {
  private readonly logger = new Logger(AIAgentController.name);
  constructor(private readonly aiAgentService: AIAgentService) {}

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
    this.logger.log('Received query: ' + JSON.stringify(query));
    const data = await this.aiAgentService.getTaskList(query);
    return { success: true, data };
  }

  @Get('tasks/:id')
  async getTaskById(@Param('id', ParseIntPipe) id: bigint) {
    const data = await this.aiAgentService.getTaskById(id);
    return { success: true, data };
  }

  @Post('tasks')
  async createTask(@Body() dto: CreateAIAgentTaskDto, @Req() req: any) {
    const userEmail = req.user?.email || 'system';
    const data = await this.aiAgentService.createTask(dto, userEmail);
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

  @Post('tasks/:id')
  async updateTask(
    @Param('id', ParseIntPipe) id: bigint,
    @Body() dto: UpdateAIAgentTaskDto,
    @Req() req: any,
  ) {
    const userEmail = req.user?.email || 'system';
    const data = await this.aiAgentService.updateTask(id, dto, userEmail);
    return { success: true, data };
  }

  @Delete('tasks/:id')
  async deleteTask(@Param('id', ParseIntPipe) id: bigint) {
    const data = await this.aiAgentService.deleteTask(id);
    return { success: true, data };
  }
}
