import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';

// 模拟数据
const mockUsers = [
  {
    id: 'testuser',
    username: 'testuser',
    password: '$2a$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', // test123456
    email: 'test@example.com',
    role: 'ADMINISTRATOR',
    createdAt: new Date(),
    Projects: [],
    projects: [],
  },
];

const mockProjects = [
  {
    id: BigInt(1),
    name: 'Test Project',
    description: 'A test project',
    ownerId: 'testuser',
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  // 模拟Prisma客户端方法
  user = {
    findUnique: async (args: any) => {
      return mockUsers.find(user => user.id === args.where.id);
    },
    findFirst: async (args: any) => {
      return mockUsers.find(user => user.username === args.where.username);
    },
    findMany: async (args?: any) => mockUsers,
    create: async (args: any) => args.data,
    update: async (args: any) => ({ ...mockUsers[0], ...args.data, Projects: [], projects: [] }),
    delete: async (args: any) => mockUsers[0],
  };

  project = {
    findUnique: async (args: any) => {
      const project = mockProjects.find(project => project.id === args.where.id);
      return project ? { ...project, members: [], owner: mockUsers[0] } : null;
    },
    findMany: async (args?: any) => {
      return mockProjects.map(project => ({
        ...project,
        members: [],
        owner: mockUsers[0]
      }));
    },
    create: async (args: any) => ({ ...args.data, members: [], owner: mockUsers[0] }),
    update: async (args: any) => ({ ...mockProjects[0], ...args.data, members: [], owner: mockUsers[0] }),
    delete: async (args: any) => mockProjects[0],
  };

  mrRecord = {
    findUnique: async (args: any) => null,
    findMany: async (args?: any) => [],
    create: async (args: any) => args.data,
    update: async (args: any) => args.data,
    delete: async (args: any) => null,
  };

  reviewRecord = {
    findUnique: async (args: any) => null,
    findMany: async (args?: any) => [],
    create: async (args: any) => args.data,
    update: async (args: any) => args.data,
    delete: async (args: any) => null,
  };

  approvalRecord = {
    findUnique: async (args: any) => null,
    findMany: async (args?: any) => [],
    create: async (args: any) => args.data,
    update: async (args: any) => args.data,
    delete: async (args: any) => null,
  };

  buildTask = {
    findUnique: async (args: any) => null,
    findMany: async (args?: any) => [],
    create: async (args: any) => args.data,
    update: async (args: any) => args.data,
    delete: async (args: any) => null,
  };

  testResult = {
    findUnique: async (args: any) => null,
    findMany: async (args?: any) => [],
    create: async (args: any) => args.data,
    update: async (args: any) => args.data,
    delete: async (args: any) => null,
  };

  reviewBranch = {
    findUnique: async (args: any) => null,
    findMany: async (args?: any) => [],
    create: async (args: any) => args.data,
    update: async (args: any) => args.data,
    delete: async (args: any) => null,
  };

  auditLog = {
    create: async (args: any) => args.data,
  };

  async onModuleInit() {
    console.log('Mock PrismaService initialized');
  }

  async onModuleDestroy() {
    console.log('Mock PrismaService destroyed');
  }

  async $connect() {
    console.log('Mock PrismaService connected');
  }

  async $disconnect() {
    console.log('Mock PrismaService disconnected');
  }
}
