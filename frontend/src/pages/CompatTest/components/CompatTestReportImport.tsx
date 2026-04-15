import React, { useState } from 'react';
import { Modal, Upload, Button, message, Table, Alert, Space, Progress, Select, Tag } from 'antd';
import { UploadOutlined, FileExcelOutlined, CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';
import * as XLSX from 'xlsx';
import { compatTestService } from '../../../services/compatTest.service';

interface CompatTestReportImportProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface ImportRow {
  key: number;
  taskId: string;
  version: string;
  deviceModel: string;
  deviceSn: string;
  testSuite: string;
  testCase: string;
  logLink: string;
  testResult: string;
  problemType: string;
  status: 'pending' | 'success' | 'error';
  message?: string;
}

const testSuiteOptions = [
  { value: 'SYSCALL', label: 'SYSCALL', aliases: ['syscall', '系统调用'] },
  { value: 'PROCFS', label: 'PROCFS', aliases: ['procfs', 'proc', 'proc文件系统'] },
  { value: 'SYSFS', label: 'SYSFS', aliases: ['sysfs', 'sys', 'sys文件系统'] },
  { value: 'LDK', label: 'LDK', aliases: ['ldk', 'LDK接口'] },
];

const testResultOptions = [
  { value: 'SUCCESS', label: '成功', color: 'green', aliases: ['成功', 'SUCCESS', 'success', '通过'] },
  { value: 'FAILED', label: '失败', color: 'red', aliases: ['失败', 'FAILED', 'failed', '不通过'] },
  { value: 'TIMEOUT', label: '超时', color: 'orange', aliases: ['超时', 'TIMEOUT', 'timeout'] },
  { value: 'NOT_EXECUTED', label: '未执行', color: 'default', aliases: ['未执行', 'NOT_EXECUTED', 'not_executed', '跳过'] },
];

function normalizeTestSuite(value: string): string {
  const lower = String(value || '').toLowerCase().trim();
  for (const opt of testSuiteOptions) {
    if (opt.value.toLowerCase() === lower || opt.aliases.some(a => a.toLowerCase() === lower)) {
      return opt.value;
    }
  }
  return 'SYSCALL';
}

function normalizeTestResult(value: string): string {
  const str = String(value || '').trim();
  for (const opt of testResultOptions) {
    if (opt.value === str || opt.aliases.some(a => a === str || a.toLowerCase() === str.toLowerCase())) {
      return opt.value;
    }
  }
  return 'SUCCESS';
}

export const CompatTestReportImport: React.FC<CompatTestReportImportProps> = ({
  visible,
  onClose,
  onSuccess,
}) => {
  const [fileList, setFileList] = useState<any[]>([]);
  const [importData, setImportData] = useState<ImportRow[]>([]); // 完整数据（用于导入）
  const [previewData, setPreviewData] = useState<ImportRow[]>([]); // 预览数据（只显示前10条）
  const [totalCount, setTotalCount] = useState<number>(0); // 总数据量
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);

  const handleFileChange = (info: any) => {
    setFileList(info.fileList.slice(-1));
    
    const file = info.file.originFileObj || info.file;
    if (file && file instanceof File) {
      parseExcelFile(file);
    }
  };

  const parseExcelFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        
        const parsedData: ImportRow[] = [];
        for (let i = 1; i < jsonData.length; i++) {
          const row = jsonData[i] as any[];
          if (row && row.length >= 1 && row[0]) {
            parsedData.push({
              key: i,
              taskId: String(row[0] || ''),
              version: String(row[1] || ''),
              deviceModel: String(row[2] || ''),
              deviceSn: String(row[3] || ''),
              testSuite: normalizeTestSuite(String(row[4] || '')),
              testCase: String(row[5] || ''),
              logLink: String(row[6] || ''),
              testResult: normalizeTestResult(String(row[7] || '')),
              problemType: String(row[8] || ''),
              status: 'pending',
            });
          }
        }
        
        // 保存完整数据用于导入
        setImportData(parsedData);
        // 只保存前10条用于预览
        setPreviewData(parsedData.slice(0, 10));
        // 保存总数据量
        setTotalCount(parsedData.length);
        
        if (parsedData.length > 0) {
          console.log('解析的第一条数据:', parsedData[0]);
          console.log('taskId:', parsedData[0].taskId, 'version:', parsedData[0].version);
          if (parsedData.length > 10) {
            message.success(`成功解析 ${parsedData.length} 条数据（预览显示前10条）`);
          } else {
            message.success(`成功解析 ${parsedData.length} 条数据`);
          }
        } else {
          message.warning('未解析到有效数据，请检查文件格式');
        }
      } catch (error) {
        message.error('解析Excel文件失败，请检查文件格式');
        console.error('Parse error:', error);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleImport = async () => {
    if (importData.length === 0) {
      message.warning('请先选择要导入的文件');
      return;
    }

    setImporting(true);
    setImportProgress(0);

    const reports = importData.map(row => ({
      taskId: row.taskId,
      version: row.version,
      deviceModel: row.deviceModel,
      deviceSn: row.deviceSn,
      testSuite: row.testSuite as 'SYSCALL' | 'PROCFS' | 'SYSFS' | 'LDK',
      testCase: row.testCase,
      logLink: row.logLink,
      testResult: row.testResult as 'SUCCESS' | 'FAILED' | 'TIMEOUT' | 'NOT_EXECUTED',
      problemType: row.problemType,
    }));

    try {
      setImportProgress(50);
      const result = await compatTestService.importCompatTestReports({ reports });
      setImportProgress(100);
      
      const successCount = result.data?.successCount || reports.length;
      message.success(`导入完成：成功 ${successCount} 条`);
      
      setImportData(prev => prev.map(row => ({ ...row, status: 'success' as const })));
      onSuccess();
    } catch (error: any) {
      message.error(error.message || '导入失败');
      setImportData(prev => prev.map(row => ({ ...row, status: 'error' as const, message: error.message })));
    }

    setImporting(false);
  };

  const handleClose = () => {
    setFileList([]);
    setImportData([]);
    setPreviewData([]);
    setTotalCount(0);
    setImportProgress(0);
    onClose();
  };

  const columns = [
    {
      title: '任务ID',
      dataIndex: 'taskId',
      key: 'taskId',
      width: 120,
      ellipsis: true,
    },
    {
      title: '版本',
      dataIndex: 'version',
      key: 'version',
      width: 80,
    },
    {
      title: '设备型号',
      dataIndex: 'deviceModel',
      key: 'deviceModel',
      width: 100,
    },
    {
      title: '测试套',
      dataIndex: 'testSuite',
      key: 'testSuite',
      width: 80,
      render: (val: string) => <Tag color="blue">{val}</Tag>,
    },
    {
      title: '测试用例',
      dataIndex: 'testCase',
      key: 'testCase',
      width: 150,
      ellipsis: true,
    },
    {
      title: '测试结果',
      dataIndex: 'testResult',
      key: 'testResult',
      width: 80,
      render: (val: string) => {
        const option = testResultOptions.find(t => t.value === val);
        return <Tag color={option?.color || 'default'}>{option?.label || val}</Tag>;
      },
    },
    {
      title: '问题类型',
      dataIndex: 'problemType',
      key: 'problemType',
      width: 100,
      ellipsis: true,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 80,
      render: (status: string) => {
        if (status === 'success') {
          return <CheckCircleOutlined style={{ color: '#52c41a' }} />;
        } else if (status === 'error') {
          return <CloseCircleOutlined style={{ color: '#ff4d4f' }} />;
        }
        return <span style={{ color: '#999' }}>待导入</span>;
      },
    },
  ];

  return (
    <Modal
      title="导入测试结果"
      open={visible}
      onCancel={handleClose}
      width={1000}
      footer={[
        <Button key="cancel" onClick={handleClose}>
          取消
        </Button>,
        <Button
          key="import"
          type="primary"
          onClick={handleImport}
          loading={importing}
          disabled={importData.length === 0}
        >
          导入
        </Button>,
      ]}
    >
      <Alert
        message="导入说明"
        description={
          <div>
            <p>请上传Excel文件，文件格式要求：</p>
            <p>第一行为表头：任务ID、版本、设备型号、设备SN、测试套、测试用例、日志链接、测试结果、问题类型</p>
            <p>从第二行开始为数据行</p>
            <p>测试套可选值：SYSCALL、PROCFS、SYSFS、LDK</p>
            <p>测试结果可选值：SUCCESS、FAILED、TIMEOUT、NOT_EXECUTED</p>
          </div>
        }
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
      />

      <Upload
        accept=".xlsx,.xls"
        fileList={fileList}
        onChange={handleFileChange}
        beforeUpload={() => false}
        maxCount={1}
      >
        <Button icon={<UploadOutlined />}>
          选择Excel文件
        </Button>
      </Upload>

      {importData.length > 0 && (
        <>
          {importing && (
            <Progress
              percent={importProgress}
              status="active"
              style={{ marginTop: 16, marginBottom: 16 }}
            />
          )}
          {totalCount > 10 && (
            <Alert
              message={`共解析 ${totalCount} 条数据，以下仅显示前10条预览`}
              type="info"
              showIcon
              style={{ marginTop: 16, marginBottom: 16 }}
            />
          )}
          <Table
            columns={columns}
            dataSource={previewData}
            pagination={false}
            scroll={{ y: 300 }}
            style={{ marginTop: 16 }}
            size="small"
          />
        </>
      )}
    </Modal>
  );
};

export default CompatTestReportImport;
