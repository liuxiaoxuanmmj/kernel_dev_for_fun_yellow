import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  Query,
} from '@nestjs/common';
import { ProjectsService } from './projects.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { QueryProjectDto, QueryProjectMRDto } from './dto/query-project.dto.js';

@Controller('projects')
@UseGuards(JwtAuthGuard)
export class ProjectsController {
  constructor(private projectsService: ProjectsService) {}

  @Post()
  create(@Body() createProjectDto: { name: string; description?: string }) {
    return this.projectsService.create(createProjectDto);
  }

  @Get()
  findAll(@Query() query: QueryProjectDto) {
    return this.projectsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.projectsService.findOne(BigInt(id));
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @Body() updateProjectDto: { name?: string; description?: string; status?: string; ownerId?: string },
  ) {
    return this.projectsService.update(BigInt(id), updateProjectDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.projectsService.remove(BigInt(id));
  }

  @Post(':projectId/members')
  addMember(
    @Param('projectId') projectId: string,
    @Body() body: { userId: string },
  ) {
    return this.projectsService.addMember(BigInt(projectId), body.userId);
  }

  @Delete(':projectId/members/:userId')
  removeMember(
    @Param('projectId') projectId: string,
    @Param('userId') userId: string,
  ) {
    return this.projectsService.removeMember(BigInt(projectId), userId);
  }

  @Get(':projectId/members')
  getMembers(@Param('projectId') projectId: string) {
    return this.projectsService.getMembers(BigInt(projectId));
  }

  @Get(':projectId/mrs')
  getProjectMRs(
    @Param('projectId') projectId: string,
    @Query() query: QueryProjectMRDto,
  ) {
    return this.projectsService.getProjectMRs(BigInt(projectId), query);
  }

  @Get('user/:userId/projects')
  getUserProjects(@Param('userId') userId: string) {
    return this.projectsService.getUserProjects(userId);
  }
}
