import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FeedbackService } from './feedback.service';
import { CreateFeedbackDto } from './dto/create-feedback.dto';
import { UpdateFeedbackDto } from './dto/update-feedback.dto';
import { QueryFeedbackDto } from './dto/query-feedback.dto';
import { MergeFeedbackDto } from './dto/merge-feedback.dto';
import { RejectFeedbackDto } from './dto/reject-feedback.dto';
import { CloseFeedbackDto } from './dto/close-feedback.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('意见反馈')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Get('statistics')
  @ApiOperation({ summary: '获取意见统计信息' })
  async getStatistics() {
    const data = await this.feedbackService.getStatistics();
    return { success: true, data };
  }

  @Get()
  @ApiOperation({ summary: '获取意见列表' })
  async getFeedbackList(@Query() query: QueryFeedbackDto, @Req() req: any) {
    const userEmail = req.user?.email;
    const data = await this.feedbackService.getFeedbackList(query, userEmail);
    return { success: true, data };
  }

  @Get(':id')
  @ApiOperation({ summary: '根据ID获取意见详情' })
  async getFeedbackById(@Param('id', ParseIntPipe) id: bigint) {
    const data = await this.feedbackService.getFeedbackById(id);
    return { success: true, data };
  }

  @Get(':id/logs')
  @ApiOperation({ summary: '获取意见操作日志' })
  async getFeedbackLogs(@Param('id', ParseIntPipe) id: bigint) {
    const data = await this.feedbackService.getFeedbackLogs(id);
    return { success: true, data };
  }

  @Post()
  @ApiOperation({ summary: '创建意见' })
  async createFeedback(@Body() dto: CreateFeedbackDto, @Req() req: any) {
    const userEmail = req.user?.email || 'system';
    const data = await this.feedbackService.createFeedback(dto, userEmail);
    return { success: true, data };
  }

  @Put(':id')
  @ApiOperation({ summary: '修改意见(提交人)' })
  async updateFeedback(
    @Param('id', ParseIntPipe) id: bigint,
    @Body() dto: UpdateFeedbackDto,
    @Req() req: any,
  ) {
    const userEmail = req.user?.email || 'system';
    const data = await this.feedbackService.updateFeedbackByOwner(
      id,
      dto,
      userEmail,
    );
    return { success: true, data };
  }

  @Delete(':id')
  @ApiOperation({ summary: '删除意见' })
  async deleteFeedback(@Param('id', ParseIntPipe) id: bigint) {
    const data = await this.feedbackService.deleteFeedback(id);
    return { success: true, data };
  }

  // ==================== 意见处理操作 ====================

  @Post(':id/claim')
  @ApiOperation({ summary: '认领意见' })
  async claimFeedback(@Param('id', ParseIntPipe) id: bigint, @Req() req: any) {
    const userEmail = req.user?.email;
    const data = await this.feedbackService.claimFeedback(id, userEmail);
    return { success: true, data };
  }

  @Post(':id/merge')
  @ApiOperation({ summary: '归并意见' })
  async mergeFeedback(
    @Param('id', ParseIntPipe) id: bigint,
    @Body() dto: MergeFeedbackDto,
    @Req() req: any,
  ) {
    const userEmail = req.user?.email;
    const data = await this.feedbackService.mergeFeedback(id, dto, userEmail);
    return { success: true, data };
  }

  @Post(':id/reject')
  @ApiOperation({ summary: '拒绝意见' })
  async rejectFeedback(
    @Param('id', ParseIntPipe) id: bigint,
    @Body() dto: RejectFeedbackDto,
    @Req() req: any,
  ) {
    const userEmail = req.user?.email;
    const data = await this.feedbackService.rejectFeedback(id, dto, userEmail);
    return { success: true, data };
  }

  @Post(':id/close')
  @ApiOperation({ summary: '关闭意见' })
  async closeFeedback(
    @Param('id', ParseIntPipe) id: bigint,
    @Body() dto: CloseFeedbackDto,
    @Req() req: any,
  ) {
    const userEmail = req.user?.email;
    const data = await this.feedbackService.closeFeedback(id, dto, userEmail);
    return { success: true, data };
  }
}
