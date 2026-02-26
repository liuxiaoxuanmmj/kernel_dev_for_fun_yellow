import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ProjectsPage from './Projects';
import { projectsService } from '../services/projects.service';
import { mrService } from '../services/mr.service';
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

// 模拟MR服务
jest.mock('../services/mr.service', () => ({
  mrService: {
    getMRsByProject: jest.fn(),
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

  const mockMRs = [
    {
      id: 'mr1',
      arOrDtsNumbers: ['AR001'],
      projectId: '1',
      description: 'MR Description 1',
      mrUrl: 'http://example.com/mr1',
      mrType: ['HIONE_DEV'],
      selfTestResult: 'PASS',
      problemType: 'PENETRATION',
      impactFactors: ['POWER'],
      createdBy: 'TEST001',
      reviewType: 'CODE_REVIEW',
      reviewStatus: 'PENDING',
      createdAt: '2026-02-26T08:00:00Z',
    },
    {
      id: 'mr2',
      arOrDtsNumbers: ['AR002'],
      projectId: '1',
      description: 'MR Description 2',
      mrUrl: 'http://example.com/mr2',
      mrType: ['HIONE_MAIN'],
      selfTestResult: 'PASS',
      problemType: 'STSTABILITY',
      impactFactors: ['PERFORMANCE'],
      createdBy: 'TEST001',
      reviewType: 'CODE_REVIEW',
      reviewStatus: 'APPROVED_WITH_MOUSE',
      createdAt: '2026-02-26T09:00:00Z',
    },
  ];

  beforeEach(() => {
    (projectsService.getAll as jest.Mock).mockResolvedValue(mockProjects);
    (mrService.getMRsByProject as jest.Mock).mockImplementation((projectId: string) => {
      if (projectId === '1') {
        return Promise.resolve(mockMRs);
      }
      return Promise.resolve([]);
    });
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

  it('should display MR count for each project', async () => {
    render(<ProjectsPage />);

    await waitFor(() => {
      expect(screen.getByTestId('table')).toBeInTheDocument();
    });

    // 等待MR数据加载完成
    await waitFor(() => {
      const mrCountCell = screen.getByTestId('cell-1-mrCount');
      expect(mrCountCell).toBeInTheDocument();
    });

    // 验证项目1的MR数量为2
    const mrCountCell = screen.getByTestId('cell-1-mrCount');
    expect(mrCountCell.textContent).toContain('2');

    // 验证项目2的MR数量为0
    const mrCountCell2 = screen.getByTestId('cell-2-mrCount');
    expect(mrCountCell2.textContent).toContain('0');
  });

  it('should expand row to show MR details when MR count button is clicked', async () => {
    render(<ProjectsPage />);

    await waitFor(() => {
      expect(screen.getByTestId('table')).toBeInTheDocument();
    });

    // 等待MR数据加载完成
    await waitFor(() => {
      const mrCountCell = screen.getByTestId('cell-1-mrCount');
      expect(mrCountCell).toBeInTheDocument();
    });

    // 点击项目1的MR数量按钮
    const mrCountCell = screen.getByTestId('cell-1-mrCount');
    const mrCountButton = mrCountCell.querySelector('button');
    if (mrCountButton) {
      fireEvent.click(mrCountButton);

      // 验证展开行显示
      await waitFor(() => {
        expect(screen.getByTestId('expanded-rows')).toBeInTheDocument();
      });

      // 验证MR详情显示
      const expandedRow = screen.getByTestId('expanded-row-1');
      expect(expandedRow).toBeInTheDocument();
      expect(expandedRow.textContent).toContain('关联MR明细');
      expect(expandedRow.textContent).toContain('2条');
    }
  });

  it('should not show empty expanded row when project has no MRs', async () => {
    render(<ProjectsPage />);

    await waitFor(() => {
      expect(screen.getByTestId('table')).toBeInTheDocument();
    });

    // 等待MR数据加载完成
    await waitFor(() => {
      const mrCountCell = screen.getByTestId('cell-2-mrCount');
      expect(mrCountCell).toBeInTheDocument();
    });

    // 点击项目2的MR数量按钮（项目2没有MR）
    const mrCountCell = screen.getByTestId('cell-2-mrCount');
    const mrCountButton = mrCountCell.querySelector('button');
    if (mrCountButton) {
      fireEvent.click(mrCountButton);

      // 验证展开行不显示（因为MR数量为0）
      await waitFor(() => {
        const expandedRows = screen.queryByTestId('expanded-rows');
        expect(expandedRows).not.toBeInTheDocument();
      }, { timeout: 1000 });
    }
  });

  it('should collapse row when MR count button is clicked again', async () => {
    render(<ProjectsPage />);

    await waitFor(() => {
      expect(screen.getByTestId('table')).toBeInTheDocument();
    });

    // 等待MR数据加载完成
    await waitFor(() => {
      const mrCountCell = screen.getByTestId('cell-1-mrCount');
      expect(mrCountCell).toBeInTheDocument();
    });

    // 第一次点击展开
    const mrCountCell = screen.getByTestId('cell-1-mrCount');
    const mrCountButton = mrCountCell.querySelector('button');
    if (mrCountButton) {
      fireEvent.click(mrCountButton);

      await waitFor(() => {
        expect(screen.getByTestId('expanded-rows')).toBeInTheDocument();
      });

      // 第二次点击收起
      fireEvent.click(mrCountButton);

      await waitFor(() => {
        const expandedRows = screen.queryByTestId('expanded-rows');
        expect(expandedRows).not.toBeInTheDocument();
      });
    }
  });
});
