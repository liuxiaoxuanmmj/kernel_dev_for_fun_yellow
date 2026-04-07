import React, { useState } from 'react';
import { Modal, Form, Input, Select, Button, message } from 'antd';
import { feedbackService, FeedbackPriority, FeedbackCategory, FeedbackModule } from '../../services/feedback.service';

const { TextArea } = Input;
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

  const moduleOptions = [
    { value: FeedbackModule.DASHBOARD, label: '仪表板' },
    { value: FeedbackModule.MR_MANAGEMENT, label: 'MR管理' },
    { value: FeedbackModule.REVIEW_MANAGEMENT, label: '评审管理' },
    { value: FeedbackModule.DEVICE_MANAGEMENT, label: '设备管理' },
    { value: FeedbackModule.TASK_MANAGEMENT, label: '任务管理' },
    { value: FeedbackModule.USER_MANAGEMENT, label: '用户管理' },
    { value: FeedbackModule.SYSTEM_SETTINGS, label: '系统设置' },
    { value: FeedbackModule.AI_TESTING, label: 'AI自主测试' },
    { value: FeedbackModule.COMPATIBILITY_TEST, label: '兼容性测试' },
    { value: FeedbackModule.OTHER, label: '其他' },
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
      width={600}
    >
      <Form form={form} layout="vertical">
        <Form.Item
          label="意见标题"
          name="title"
          rules={[{ required: true, message: '请输入意见标题' }]}
        >
          <Input placeholder="请简要描述你的意见" />
        </Form.Item>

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

        <Form.Item
          label="所属模块"
          name="module"
          rules={[{ required: true, message: '请选择所属模块' }]}
        >
          <Select placeholder="请选择所属模块">
            {moduleOptions.map(option => (
              <Option key={option.value} value={option.value}>
                {option.label}
              </Option>
            ))}
          </Select>
        </Form.Item>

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

        <Form.Item
          label="详细描述"
          name="content"
          rules={[{ required: true, message: '请输入详细描述' }]}
        >
          <TextArea
            rows={6}
            placeholder="请详细描述你的意见，支持简单的富文本格式"
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};
