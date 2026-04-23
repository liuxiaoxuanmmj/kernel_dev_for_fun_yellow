import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TestTypeService {
  constructor(private readonly prisma: PrismaService) {}

  async getCategories() {
    return this.prisma.testCategory.findMany({
      orderBy: { sortOrder: 'asc' },
    });
  }

  async getSubCategories() {
    return this.prisma.testSubCategory.findMany({
      orderBy: { sortOrder: 'asc' },
      include: { category: true },
    });
  }

  async getHierarchy() {
    const categories = await this.prisma.testCategory.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        subCategories: {
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    return categories.map((cat) => ({
      id: cat.id,
      code: cat.code,
      name: cat.name,
      sortOrder: cat.sortOrder,
      subCategories: cat.subCategories.map((sub) => ({
        id: sub.id,
        code: sub.code,
        testType: sub.testType,
        name: sub.name,
        items: sub.items,
        sortOrder: sub.sortOrder,
      })),
    }));
  }
}
