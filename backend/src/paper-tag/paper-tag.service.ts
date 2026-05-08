import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service.js'

@Injectable()
export class PaperTagService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.paperTag.findMany()
  }

  async findById(id: string) {
    return this.prisma.paperTag.findUnique({ where: { id } })
  }

  async create(name: string, color: string) {
    return this.prisma.paperTag.create({ data: { name, color } })
  }

  async update(id: string, name: string, color: string) {
    return this.prisma.paperTag.update({
      where: { id },
      data: { name, color },
    })
  }

  async delete(id: string) {
    await this.prisma.paperToTag.deleteMany({
      where: { tagId: id },
    })
    return this.prisma.paperTag.delete({ where: { id } })
  }
}