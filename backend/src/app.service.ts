import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service.js';

@Injectable()
export class AppService {
  constructor(private prisma: PrismaService) {}

  getHello(): string {
    return 'Hello World!';
  }

  async getDashboardStats() {
    const [
      userCount,
      projectCount,
      branchCount,
      mrCount,
      reviewCount,
      buildCount,
      testCount,
      approvalCount,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.project.count(),
      this.prisma.reviewBranch.count(),
      this.prisma.mRRecord.count(),
      this.prisma.reviewRecord.count(),
      this.prisma.buildTask.count(),
      this.prisma.testResult.count(),
      this.prisma.approvalRecord.count(),
    ]);

    return {
      userCount,
      projectCount,
      branchCount,
      mrCount,
      reviewCount,
      buildCount,
      testCount,
      approvalCount,
    };
  }
}
