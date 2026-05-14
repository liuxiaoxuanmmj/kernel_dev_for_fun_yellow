import React from 'react';
import { Tooltip, Tag } from 'antd';
import dayjs from 'dayjs';

interface OperationRecord {
  userId: string;
  userName: string;
  operationTime: string;
  fieldName: string;
  oldValue: any;
  newValue: any;
}

interface OperationRecordTooltipProps {
  records?: OperationRecord[];
}

const OperationRecordTooltip: React.FC<OperationRecordTooltipProps> = ({ records }) => {
  if (!records || records.length === 0) {
    return <span style={{ color: '#999' }}>-</span>;
  }

  const fieldNameMap: Record<string, string> = {
    reviewConclusion: '评审结论',
    reviewTime: '评审时间',
    isWarning: '是否预警',
    legacyIssue: '遗留问题',
  };

  return (
    <Tooltip
      title={
        <div style={{ maxHeight: 200, overflow: 'auto' }}>
          {records.map((r, index) => (
            <div
              key={index}
              style={{
                marginBottom: 8,
                padding: '4px 8px',
                background: index % 2 === 0 ? 'rgba(255,255,255,0.1)' : 'transparent',
              }}
            >
              <div style={{ fontWeight: 'bold' }}>
                {r.userName} - {dayjs(r.operationTime).format('YYYY-MM-DD HH:mm:ss')}
              </div>
              <div>
                {fieldNameMap[r.fieldName] || r.fieldName}: {String(r.oldValue || '-')} →{' '}
                {String(r.newValue || '-')}
              </div>
            </div>
          ))}
        </div>
      }
      color="#1f1f1f"
    >
      <Tag color="blue">{records.length}条操作</Tag>
    </Tooltip>
  );
};

export default OperationRecordTooltip;
