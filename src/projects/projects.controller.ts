import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('projects')
@UseGuards(JwtAuthGuard)
export class ProjectsController {
  constructor(private projectsService: ProjectsService) {}

  @Post()
  create(@Body() createProjectDto: { name: string; description?: string }) {
    return this.projectsService.create(createProjectDto);
  }

  @Get()
  findAll() {
    return this.projectsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.projectsService.findOne(id);
  }

  @Put(':id')
  update(@Param('id') id: string, 
           @Body() updateProjectDto: { name?: string; description?: string }) {
    return this.projectsService.update(id, updateProjectDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.projectsService.remove(id);
  }

  @Post(':projectId/members')
  addMember(@Param('projectId') projectId: string,
            @Body() body: { userId: string; role: string }) {
    return this.projectsService.addMember(projectId, body.userId, body.role);
  }

  @Delete(':projectId/members/:userId')
  removeMember(@Param('projectId') projectId: string,
              @Param('userId') userId: string) {
    return this.projectsService.removeMember(projectId, userId);
  }

  @Get(':projectId/members')
  getMembers(@Param('projectId') projectId: string) {
    return this.projectsService.getMembers(projectId);
  }

  @Get('user/:userId/projects')
  getUserProjects(@Param('userId') userId: string) {
    return this.projectsService.getUserProjects(userId);
  }
}
