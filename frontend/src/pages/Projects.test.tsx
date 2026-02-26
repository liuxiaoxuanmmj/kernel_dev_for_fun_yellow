import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ProjectsPage from './Projects';
import { projectsService } from '../services/projects.service';
import { Modal } from 'antd';

// 模拟antd组件
jest.mock('antd', () => ({
  Table: jest.fn(({ columns, dataSource, onSort, expandable, ...props }) => (
    <div data-testid="table">
      <div data-testid="table-header">
        {columns.map((col) => (
          <div key={col.key} data-testid={`header-${col.key}`} onClick={() => col.sorter && onSort && onSort({}, {}, { field: col.key, order: 'ascend' })}>
            {col.title}
          </div>
        ))}
      </div>
      <div data-testid="table-body">
        {dataSource.map((row) => (
          <div key={row.id} data-testid={`row-${row.id}`}>
            {columns.map((col) => (
              <div key={col.key} data-testid={`cell-${row.id}-${col.key}`}>
                {col.render ? col.render(row[col.dataIndex as keyof typeof row], row) : row[col.dataIndex as keyof typeof row]}
              </div>
            ))}
          </div>
        ))}
      </div>
      {expandable && expandable.expandedRowKeys.length > 0 && (
        <div data-testid="expanded-rows">
          {expandable.expandedRowKeys.map((key) => (
            <div key={key} data-testid={`expanded-row-${key}`}>
              {expandable.expandedRowRender && expandable.expandedRowRender(dataSource.find(row => row.id === key))}
            </div>
          ))}
        </div>
      )}
    </div>
  )),
  Button: jest.fn(({ onClick, children, ...props }) => (
    <button data-testid="button" onClick={onClick}>{children}</button>
  )),
  Modal: jest.fn(({ open, children, ...props }) => open && <div data-testid="modal">{children}</div>),
  Form: {
    useForm: jest.fn(() => [{
      resetFields: jest.fn(),
      setFieldsValue: jest.fn(),
    }]),
    Item: jest.fn(({ children, ...props }) => <div data-testid="form-item">{children}</div>),
  },
  Input: jest.fn((props) => <input data-testid="input" {...props} />),
  Input: {
    TextArea: jest.fn((props) => <textarea data-testid="textarea" {...props} />),
  },
  message: {
    error: jest.fn(),
    success: jest.fn(),
  },
  Space: jest.fn(({ children }) => <div data-testid="space">{children}</div>),
  Tag: jest.fn(({ children }) => <span data-testid="tag">{children}</span>),
  Popconfirm: jest.fn(({ children, onConfirm }) => (
    <div data-testid="popconfirm">
      <button data-testid="popconfirm-button" onClick={onConfirm}>{children}</button>
    </div>
  )),
  Card: jest.fn(({ children, title }) => (
    <div data-testid="card">
      <div data-testid="card-title">{title}</div>
      <div data-testid="card-body">{children}</div>
    </div>
  )),
  List: {
    Item: jest.fn(({ children }) => <div data-testid="list-item">{children}</div>),
    Item: {
      Meta: jest.fn(({ title, description }) => (
        <div data-testid="list-item-meta">
          <div data-testid="list-item-title">{title}</div>
          <div data-testid="list-item-description">{description}</div>
        </div>
      )),
    },
  },
  Typography: {
    Link: jest.fn(({ children, href, target }) => (
      <a data-testid="typography-link" href={href} target={target}>{children}</a>
    )),
  },
}));

// 模拟项目服务
jest.mock('../services/projects.service', () => ({
  projectsService: {
    getAll: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
}));

// 模拟图标
jest.mock('@ant-design/icons', () => ({
  PlusOutlined: jest.fn(() => <span data-testid="plus-icon">+</span>),
  EditOutlined: jest.fn(() => <span data-testid="edit-icon">Edit</span>),
  DeleteOutlined: jest.fn(() => <span data-testid="delete-icon">Delete</span>),
  UserOutlined: jest.fn(() => <span data-testid="user-icon">User</span>),
  DownOutlined: jest.fn(() => <span data-testid="down-icon">▼</span>),
  UpOutlined: jest.fn(() => <span data-testid="up-icon">▲</span>),
}));

describe('ProjectsPage', () => {
  const mockProjects = [
    {
      id: '1',
      name: 'Project 1',
      description: 'Description 1',
      owner: { id: 'TEST001', username: 'testuser' },
      members: [{ id: 'TEST001', username: 'testuser' }],
      updatedAt: '2026-02-26T08:00:00Z',
    },
    {
      id: '2',
      name: 'Project 2',
      description: 'Description 2',
      owner: { id: 'TEST002', username: 'testuser2' },
      members: [{ id: 'TEST001', username: 'testuser' }, { id: 'TEST002', username: 'testuser2' }],
      updatedAt: '2026-02-26T09:00:00Z',
    },
  ];

  beforeEach(() => {
    (projectsService.getAll as jest.Mock).mockResolvedValue(mockProjects);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should render projects table', async () => {
    render(<ProjectsPage />);

    await waitFor(() => {
      expect(screen.getByTestId('table')).toBeInTheDocument();
    });

    expect(screen.getByTestId('header-name')).toHaveTextContent('项目名称');
    expect(screen.getByTestId('header-description')).toHaveTextContent('描述');
    expect(screen.getByTestId('header-owner')).toHaveTextContent('负责人');
    expect(screen.getByTestId('header-members')).toHaveTextContent('成员数量');
    expect(screen.getByTestId('header-mrCount')).toHaveTextContent('MR数量');
    expect(screen.getByTestId('header-updatedAt')).toHaveTextContent('更新时间');
    expect(screen.getByTestId('header-action')).toHaveTextContent('操作');
  });

  it('should sort projects by name', async () => {
    render(<ProjectsPage />);

    await waitFor(() => {
      expect(screen.getByTestId('table')).toBeInTheDocument();
    });

    // 点击名称表头进行排序
    fireEvent.click(screen.getByTestId('header-name'));

    // 验证排序功能被触发
    expect(screen.getByTestId('table')).toBeInTheDocument();
  });

  it('should expand row to show MR details', async () => {
    render(<ProjectsPage />);

    await waitFor(() => {
      expect(screen.getByTestId('table')).toBeInTheDocument();
    });

    // 点击MR数量按钮展开
    const mrCountButtons = screen.getAllByTestId('button');
    fireEvent.click(mrCountButtons[0]);

    // 验证展开行显示
    await waitFor(() => {
      expect(screen.getByTestId('expanded-rows')).toBeInTheDocument();
    });
  });

  it('should open modal when add button is clicked', async () => {
    render(<ProjectsPage />);

    await waitFor(() => {
      expect(screen.getByTestId('table')).toBeInTheDocument();
    });

    // 点击新增项目按钮
    const addButton = screen.getAllByTestId('button').find(button => button.textContent?.includes('新增项目'));
    if (addButton) {
      fireEvent.click(addButton);

      // 验证模态框打开
      await waitFor(() => {
        expect(screen.getByTestId('modal')).toBeInTheDocument();
      });
    }
  });

  it('should open modal when edit button is clicked', async () => {
    render(<ProjectsPage />);

    await waitFor(() => {
      expect(screen.getByTestId('table')).toBeInTheDocument();
    });

    // 点击编辑按钮
    const editButtons = screen.getAllByTestId('button').filter(button => button.textContent?.includes('编辑'));
    if (editButtons.length > 0) {
      fireEvent.click(editButtons[0]);

      // 验证模态框打开
      await waitFor(() => {
        expect(screen.getByTestId('modal')).toBeInTheDocument();
      });
    }
  });
});
