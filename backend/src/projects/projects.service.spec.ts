import { Test, TestingModule } from '@nestjs/testing';
import { ProjectsService } from './projects.service';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotFoundException } from '@nestjs/common';

describe('ProjectsService', () => {
  let service: ProjectsService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProjectsService,
        {
          provide: PrismaService,
          useValue: {
            project: {
              create: jest.fn(),
              findMany: jest.fn(),
              findUnique: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
              count: jest.fn(),
            },
            user: {
              findUnique: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<ProjectsService>(ProjectsService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  describe('update', () => {
    it('should update project successfully with valid ownerId', async () => {
      const projectId = BigInt(1);
      const updatedData = {
        name: 'Updated Project',
        ownerId: 'TEST001',
      };
      const existingProject = {
        id: projectId,
        name: 'Old Project',
        description: 'Old description',
        ownerId: 'OLD001',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      const existingUser = {
        id: 'TEST001',
        username: 'testuser',
        password: 'password',
        email: 'test@example.com',
        role: 'ADMINISTRATOR',
        createdAt: new Date(),
      };
      const updatedProject = {
        ...existingProject,
        ...updatedData,
        owner: existingUser,
        members: [],
      };

      jest
        .spyOn(prisma.project, 'findUnique')
        .mockResolvedValue(existingProject);
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(existingUser);
      jest.spyOn(prisma.project, 'update').mockResolvedValue(updatedProject);

      const result = await service.update(projectId, updatedData);

      expect(result).toEqual(updatedProject);
      expect(prisma.project.findUnique).toHaveBeenCalledWith({
        where: { id: projectId },
      });
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'TEST001' },
      });
      expect(prisma.project.update).toHaveBeenCalledWith({
        where: { id: projectId },
        data: updatedData,
        include: { owner: true, members: true },
      });
    });

    it('should throw NotFoundException if user does not exist', async () => {
      const projectId = BigInt(1);
      const updatedData = {
        name: 'Updated Project',
        ownerId: 'NONEXISTENT',
      };
      const existingProject = {
        id: projectId,
        name: 'Old Project',
        description: 'Old description',
        ownerId: 'OLD001',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      jest
        .spyOn(prisma.project, 'findUnique')
        .mockResolvedValue(existingProject);
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(null);

      await expect(service.update(projectId, updatedData)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException if project does not exist', async () => {
      const projectId = BigInt(1);
      const updatedData = {
        name: 'Updated Project',
      };

      jest.spyOn(prisma.project, 'findUnique').mockResolvedValue(null);

      await expect(service.update(projectId, updatedData)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('create', () => {
    it('should create project successfully', async () => {
      const projectData = {
        name: 'New Project',
        description: 'New project description',
        ownerId: 'TEST001',
      };
      const createdProject = {
        id: BigInt(1),
        ...projectData,
        createdAt: new Date(),
        updatedAt: new Date(),
        owner: {
          id: 'TEST001',
          username: 'testuser',
          password: 'password',
          email: 'test@example.com',
          role: 'ADMINISTRATOR',
          createdAt: new Date(),
        },
        members: [],
      };

      jest.spyOn(prisma.project, 'create').mockResolvedValue(createdProject);

      const result = await service.create(projectData);

      expect(result).toEqual(createdProject);
      expect(prisma.project.create).toHaveBeenCalledWith({
        data: projectData,
        include: { owner: true, members: true },
      });
    });
  });

  describe('findAll', () => {
    it('should return all projects with owner and members', async () => {
      const projects = [
        {
          id: BigInt(1),
          name: 'Project 1',
          description: 'Description 1',
          ownerId: 'TEST001',
          createdAt: new Date(),
          updatedAt: new Date(),
          owner: {
            id: 'TEST001',
            username: 'testuser',
            password: 'password',
            email: 'test@example.com',
            role: 'ADMINISTRATOR',
            createdAt: new Date(),
          },
          _count: { members: 2, MRRecord: 5 },
        },
      ];

      jest.spyOn(prisma.project, 'findMany').mockResolvedValue(projects);
      jest.spyOn(prisma.project, 'count').mockResolvedValue(1);

      const result = await service.findAll({ page: 1, pageSize: 10 });

      expect(result.data).toHaveLength(1);
      expect(result.data[0].mrCount).toBe(5);
      expect(result.data[0].memberCount).toBe(2);
      expect(result.total).toBe(1);
      expect(prisma.project.findMany).toHaveBeenCalledWith({
        where: {},
        include: {
          owner: true,
          _count: {
            select: { members: true, MRRecord: true }
          }
        },
        skip: 0,
        take: 10,
        orderBy: { id: 'desc' },
      });
    });
  });
});
