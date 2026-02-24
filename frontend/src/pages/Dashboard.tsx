import { Card, Row, Col, Statistic } from 'antd'
import { UserOutlined, ProjectOutlined, BranchSwitchOutlined, FileTextOutlined } from '@ant-design/icons'

function DashboardPage() {
  return (
    <div>
      <h1 style={{ marginBottom: 24 }}>仪表盘</h1>
      <Row gutter={16}>
        <Col span={6}>
          <Card>
            <Statistic
              title="用户总数"
              value={50}
              prefix={<UserOutlined />}
              valueStyle={{ color: '#3f860' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="项目总数"
              value={20}
              prefix={<ProjectOutlined />}
              valueStyle={{ color: '#cf1322' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="分支总数"
              value={6}
              prefix={<BranchSwitchOutlined />}
              valueStyle={{ color: '#fa541c' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="MR总数"
              value={50}
              prefix={<FileTextOutlined />}
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
      </Row>
      <Card title="系统状态" style={{ marginTop: 24 }}>
        <p>系统运行正常</p>
        <p>后端服务：http://localhost:3000</p>
        <p>前端服务：http://localhost:3000</p>
      </Card>
    </div>
  )
}

export default DashboardPage
