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
import { FeedbackService } from './feedback.service';
import { CreateFeedbackDto } from './dto/create-feedback.dto';
import { UpdateFeedbackDto } from './dto/update-feedback.dto';
import { QueryFeedbackDto } from './dto/query-feedback.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Get('statistics')
  async getStatistics() {
    const data = await this.feedbackService.getStatistics();
    return { success: true, data };
  }

  @Get()
  async getFeedbackList(@Query() query: QueryFeedbackDto, @Req() req: any) {
    const userEmail = req.user?.email;
    const data = await this.feedbackService.getFeedbackList(query, userEmail);
    return { success: true, data };
  }

  @Get(':id')
  async getFeedbackById(@Param('id', ParseIntPipe) id: bigint) {
    const data = await this.feedbackService.getFeedbackById(id);
    return { success: true, data };
  }

  @Post()
  async createFeedback(@Body() dto: CreateFeedbackDto, @Req() req: any) {
    const userEmail = req.user?.email || 'system';
    const data = await this.feedbackService.createFeedback(dto, userEmail);
    return { success: true, data };
  }

  @Put(':id')
  async updateFeedback(
    @Param('id', ParseIntPipe) id: bigint,
    @Body() dto: UpdateFeedbackDto,
    @Req() req: any,
  ) {
    const userEmail = req.user?.email || 'system';
    const data = await this.feedbackService.updateFeedback(id, dto, userEmail);
    return { success: true, data };
  }

  @Delete(':id')
  async deleteFeedback(@Param('id', ParseIntPipe) id: bigint) {
    const data = await this.feedbackService.deleteFeedback(id);
    return { success: true, data };
  }
}
