import { Controller, Get, Post, Put, Delete, Body, Param, HttpException, HttpStatus } from '@nestjs/common'
import { PaperTagService } from './paper-tag.service.js'

@Controller('paper-tags')
export class PaperTagController {
  constructor(private readonly paperTagService: PaperTagService) {}

  @Get()
  async findAll() {
    return this.paperTagService.findAll()
  }

  @Get(':id')
  async findById(@Param('id') id: string) {
    const tag = await this.paperTagService.findById(id)
    if (!tag) {
      throw new HttpException('标签不存在', HttpStatus.NOT_FOUND)
    }
    return tag
  }

  @Post()
  async create(@Body() body: { name: string; color: string }) {
    if (!body.name || !body.color) {
      throw new HttpException('标签名称和颜色不能为空', HttpStatus.BAD_REQUEST)
    }
    try {
      return await this.paperTagService.create(body.name, body.color)
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new HttpException('标签名称已存在', HttpStatus.CONFLICT)
      }
      throw error
    }
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: { name: string; color: string }) {
    if (!body.name || !body.color) {
      throw new HttpException('标签名称和颜色不能为空', HttpStatus.BAD_REQUEST)
    }
    try {
      return await this.paperTagService.update(id, body.name, body.color)
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new HttpException('标签名称已存在', HttpStatus.CONFLICT)
      }
      throw new HttpException('标签不存在', HttpStatus.NOT_FOUND)
    }
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    try {
      await this.paperTagService.delete(id)
      return { message: '标签删除成功' }
    } catch {
      throw new HttpException('标签不存在', HttpStatus.NOT_FOUND)
    }
  }
}