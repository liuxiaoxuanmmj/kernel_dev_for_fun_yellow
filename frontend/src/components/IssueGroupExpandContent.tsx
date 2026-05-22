import React, { useState, useEffect, useCallback } from 'react';
import { Table, Spin, Empty, Tooltip, Switch, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import issueGroupService, { IssueGroupRecord } from '../services/issue-group.service';
import InlineIssueGroupEdit from './InlineIssueGroupEdit';
import InlineDatePickerEdit from './InlineDatePickerEdit';
import OperationRecordTooltip from './OperationRecordTooltip';

interface IssueGroupExpandContentProps {
  family?: string; // Issue.family字段，指向IssueGroup.id
  onRefresh?: () => void; // 刷新父表格回调
}

const IssueGroupExpandContent: React.FC<IssueGroupExpandContentProps> = ({ family, onRefresh }) => {
  const [records, setRecords] = useState<IssueGroupRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingCell, setEditingCell] = useState<{ recordId: string | null; field: string | null }>({
    recordId: null,
    field: null,
  });

  const fetchRecords = useCallback(async () => {
    if (!family) {
      setRecords([]);
      return;
    }

    setLoading(true);
    try {
      const result = await issueGroupService.getRecordsByFamily(family);
      setRecords(result.data);
    } catch (error) {
      message.error('加载评审记录失败');
    } finally {
      setLoading(false);
    }
  }, [family]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const columns: ColumnsType<IssueGroupRecord> = [
    {
      title: '问题单号',
      dataIndex: 'issueNumber',
      width: 150,
      render: (text: string) => (
        <Tooltip title="该字段不可编辑">
          <span style={{ color: '#999' }}>{text}</span>
        </Tooltip>
      ),
    },
    {
      title: '问题版本',
      dataIndex: 'problemVersion',
      width: 120,
      render: (text: string) => (
        <Tooltip title="该字段不可编辑">
          <span style={{ color: '#999' }}>{text}</span>
        </Tooltip>
      ),
    },
    {
      title: '评审结论',
      dataIndex: 'reviewConclusion',
      width: 120,
      onCell: (record: IssueGroupRecord) => ({
        onDoubleClick: (event) => {
          event.stopPropagation();
          setEditingCell({ recordId: record.id, field: 'reviewConclusion' });
        },
        style: { cursor: 'pointer' },
      }),
      render: (text: string, record: IssueGroupRecord) => (
        <InlineIssueGroupEdit
          value={text}
          field="reviewConclusion"
          recordId={record.id}
          onSave={fetchRecords}
          editing={editingCell.recordId === record.id && editingCell.field === 'reviewConclusion'}
          setEditing={(editing) => {
            if (editing) {
              setEditingCell({ recordId: record.id, field: 'reviewConclusion' });
            } else {
              setEditingCell({ recordId: null, field: null });
            }
          }}
          size="small"
        />
      ),
    },
    {
      title: '评审时间',
      dataIndex: 'reviewTime',
      width: 180,
      onCell: (record: IssueGroupRecord) => ({
        onDoubleClick: (event) => {
          event.stopPropagation();
          setEditingCell({ recordId: record.id, field: 'reviewTime' });
        },
        style: { cursor: 'pointer' },
      }),
      render: (time: string, record: IssueGroupRecord) => (
        <InlineDatePickerEdit
          value={time}
          recordId={record.id}
          onSave={fetchRecords}
          editing={editingCell.recordId === record.id && editingCell.field === 'reviewTime'}
          setEditing={(editing) => {
            if (editing) {
              setEditingCell({ recordId: record.id, field: 'reviewTime' });
            } else {
              setEditingCell({ recordId: null, field: null });
            }
          }}
        />
      ),
    },
    {
      title: '是否预警',
      dataIndex: 'isWarning',
      width: 100,
      render: (value: boolean, record: IssueGroupRecord) => (
        <Switch
          size="small"
          checked={value || false}
          onChange={async (checked) => {
            try {
              await issueGroupService.updateField(record.id, {
                field: 'isWarning',
                value: checked,
              });
              message.success('保存成功');
              fetchRecords();
              onRefresh?.();
            } catch (error) {
              message.error('保存失败');
            }
          }}
        />
      ),
    },
    {
      title: '遗留问题',
      dataIndex: 'legacyIssue',
      width: 200,
      onCell: (record: IssueGroupRecord) => ({
        onDoubleClick: (event) => {
          event.stopPropagation();
          setEditingCell({ recordId: record.id, field: 'legacyIssue' });
        },
        style: { cursor: 'pointer' },
      }),
      render: (text: string, record: IssueGroupRecord) => (
        <InlineIssueGroupEdit
          value={text}
          field="legacyIssue"
          recordId={record.id}
          onSave={fetchRecords}
          editing={editingCell.recordId === record.id && editingCell.field === 'legacyIssue'}
          setEditing={(editing) => {
            if (editing) {
              setEditingCell({ recordId: record.id, field: 'legacyIssue' });
            } else {
              setEditingCell({ recordId: null, field: null });
            }
          }}
          size="small"
        />
      ),
    },
    {
      title: '操作记录',
      dataIndex: 'operationRecords',
      width: 100,
      render: (records: any[]) => <OperationRecordTooltip records={records} />,
    },
  ];

  if (loading) return <Spin />;

  if (!family || records.length === 0) {
    return <Empty description="暂无评审记录" />;
  }

  return (
    <Table
      columns={columns}
      dataSource={records}
      rowKey="id"
      size="small"
      pagination={false}
    />
  );
};

export default IssueGroupExpandContent;
