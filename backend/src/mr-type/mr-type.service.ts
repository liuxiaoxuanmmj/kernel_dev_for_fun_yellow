import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class MRTypeService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.mRType.findMany();
  }

  async create(name: string) {
    return this.prisma.mRType.create({
      data: {
        name,
      },
    });
  }
}
