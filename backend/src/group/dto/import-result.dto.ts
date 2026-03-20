export interface GroupImportError {
  row: number;
  groupName?: string;
  reason: string;
}

export interface GroupImportResultDto {
  success: boolean;
  message: string;
  data: {
    total: number;
    successCount: number;
    failedCount: number;
    errors: GroupImportError[];
  };
}
