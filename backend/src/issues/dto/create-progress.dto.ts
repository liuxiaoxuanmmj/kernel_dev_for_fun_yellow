import { IsString, MaxLength, IsNotEmpty } from 'class-validator';

export class CreateProgressDto {
  @IsString({ message: '进展内容必须是字符串' })
  @MaxLength(2000, { message: '进展内容不能超过2000字符' })
  @IsNotEmpty({ message: '进展内容不能为空' })
  content: string;
}
