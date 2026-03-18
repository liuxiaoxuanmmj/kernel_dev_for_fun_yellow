export interface ImportError {
  row: number;
  date?: string;
  branch?: string;
  reason: string;
}

export interface ImportResultDto {
  success: boolean;
  message: string;
  data: {
    total: number;
    successCount: number;
    failedCount: number;
    errors: ImportError[];
  };
}

export class BatchDeleteDto {
  ids: string[];
}
