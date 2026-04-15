import React, { useState, useRef } from 'react';
import { Upload, message } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import MDEditor from '@uiw/react-md-editor';
import * as commands from '@uiw/react-md-editor/commands';
import type { RefMDEditor } from '@uiw/react-md-editor';
import { uploadService } from '../../services/upload.service';

// Markdown 编辑器组件属性
export interface MarkdownEditorProps {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  height?: number;
}

// Markdown 渲染组件属性
export interface MarkdownPreviewProps {
  source?: string;
}

// Markdown 编辑器组件（支持文件上传）
export const MarkdownEditor: React.FC<MarkdownEditorProps> = ({ value = '', onChange, placeholder, height = 200 }) => {
  const editorRef = useRef<RefMDEditor>(null);
  const [uploading, setUploading] = useState(false);

  // 处理文件上传
  const handleFileUpload = async (file: File): Promise<boolean> => {
    try {
      setUploading(true);
      const result = await uploadService.uploadFile(file);
      
      // 判断是否为图片
      const isImage = uploadService.isImageByMimetype(result.mimetype);
      
      // 构建完整的文件 URL
      // 开发环境和生产环境都需要访问后端 3000 端口
      let fullUrl: string;
      if (result.url.startsWith('http')) {
        // 如果后端已经返回完整 URL，直接使用
        fullUrl = result.url;
      } else {
        // 根据当前访问地址动态确定后端地址
        const currentHost = window.location.hostname;
        const host = (currentHost === 'localhost' || currentHost === '127.0.0.1') 
          ? 'localhost' 
          : currentHost;
        // 使用当前页面的协议（http/https）
        const protocol = window.location.protocol;
        fullUrl = `${protocol}//${host}:3000${result.url}`;
      }
      
      // 对文件名进行转义，避免破坏 Markdown 语法
      const escapeMarkdown = (text: string): string => {
        return text
          .replace(/\[/g, '\\[')
          .replace(/\]/g, '\\]')
          .replace(/\(/g, '\\(')
          .replace(/\)/g, '\\)');
      };
      const safeFilename = escapeMarkdown(result.filename);
      
      // 构建 Markdown 插入内容
      const insertText = isImage 
        ? `![${safeFilename}](${fullUrl})`
        : `[${safeFilename}](${fullUrl})`;
      
      // 在当前光标位置插入内容
      const currentValue = value || '';
      const newValue = currentValue ? `${currentValue}\n${insertText}\n` : `${insertText}\n`;
      
      onChange?.(newValue);
      message.success(`文件 "${result.filename}" 上传成功`);
      return true;
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || '上传失败';
      message.error(`上传失败: ${errorMessage}`);
      return false;
    } finally {
      setUploading(false);
    }
  };

  // 自定义上传命令（中文）
  const uploadCommand: commands.ICommand = {
    name: 'upload',
    keyCommand: 'upload',
    buttonProps: { 'aria-label': '上传文件', title: '上传文件' },
    icon: (
      <Upload
        showUploadList={false}
        beforeUpload={handleFileUpload}
        accept="*/*"
        disabled={uploading}
      >
        <span style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <UploadOutlined style={{ fontSize: 14 }} />
        </span>
      </Upload>
    ),
  };

  // 创建带有中文标题的命令
  const createChineseCommand = (cmd: commands.ICommand, title: string): commands.ICommand => {
    const newCmd = { ...cmd };
    newCmd.buttonProps = { ...(cmd.buttonProps || {}), title };
    return newCmd;
  };

  // 自定义多级标题命令组
  const titleCommand = commands.group(
    [
      {
        name: 'title1',
        keyCommand: 'title1',
        buttonProps: { 'aria-label': '插入一级标题', title: '一级标题' },
        icon: <span style={{ fontSize: 12, fontWeight: 'bold' }}>H1</span>,
        execute: (state: any, api: any) => {
          const modifyText = `# ${state.selectedText || '标题'}\n`;
          api.replaceSelection(modifyText);
        },
      },
      {
        name: 'title2',
        keyCommand: 'title2',
        buttonProps: { 'aria-label': '插入二级标题', title: '二级标题' },
        icon: <span style={{ fontSize: 12, fontWeight: 'bold' }}>H2</span>,
        execute: (state: any, api: any) => {
          const modifyText = `## ${state.selectedText || '标题'}\n`;
          api.replaceSelection(modifyText);
        },
      },
      {
        name: 'title3',
        keyCommand: 'title3',
        buttonProps: { 'aria-label': '插入三级标题', title: '三级标题' },
        icon: <span style={{ fontSize: 12, fontWeight: 'bold' }}>H3</span>,
        execute: (state: any, api: any) => {
          const modifyText = `### ${state.selectedText || '标题'}\n`;
          api.replaceSelection(modifyText);
        },
      },
      {
        name: 'title4',
        keyCommand: 'title4',
        buttonProps: { 'aria-label': '插入四级标题', title: '四级标题' },
        icon: <span style={{ fontSize: 12, fontWeight: 'bold' }}>H4</span>,
        execute: (state: any, api: any) => {
          const modifyText = `#### ${state.selectedText || '标题'}\n`;
          api.replaceSelection(modifyText);
        },
      },
    ],
    {
      name: 'title',
      groupName: 'title',
      buttonProps: { 'aria-label': '插入标题', title: '插入标题' },
      icon: (
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
          <path d="M3 4h2v5h8V4h2v16h-2v-7H5v7H3V4zm14 0h2v16h-2V4z"/>
        </svg>
      ),
    }
  );

  // 中文工具栏命令配置
  const toolbarCommands = [
    createChineseCommand(commands.bold, '粗体 (Ctrl+B)'),
    createChineseCommand(commands.italic, '斜体 (Ctrl+I)'),
    createChineseCommand(commands.strikethrough, '删除线'),
    createChineseCommand(commands.hr, '分隔线'),
    titleCommand,
    commands.divider,
    createChineseCommand(commands.link, '链接'),
    createChineseCommand(commands.quote, '引用'),
    createChineseCommand(commands.code, '行内代码'),
    createChineseCommand(commands.codeBlock, '代码块'),
    createChineseCommand(commands.image, '图片'),
    commands.divider,
    createChineseCommand(commands.unorderedListCommand, '无序列表'),
    createChineseCommand(commands.orderedListCommand, '有序列表'),
    createChineseCommand(commands.checkedListCommand, '任务列表'),
    commands.divider,
    uploadCommand,
  ];

  // 预览模式切换
  const [previewMode, setPreviewMode] = useState<'edit' | 'preview' | 'live'>('edit');

  // 预览切换按钮
  const previewToggleCommand: commands.ICommand = {
    name: 'preview-toggle',
    keyCommand: 'preview-toggle',
    buttonProps: { 'aria-label': '切换预览模式', title: '切换预览模式' },
    icon: (
      <span style={{ fontSize: 12 }}>
        {previewMode === 'edit' ? '👁️ 预览' : previewMode === 'live' ? '✏️ 编辑' : '👁️ 实时'}
      </span>
    ),
    execute: () => {
      setPreviewMode(prev => prev === 'edit' ? 'live' : prev === 'live' ? 'preview' : 'edit');
    },
  };

  return (
    <div data-color-mode="light" className="markdown-editor-wrapper">
      <MDEditor
        ref={editorRef}
        value={value}
        onChange={(val) => onChange?.(val || '')}
        height={height}
        preview={previewMode}
        hideToolbar={false}
        textareaProps={{
          placeholder: placeholder || '请输入内容，支持 Markdown 格式，可拖拽或点击上传文件',
        }}
        commands={[...toolbarCommands, commands.divider, previewToggleCommand] as commands.ICommand[]}
        extraCommands={[]}
      />
      {uploading && (
        <div style={{ 
          position: 'absolute', 
          top: 40, 
          left: 0, 
          right: 0, 
          bottom: 0, 
          background: 'rgba(255,255,255,0.8)', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          zIndex: 10,
        }}>
          <span>上传中...</span>
        </div>
      )}
    </div>
  );
};

// Markdown 预览组件
export const MarkdownPreview: React.FC<MarkdownPreviewProps> = ({ source = '' }) => {
  if (!source) {
    return <span style={{ color: '#999' }}>-</span>;
  }
  
  // 处理图片 URL：将相对路径转换为完整 URL
  const urlTransform = (url: string, key: string, node: any): string => {
    if (!url) return url;
    
    // 处理图片 src 和链接 href
    if (key !== 'src' && key !== 'href') return url;
    
    // 如果已经是完整 URL，直接返回
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
      return url;
    }
    
    // 开发环境和生产环境都需要访问后端 3000 端口
    const currentHost = window.location.hostname;
    const host = (currentHost === 'localhost' || currentHost === '127.0.0.1') 
      ? 'localhost' 
      : currentHost;
    // 使用当前页面的协议（http/https）
    const protocol = window.location.protocol;
    return `${protocol}//${host}:3000${url.startsWith('/') ? url : '/' + url}`;
  };
  
  return (
    <div data-color-mode="light" className="markdown-preview-wrapper">
      <MDEditor.Markdown 
        source={source} 
        urlTransform={urlTransform as any}
      />
    </div>
  );
};
