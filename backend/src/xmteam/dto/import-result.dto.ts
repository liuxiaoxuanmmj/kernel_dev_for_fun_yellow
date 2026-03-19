export interface XMTeamImportError {
  row: number;
  teamName?: string;
  reason: string;
}

export interface XMTeamImportResultDto {
  success: boolean;
  message: string;
  data: {
    total: number;
    successCount: number;
    failedCount: number;
    errors: XMTeamImportError[];
  };
}
