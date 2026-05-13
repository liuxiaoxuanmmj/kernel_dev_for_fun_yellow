export interface IssueGroup {
  id: string;
  familyId: number;  // 新增：群组标识ID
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
