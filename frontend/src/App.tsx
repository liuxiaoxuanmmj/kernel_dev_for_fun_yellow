import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ConfigProvider as AntConfigProvider, App as AntApp } from 'antd'
import { useEffect } from 'react'
import { ConfigProvider } from './contexts/ConfigContext'
import { AuthProvider } from './contexts/AuthContext'
import MainLayout from './components/Layout/MainLayout'
import LoginPage from './pages/Login'
import OAuthCallback from './pages/OAuthCallback'
import DashboardPage from './pages/Dashboard'
import UsersPage from './pages/Users'
import ProjectsPage from './pages/Projects'
import BranchesPage from './pages/Branches'
import MRPage from './pages/MR'
import MainBranchReviewsPage from './pages/MainBranchReviews'
import CommercialReviewsPage from './pages/CommercialReviews'
import PatchsetChecksPage from './pages/PatchsetChecks'
import ApprovalsPage from './pages/Approvals'
import BuildsPage from './pages/Builds'
import TestsPage from './pages/Tests'
import TaskDispatchPage from './pages/TaskDispatch'
import TaskDetailPage from './pages/TaskDetail'
import TaskListPage from './pages/TaskList'
import NodesPage from './pages/Nodes'
import PersonalTaskDetailPage from './pages/PersonalTaskDetail'
import VersionReleasePage from './pages/VersionRelease'
import IssueTrackerPage from './pages/IssueTracker'
import InnerIssuePage from './pages/InnerIssue'
import { CompatTestIssuePage } from './pages/CompatTest/CompatTestIssue'
import XMTeamPage from './pages/XMTeam'
import GroupPage from './pages/Group'
import ProblemTagsPage from './pages/ProblemTags'
import ReviewSchedulePage from './pages/ReviewSchedule'
import DevicesPage from './pages/Devices'
import { CompatTestOverviewPage } from './pages/CompatTest/CompatTestOverview'
import { SyscallDetailPage } from './pages/CompatTest/SyscallDetail'
import AITestPage from './pages/AITest/AITestPage'
import XFMEAPage from './pages/AITest/XFMEAPage'
import TestDetailPage from './pages/TestDetail'
import TestReportPage from './pages/TestReport'
import TestCasesPage from './pages/TestCases'
import { FeedbackModuleConfigPage } from './components/Feedback'
import { FileAnalysisPage } from './pages/FileAnalysis'
import VersionsPage from './pages/Versions'
import PaperManagementPage from './pages/PaperManagement'
import PermissionGuard from './components/PermissionGuard'

function App() {
  // 清理已移除的深色模式localStorage残留
  useEffect(() => {
    localStorage.removeItem('loginDarkMode')
  }, [])
  return (
    <AntConfigProvider
      getPopupContainer={() => document.body}
      theme={{
        // 全局配置 message 的最大堆叠顺序，确保在 Modal 之上显示
        components: {
          Message: {
            zIndexPopup: 9999,
          },
        },
      }}
    >
      <AntApp>
        <ConfigProvider>
          <AuthProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/auth/callback" element={<OAuthCallback />} />
                <Route path="/" element={<MainLayout />}>
                  <Route index element={<Navigate to="/dashboard" replace />} />
                  <Route path="dashboard" element={<PermissionGuard><DashboardPage /></PermissionGuard>} />
                  <Route path="users" element={<PermissionGuard><UsersPage /></PermissionGuard>} />
                  <Route path="projects" element={<PermissionGuard><ProjectsPage /></PermissionGuard>} />
                  <Route path="branches" element={<PermissionGuard><BranchesPage /></PermissionGuard>} />
                  <Route path="mr" element={<PermissionGuard><MRPage /></PermissionGuard>} />
                  <Route path="mainbranch-reviews" element={<PermissionGuard><MainBranchReviewsPage /></PermissionGuard>} />
                  <Route path="commercial-reviews" element={<PermissionGuard><CommercialReviewsPage /></PermissionGuard>} />
                  <Route path="patchset-checks" element={<PermissionGuard><PatchsetChecksPage /></PermissionGuard>} />
                  <Route path="approvals" element={<PermissionGuard><ApprovalsPage /></PermissionGuard>} />
                  <Route path="builds" element={<PermissionGuard><BuildsPage /></PermissionGuard>} />
                  <Route path="tests" element={<PermissionGuard><TestsPage /></PermissionGuard>} />
                  <Route path="test-cases" element={<PermissionGuard><TestCasesPage /></PermissionGuard>} />
                  <Route path="devices" element={<PermissionGuard><DevicesPage /></PermissionGuard>} />
                  <Route path="task-dispatch" element={<PermissionGuard><TaskDispatchPage /></PermissionGuard>} />
                  <Route path="tasks" element={<PermissionGuard><TaskListPage /></PermissionGuard>} />
                  <Route path="nodes" element={<PermissionGuard><NodesPage /></PermissionGuard>} />
                  <Route path="issues" element={<PermissionGuard><IssueTrackerPage /></PermissionGuard>} />
                  <Route path="inner-issue" element={<PermissionGuard><InnerIssuePage /></PermissionGuard>} />
                  <Route path="compat-issue" element={<PermissionGuard><CompatTestIssuePage /></PermissionGuard>} />
                  <Route path="task-detail/:taskId" element={<PermissionGuard><TaskDetailPage /></PermissionGuard>} />
                  <Route path="personal-task-detail/:taskId" element={<PermissionGuard><PersonalTaskDetailPage /></PermissionGuard>} />
                  <Route path="test-detail/:taskId/:testItem" element={<PermissionGuard><TestDetailPage /></PermissionGuard>} />
                  <Route path="test-report/:taskId" element={<PermissionGuard><TestReportPage /></PermissionGuard>} />
                  <Route path="version-release" element={<PermissionGuard><VersionReleasePage /></PermissionGuard>} />
                  <Route path="xmteam" element={<PermissionGuard><XMTeamPage /></PermissionGuard>} />
                  <Route path="group" element={<PermissionGuard><GroupPage /></PermissionGuard>} />
                  <Route path="problem-tags" element={<PermissionGuard><ProblemTagsPage /></PermissionGuard>} />
                  <Route path="review-schedule" element={<PermissionGuard><ReviewSchedulePage /></PermissionGuard>} />
                  <Route path="compat-overview" element={<PermissionGuard><CompatTestOverviewPage /></PermissionGuard>} />
                  <Route path="syscall-detail" element={<PermissionGuard><SyscallDetailPage /></PermissionGuard>} />
                  <Route path="ai-test" element={<PermissionGuard><AITestPage /></PermissionGuard>} />
                  <Route path="xfmea" element={<PermissionGuard><XFMEAPage /></PermissionGuard>} />
                  <Route path="feedback-module-config" element={<PermissionGuard><FeedbackModuleConfigPage /></PermissionGuard>} />
                  <Route path="file-analysis" element={<PermissionGuard><FileAnalysisPage /></PermissionGuard>} />
                  <Route path="versions" element={<PermissionGuard><VersionsPage /></PermissionGuard>} />
                  <Route path="paper-management" element={<PermissionGuard><PaperManagementPage /></PermissionGuard>} />
                </Route>
              </Routes>
            </BrowserRouter>
          </AuthProvider>
        </ConfigProvider>
      </AntApp>
    </AntConfigProvider>
  )
}

export default App
