import React, { useState, useRef, useCallback } from 'react';
import { Upload, message } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import MDEditor from '@uiw/react-md-editor';
import * as commands from '@uiw/react-md-editor/commands';
import type { RefMDEditor } from '@uiw/react-md-editor';
import { uploadService } from '../../services/upload.service';
import './MarkdownEditor.css';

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

/**
 * Markdown 编辑器组件
 * 支持三种文件上传方式：
 * 1. 工具栏点击上传（图片/文件均可）
 * 2. 粘贴图片（仅支持图片，混合粘贴时文字正常保留）
 * 3. 拖拽文件（图片/文件均可）
 * 所有上传内容均在光标位置插入 Markdown 语法
 */
export const MarkdownEditor: React.FC<MarkdownEditorProps> = ({
  value = '',
  onChange,
  placeholder,
  height = 200,
}) => {
  const editorRef = useRef<RefMDEditor>(null);
  const [uploading, setUploading] = useState(false);
  // 拖拽悬停状态，用于控制视觉反馈高亮
  const [isDragOver, setIsDragOver] = useState(false);

  /**
   * 在光标位置插入文本
   * 通过底层 textarea 的 selectionStart/selectionEnd 精确定位插入点，
   * 直接读取 DOM 的 textarea.value 以避免 React 受控渲染的竞态条件
   */
  const insertTextAtCursor = useCallback(
    (insertText: string) => {
      const textarea = editorRef.current?.textarea;
      if (!textarea) return;

      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      // 直接读取 DOM 当前值，确保不因 React 异步更新而覆盖用户在此期间的其他输入
      const currentValue = textarea.value;

      const newValue =
        currentValue.substring(0, start) +
        insertText +
        currentValue.substring(end);

      onChange?.(newValue);

      // 在下一个事件循环中恢复光标位置到插入文本之后，
      // 确保 React 已完成重新渲染
      setTimeout(() => {
        const newCursorPos = start + insertText.length;
        textarea.selectionStart = newCursorPos;
        textarea.selectionEnd = newCursorPos;
        textarea.focus();
      }, 0);
    },
    [onChange],
  );

  /**
   * 上传文件并在光标位置插入 Markdown 链接/图片
   * 三种调用场景共用此逻辑：工具栏上传、粘贴图片、拖拽文件
   */
  const uploadAndInsert = useCallback(
    async (file: File) => {
      try {
        setUploading(true);
        const result = await uploadService.uploadFile(file);

        // 判断上传文件是否为图片类型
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
          const host =
            currentHost === 'localhost' || currentHost === '127.0.0.1'
              ? 'localhost'
              : currentHost;
          // 使用当前页面的协议（http/https）
          const protocol = window.location.protocol;
          fullUrl = `${protocol}//${host}:3000${result.url}`;
        }

        // 对文件名进行转义，避免方括号/圆括号破坏 Markdown 语法
        const escapeMarkdown = (text: string): string => {
          return text
            .replace(/\[/g, '\\[')
            .replace(/\]/g, '\\]')
            .replace(/\(/g, '\\(')
            .replace(/\)/g, '\\)');
        };
        const safeFilename = escapeMarkdown(result.filename);

        // 根据文件类型构建 Markdown 插入内容
        const insertText = isImage
          ? `![${safeFilename}](${fullUrl})`
          : `[${safeFilename}](${fullUrl})`;

        // 在光标位置插入，尾部追加换行符方便用户继续输入
        insertTextAtCursor(insertText + '\n');

        message.success(`文件 "${result.filename}" 上传成功`);
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || '上传失败';
        message.error(`上传失败: ${errorMessage}`);
      } finally {
        setUploading(false);
      }
    },
    [insertTextAtCursor],
  );

  /**
   * 处理粘贴事件
   * 仅处理剪贴板中的图片文件上传；若同时包含文字（混合粘贴），文字正常保留并插入
   */
  const handlePaste = useCallback(
    (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
      const clipboardData = event.clipboardData;
      let imageFile: File | null = null;

      // 优先从 clipboardData.files 中查找图片文件（标准浏览器行为）
      for (let i = 0; i < clipboardData.files.length; i++) {
        if (clipboardData.files[i].type.startsWith('image/')) {
          imageFile = clipboardData.files[i];
          break;
        }
      }

      // 某些浏览器或截图工具可能只在 items 中暴露文件，需二次查找
      if (!imageFile) {
        for (let i = 0; i < clipboardData.items.length; i++) {
          const item = clipboardData.items[i];
          if (item.kind === 'file' && item.type.startsWith('image/')) {
            const file = item.getAsFile();
            if (file) {
              imageFile = file;
              break;
            }
          }
        }
      }

      if (imageFile) {
        // 提前保存纯文本内容，用于混合粘贴场景（文字 + 图片）
        const plainText = clipboardData.getData('text/plain');

        // 阻止浏览器默认粘贴行为，防止直接粘贴出图片路径或 base64
        event.preventDefault();

        // 若剪贴板中同时存在文字，先将其正常插入到光标位置
        if (plainText) {
          insertTextAtCursor(plainText);
        }

        // 异步上传图片，完成后在光标位置插入 Markdown 图片语法
        uploadAndInsert(imageFile);
      }
    },
    [insertTextAtCursor, uploadAndInsert],
  );

  /**
   * 处理工具栏上传按钮的文件选择
   * 返回 false 阻止 Ant Design Upload 组件的默认上传行为，由我们手动接管
   */
  const handleToolbarUpload = useCallback(
    (file: File) => {
      uploadAndInsert(file);
      return false;
    },
    [uploadAndInsert],
  );

  /**
   * 拖拽事件：dragover
   * 必须阻止默认行为，否则浏览器不会触发后续的 drop 事件
   */
  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  }, []);

  /**
   * 拖拽事件：dragenter
   * 拖拽进入编辑器区域时激活高亮视觉反馈
   */
  const handleDragEnter = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragOver(true);
  }, []);

  /**
   * 拖拽事件：dragleave
   * 拖拽离开编辑器区域时取消高亮
   */
  const handleDragLeave = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragOver(false);
  }, []);

  /**
   * 拖拽事件：drop
   * 释放文件时触发上传，一次只处理拖入文件列表中的第一个文件
   */
  const handleDrop = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      setIsDragOver(false);

      const files = event.dataTransfer.files;
      if (files.length > 0) {
        uploadAndInsert(files[0]);
      }
    },
    [uploadAndInsert],
  );

  // 自定义上传命令（中文工具栏按钮）
  const uploadCommand: commands.ICommand = {
    name: 'upload',
    keyCommand: 'upload',
    buttonProps: { 'aria-label': '上传文件', title: '上传文件' },
    icon: (
      <Upload
        showUploadList={false}
        beforeUpload={handleToolbarUpload}
        accept="*/*"
        disabled={uploading}
      >
        <span
          style={{
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <UploadOutlined style={{ fontSize: 14 }} />
        </span>
      </Upload>
    ),
  };

  // 创建带有中文标题的命令
  const createChineseCommand = (
    cmd: commands.ICommand,
    title: string,
  ): commands.ICommand => {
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
        icon: (
          <span style={{ fontSize: 12, fontWeight: 'bold' }}>H1</span>
        ),
        execute: (state: any, api: any) => {
          const modifyText = `# ${state.selectedText || '标题'}\n`;
          api.replaceSelection(modifyText);
        },
      },
      {
        name: 'title2',
        keyCommand: 'title2',
        buttonProps: { 'aria-label': '插入二级标题', title: '二级标题' },
        icon: (
          <span style={{ fontSize: 12, fontWeight: 'bold' }}>H2</span>
        ),
        execute: (state: any, api: any) => {
          const modifyText = `## ${state.selectedText || '标题'}\n`;
          api.replaceSelection(modifyText);
        },
      },
      {
        name: 'title3',
        keyCommand: 'title3',
        buttonProps: { 'aria-label': '插入三级标题', title: '三级标题' },
        icon: (
          <span style={{ fontSize: 12, fontWeight: 'bold' }}>H3</span>
        ),
        execute: (state: any, api: any) => {
          const modifyText = `### ${state.selectedText || '标题'}\n`;
          api.replaceSelection(modifyText);
        },
      },
      {
        name: 'title4',
        keyCommand: 'title4',
        buttonProps: { 'aria-label': '插入四级标题', title: '四级标题' },
        icon: (
          <span style={{ fontSize: 12, fontWeight: 'bold' }}>H4</span>
        ),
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
          <path d="M3 4h2v5h8V4h2v16h-2v-7H5v7H3V4zm14 0h2v16h-2V4z" />
        </svg>
      ),
    },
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
        {previewMode === 'edit'
          ? '👁️ 预览'
          : previewMode === 'live'
            ? '✏️ 编辑'
            : '👁️ 实时'}
      </span>
    ),
    execute: () => {
      setPreviewMode((prev) =>
        prev === 'edit' ? 'live' : prev === 'live' ? 'preview' : 'edit',
      );
    },
  };

  return (
    <div
      data-color-mode="light"
      className={`markdown-editor-wrapper${isDragOver ? ' drag-over' : ''}`}
      onDragOver={handleDragOver}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <MDEditor
        ref={editorRef}
        value={value}
        onChange={(val) => onChange?.(val || '')}
        height={height}
        preview={previewMode}
        hideToolbar={false}
        textareaProps={{
          placeholder:
            placeholder || '请输入内容，支持 Markdown 格式，可拖拽或点击上传文件',
          // 绑定粘贴事件，支持截图/图片直接粘贴上传
          onPaste: handlePaste,
        }}
        commands={[
          ...toolbarCommands,
          commands.divider,
          previewToggleCommand,
        ] as commands.ICommand[]}
        extraCommands={[]}
      />
      {uploading && (
        <div
          style={{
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
          }}
        >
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
    if (
      url.startsWith('http://') ||
      url.startsWith('https://') ||
      url.startsWith('data:')
    ) {
      return url;
    }

    // 开发环境和生产环境都需要访问后端 3000 端口
    const currentHost = window.location.hostname;
    const host =
      currentHost === 'localhost' || currentHost === '127.0.0.1'
        ? 'localhost'
        : currentHost;
    // 使用当前页面的协议（http/https）
    const protocol = window.location.protocol;
    return `${protocol}//${host}:3000${url.startsWith('/') ? url : '/' + url}`;
  };

  return (
    <div data-color-mode="light" className="markdown-preview-wrapper">
      <MDEditor.Markdown source={source} urlTransform={urlTransform as any} />
    </div>
  );
};
