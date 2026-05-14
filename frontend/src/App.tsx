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
import PersonalTaskDetailPage from './pages/PersonalTaskDetail'
import VersionReleasePage from './pages/VersionRelease'
import IssueTrackerPage from './pages/IssueTracker'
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
                  <Route path="dashboard" element={<DashboardPage />} />
                  <Route path="users" element={<UsersPage />} />
                  <Route path="projects" element={<ProjectsPage />} />
                  <Route path="branches" element={<BranchesPage />} />
                  <Route path="mr" element={<MRPage />} />
                  <Route path="mainbranch-reviews" element={<MainBranchReviewsPage />} />
                  <Route path="commercial-reviews" element={<CommercialReviewsPage />} />
                  <Route path="patchset-checks" element={<PatchsetChecksPage />} />
                  <Route path="approvals" element={<ApprovalsPage />} />
                  <Route path="builds" element={<BuildsPage />} />
                  <Route path="tests" element={<TestsPage />} />
                  <Route path="test-cases" element={<TestCasesPage />} />
                  <Route path="devices" element={<DevicesPage />} />
                  <Route path="task-dispatch" element={<TaskDispatchPage />} />
                  <Route path="tasks" element={<TaskListPage />} />
                  <Route path="issues" element={<IssueTrackerPage />} />
                  <Route path="task-detail/:taskId" element={<TaskDetailPage />} />
                  <Route path="personal-task-detail/:taskId" element={<PersonalTaskDetailPage />} />
                  <Route path="test-detail/:taskId/:testItem" element={<TestDetailPage />} />
                  <Route path="test-report/:taskId" element={<TestReportPage />} />
                  <Route path="version-release" element={<VersionReleasePage />} />
                  <Route path="xmteam" element={<XMTeamPage />} />
                  <Route path="group" element={<GroupPage />} />
                  <Route path="problem-tags" element={<ProblemTagsPage />} />
                  <Route path="review-schedule" element={<ReviewSchedulePage />} />
                  <Route path="compat-overview" element={<CompatTestOverviewPage />} />
                  <Route path="syscall-detail" element={<SyscallDetailPage />} />
                  <Route path="ai-test" element={<AITestPage />} />
                  <Route path="xfmea" element={<XFMEAPage />} />
                  <Route path="feedback-module-config" element={<FeedbackModuleConfigPage />} />
                  <Route path="file-analysis" element={<FileAnalysisPage />} />
                  <Route path="versions" element={<VersionsPage />} />
                  <Route path="paper-management" element={<PaperManagementPage />} />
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
