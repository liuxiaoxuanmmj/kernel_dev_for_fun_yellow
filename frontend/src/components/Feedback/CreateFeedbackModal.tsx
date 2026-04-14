import React, { useState, useEffect } from 'react';
import { Modal, Form, Select, Button, message, Row, Col } from 'antd';
import { feedbackService, FeedbackPriority, FeedbackCategory } from '../../services/feedback.service';
import { triggerFeedbackChanged } from '../../utils/feedbackEvents';
import { MarkdownEditor } from '../MarkdownEditor';
import '../MarkdownEditor/MarkdownEditor.css';

const { Option } = Select;

interface CreateFeedbackModalProps {
  visible: boolean;
  onCancel: () => void;
  onSuccess: () => void;
}

export const CreateFeedbackModal: React.FC<CreateFeedbackModalProps> = ({
  visible,
  onCancel,
  onSuccess,
}) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [moduleOptions, setModuleOptions] = useState<{ value: string; label: string }[]>([]);
  const [modulesLoading, setModulesLoading] = useState(false);

  // 获取模块配置列表
  useEffect(() => {
    if (visible) {
      fetchModuleConfigs();
    }
  }, [visible]);

  const fetchModuleConfigs = async () => {
    try {
      setModulesLoading(true);
      const configs = await feedbackService.getModuleConfigs();
      // 只显示启用的模块,并按排序字段排序
      const options = configs
        .filter((config: any) => config.isEnabled)
        .sort((a: any, b: any) => a.sortOrder - b.sortOrder)
        .map((config: any) => ({
          value: config.name,
          label: config.name,
        }));
      setModuleOptions(options);
    } catch (error: any) {
      console.error('获取模块配置失败:', error);
      // 如果获取失败,使用默认的枚举值
      setModuleOptions([
        { value: '仪表板', label: '仪表板' },
        { value: 'MR管理', label: 'MR管理' },
        { value: '评审管理', label: '评审管理' },
        { value: '设备管理', label: '设备管理' },
        { value: '任务管理', label: '任务管理' },
        { value: '用户管理', label: '用户管理' },
        { value: '系统设置', label: '系统设置' },
        { value: 'AI自主测试', label: 'AI自主测试' },
        { value: '兼容性测试', label: '兼容性测试' },
        { value: '其他', label: '其他' },
      ]);
    } finally {
      setModulesLoading(false);
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);

      await feedbackService.createFeedback({
        ...values,
        attachments: [],
      });

      message.success('意见提交成功');
      form.resetFields();
      
      // 触发意见变更事件,通知模块配置页面更新意见数量
      triggerFeedbackChanged();
      
      onSuccess();
      onCancel();
    } catch (error: any) {
      console.error('提交意见失败:', error);
      message.error(error.message || '提交意见失败');
    } finally {
      setLoading(false);
    }
  };

  const priorityOptions = [
    { value: FeedbackPriority.LOW, label: '低' },
    { value: FeedbackPriority.MEDIUM, label: '中' },
    { value: FeedbackPriority.HIGH, label: '高' },
    { value: FeedbackPriority.URGENT, label: '紧急' },
  ];

  const categoryOptions = [
    { value: FeedbackCategory.BUG_REPORT, label: 'Bug报告' },
    { value: FeedbackCategory.FEATURE_REQUEST, label: '功能需求' },
    { value: FeedbackCategory.IMPROVEMENT, label: '改进建议' },
    { value: FeedbackCategory.UI_UX, label: '界面体验' },
    { value: FeedbackCategory.PERFORMANCE, label: '性能问题' },
    { value: FeedbackCategory.DOCUMENTATION, label: '文档问题' },
    { value: FeedbackCategory.OTHER, label: '其他' },
  ];

  return (
    <Modal
      title="新增意见"
      open={visible}
      onCancel={onCancel}
      footer={[
        <Button key="cancel" onClick={onCancel}>
          取消
        </Button>,
        <Button key="submit" type="primary" loading={loading} onClick={handleSubmit}>
          提交
        </Button>,
      ]}
      width={700}
    >
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={8}>
            <Form.Item
              label="意见分类"
              name="category"
              rules={[{ required: true, message: '请选择意见分类' }]}
            >
              <Select placeholder="请选择意见分类">
                {categoryOptions.map(option => (
                  <Option key={option.value} value={option.value}>
                    {option.label}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              label="所属模块"
              name="module"
              rules={[{ required: true, message: '请选择所属模块' }]}
            >
              <Select placeholder="请选择所属模块" loading={modulesLoading}>
                {moduleOptions.map(option => (
                  <Option key={option.value} value={option.value}>
                    {option.label}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              label="优先级"
              name="priority"
              initialValue={FeedbackPriority.MEDIUM}
              rules={[{ required: true, message: '请选择优先级' }]}
            >
              <Select placeholder="请选择优先级">
                {priorityOptions.map(option => (
                  <Option key={option.value} value={option.value}>
                    {option.label}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
        </Row>

        <Form.Item
          label="意见内容"
          name="content"
          rules={[{ required: true, message: '请输入意见内容' }]}
        >
          <MarkdownEditor
            height={200}
            placeholder="请详细描述你的意见，支持 Markdown 格式，可上传图片"
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};
