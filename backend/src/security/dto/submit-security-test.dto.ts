import {
  IsBoolean,
  IsString,
  IsNumber,
  IsOptional,
  IsNotEmpty,
  IsIn,
} from 'class-validator';

export class SubmitSecurityTestDto {
  @IsBoolean()
  brainafkEnabled: boolean;       // 是否启用 brainafk（前端标记，后端根据 apiKey 是否存在决定行为）

  @IsString()
  @IsOptional()
  apiKey?: string;                // API Key → 注入到 TOML 的 claude_auth_token（可选，未提供时使用原始 brainafk.toml）

  @IsString()
  @IsOptional()
  apiBaseUrl?: string;            // API Base URL → 注入到 TOML 的 claude_base_url（必须与 API Key 配对）

  @IsString()
  @IsOptional()
  scanMode?: string;              // 扫描模式（保留，暂不映射到 TOML）

  @IsString()
  @IsOptional()
  scanModules?: string;           // 扫描模块JSON → --modules-json 参数

  @IsString()
  @IsNotEmpty()
  scanModulePath: string;         // 扫描模块路径 → scan 的 PROJECT_PATH 参数

  @IsString()
  @IsOptional()
  description?: string;           // 描述 → --description 参数

  @IsString()
  @IsOptional()
  phases?: string;                // 扫描阶段 → --phases 参数

  @IsString()
  @IsOptional()
  logFile?: string;               // 日志文件名

  @IsString()
  @IsNotEmpty()
  dockerContainerName: string;    // Docker 容器名称

  @IsNumber()
  @IsNotEmpty()
  nodeId: number;                 // 目标节点 ID

  @IsString()
  @IsOptional()
  deviceIp?: string;              // 设备 IP（记录用途，暂不参与业务逻辑）

  @IsString()
  @IsOptional()
  @IsIn(['local', 'remote'])
  device_type?: 'local' | 'remote'; // 设备类型（与前端 TaskSubmitRequest 的 snake_case 命名保持一致）
}