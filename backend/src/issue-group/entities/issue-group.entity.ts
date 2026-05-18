export interface IssueGroup {
  id: string;
  familyId: string | null;  // 群组标识（父单issueNumber或自身issueNumber）
  issueNumber: string;
  problemVersion: string;
  reviewConclusion?: string;
  reviewTime?: Date;
  isWarning?: boolean;
  legacyIssue?: string;
  operationRecords?: OperationRecord[];
  createdAt: Date;
  updatedAt: Date;
}

export interface OperationRecord {
  userId: string;
  userName: string;
  operationTime: string;
  fieldName: string;
  oldValue: any;
  newValue: any;
}
