import { test, expect } from '@playwright/test'

const API_BASE_URL = 'http://localhost:3000'
const FRONTEND_BASE_URL = 'http://localhost:3001'

test.describe('任务列表 - 设备SN号功能', () => {
  let testDeviceSn: string
  let testDeviceId: string
  let testTaskId: string
  let authToken: string

  test.beforeAll(async ({ request }) => {
    const loginResp = await request.post(`${API_BASE_URL}/api/auth/login`, {
      data: {
        email: 'testuser@example.com',
        password: 'test123456',
      },
    })
    const loginData = await loginResp.json()
    authToken = loginData.access_token || loginData.token || loginData.data?.access_token || ''

    const sn = `TEST_SN_${Date.now()}_${Math.random().toString(36).substring(2, 8).toUpperCase()}`
    const deviceResp = await request.post(`${API_BASE_URL}/api/devices`, {
      headers: { Authorization: `Bearer ${authToken}` },
      data: {
        sn,
        executor: 'testuser@example.com',
        assetCode: `ASSET_${Date.now()}`,
        deviceName: 'Test Device',
        deviceModel: 'TEST_MODEL',
        status: 'NORMAL',
        cpu: 'Test CPU',
        ram: '8GB',
        rom: '128GB',
        ohosVersion: '4.0.0.1',
      },
    })
    const deviceData = await deviceResp.json()
    testDeviceId = String(deviceData.id || deviceData.data?.id)
    testDeviceSn = sn

    const taskResp = await request.post(`${API_BASE_URL}/api/personal-tasks`, {
      headers: { Authorization: `Bearer ${authToken}` },
      data: {
        taskName: 'Test Task for Device SN',
        creatorId: 'testuser@example.com',
        creatorName: 'testuser',
        taskSource: 'PERSONAL',
        testServices: { STABILITY: { status: 'PENDING' } },
        deviceId: testDeviceId,
      },
    })
    const taskData = await taskResp.json()
    testTaskId = String(taskData.id || taskData.data?.id || taskData.taskId || '')
  })

  test.afterAll(async ({ request }) => {
    if (testTaskId && testTaskId !== 'undefined') {
      try {
        await request.delete(`${API_BASE_URL}/api/dispatcher/personal-tasks/${testTaskId}`, {
          headers: { Authorization: `Bearer ${authToken}` },
        })
      } catch (e) {
        console.log(`清理任务失败: ${e}`)
      }
    }
    if (testDeviceId) {
      try {
        await request.delete(`${API_BASE_URL}/api/devices/${testDeviceId}`, {
          headers: { Authorization: `Bearer ${authToken}` },
        })
      } catch (e) {
        console.log(`清建设备失败: ${e}`)
      }
    }
  })

  test('任务列表页面能正常访问', async ({ page }) => {
    await page.goto(`${FRONTEND_BASE_URL}/tasks`)
    await page.waitForLoadState('networkidle')

    const pageTitle = await page.title()
    expect(pageTitle).toBeTruthy()
  })

  test('设备管理页面能正常访问', async ({ page }) => {
    await page.goto(`${FRONTEND_BASE_URL}/devices`)
    await page.waitForLoadState('networkidle')

    const pageTitle = await page.title()
    expect(pageTitle).toBeTruthy()
  })

  test('设备SN号测试数据已创建', async ({ request }) => {
    const deviceResp = await request.get(`${API_BASE_URL}/api/devices/${testDeviceId}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    })
    expect(deviceResp.ok()).toBe(true)

    const deviceData = await deviceResp.json()
    expect(deviceData.sn).toBe(testDeviceSn)
  })
})
