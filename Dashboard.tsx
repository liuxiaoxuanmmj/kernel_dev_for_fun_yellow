import React from 'react'
import { Card, Row, Col, Statistic, Typography, Divider, Progress } from 'antd'
import { 
  UserOutlined, 
  ProjectOutlined, 
  BranchesOutlined, 
  FileTextOutlined, 
  CheckCircleOutlined, 
  BuildOutlined, 
  ExperimentOutlined,
  DashboardOutlined
} from '@ant-design/icons'
import { useState, useEffect } from 'react'

const { Title, Text, Paragraph } = Typography

function DashboardPage() {
  const [animate, setAnimate] = useState(false)

  useEffect(() => {
    // 触发动画
    setTimeout(() => setAnimate(true), 100)
  }, [])

  const statCards = [
    {
      title: '用户总数',
      value: 50,
      prefix: <UserOutlined />,
      color: '#1890ff',
      gradient: 'linear-gradient(135deg, #1890ff 0%, #096dd9 100%)'
    },
    {
      title: '项目总数',
      value: 20,
      prefix: <ProjectOutlined />,
      color: '#52c41a',
      gradient: 'linear-gradient(135deg, #52c41a 0%, #389e0d 100%)'
    },
    {
      title: '分支总数',
      value: 6,
      prefix: <BranchesOutlined />,
      color: '#fa541c',
      gradient: 'linear-gradient(135deg, #fa541c 0%, #d4380d 100%)'
    },
    {
      title: 'MR总数',
      value: 50,
      prefix: <FileTextOutlined />,
      color: '#faad14',
      gradient: 'linear-gradient(135deg, #faad14 0%, #d48806 100%)'
    },
    {
      title: '评审总数',
      value: 32,
      prefix: <CheckCircleOutlined />,
      color: '#722ed1',
      gradient: 'linear-gradient(135deg, #722ed1 0%, #531dab 100%)'
    },
    {
      title: '构建总数',
      value: 45,
      prefix: <BuildOutlined />,
      color: '#eb2f96',
      gradient: 'linear-gradient(135deg, #eb2f96 0%, #c41d7f 100%)'
    },
    {
      title: '测试总数',
      value: 67,
      prefix: <ExperimentOutlined />,
      color: '#fa8c16',
      gradient: 'linear-gradient(135deg, #fa8c16 0%, #d46b08 100%)'
    },
    {
      title: '审批总数',
      value: 28,
      prefix: <CheckCircleOutlined />,
      color: '#13c2c2',
      gradient: 'linear-gradient(135deg, #13c2c2 0%, #08979c 100%)'
    }
  ]

  const systemStatus = [
    { name: '后端服务', status: '正常', progress: 100, color: '#52c41a' },
    { name: '前端服务', status: '正常', progress: 100, color: '#1890ff' },
    { name: '数据库', status: '正常', progress: 100, color: '#722ed1' },
    { name: 'Redis', status: '正常', progress: 100, color: '#faad14' }
  ]

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '32px', gap: '12px' }}>
        <DashboardOutlined style={{ fontSize: '24px', color: '#1890ff' }} />
        <Title level={2} style={{ margin: 0, color: '#001529' }}>仪表盘</Title>
      </div>
      
      <Row gutter={[16, 16]}>
        {statCards.map((card, index) => (
          <Col xs={24} sm={12} md={8} lg={6} key={index}>
            <Card
              style={{
                borderRadius: '12px',
                border: 'none',
                boxShadow: '0 4px 16px rgba(0, 0, 0, 0.08)',
                transition: 'all 0.3s ease',
                transform: animate ? 'translateY(0)' : 'translateY(20px)',
                opacity: animate ? 1 : 0,
                animationDelay: `${index * 0.1}s`
              }}
              hoverable
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <Text style={{ fontSize: '14px', color: '#666', fontWeight: '500' }}>
                  {card.title}
                </Text>
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '12px',
                    background: card.gradient,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: `0 4px 12px rgba(${parseInt(card.color.slice(1, 3), 16)}, ${parseInt(card.color.slice(3, 5), 16)}, ${parseInt(card.color.slice(5, 7), 16)}, 0.3)`
                  }}
                >
                  {React.cloneElement(card.prefix, { style: { fontSize: '20px', color: '#fff' } })}
                </div>
              </div>
              <Statistic
                value={card.value}
                styles={{ content: { color: card.color, fontSize: '32px', fontWeight: 'bold' } }}
                formatter={(value) => <span>{value}</span>}
              />
            </Card>
          </Col>
        ))}
      </Row>

      <Divider style={{ margin: '32px 0' }} />

      <Card
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircleOutlined style={{ color: '#1890ff' }} />
            <Text style={{ fontSize: '18px', fontWeight: '600', color: '#001529' }}>系统状态</Text>
          </div>
        }
        style={{
          borderRadius: '12px',
          border: 'none',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.08)'
        }}
      >
        <Row gutter={[16, 16]}>
          {systemStatus.map((item, index) => (
            <Col xs={24} md={12} key={index}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <Text style={{ fontSize: '14px', color: '#666' }}>{item.name}</Text>
                <Text 
                  style={{ 
                    fontSize: '14px', 
                    color: item.color,
                    fontWeight: '500'
                  }}
                >
                  {item.status}
                </Text>
              </div>
              <Progress 
                percent={item.progress} 
                strokeColor={item.color}
                size={8}
                showInfo={false}
                style={{ marginBottom: '16px' }}
              />
            </Col>
          ))}
        </Row>
        
        <Divider style={{ margin: '24px 0' }} />
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <Paragraph style={{ margin: 0, fontSize: '14px', color: '#666' }}>
            <Text strong style={{ color: '#001529' }}>后端服务：</Text> http://localhost:3000
          </Paragraph>
          <Paragraph style={{ margin: 0, fontSize: '14px', color: '#666' }}>
            <Text strong style={{ color: '#001529' }}>前端服务：</Text> http://localhost:5173
          </Paragraph>
          <Paragraph style={{ margin: 0, fontSize: '14px', color: '#666' }}>
            <Text strong style={{ color: '#001529' }}>系统状态：</Text> 运行正常
          </Paragraph>
        </div>
      </Card>
    </div>
  )
}

export default DashboardPage
