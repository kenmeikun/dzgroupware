import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider, Result, Button } from 'antd';
import koKR from 'antd/locale/ko_KR';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import OrganizationPage from './pages/OrganizationPage';
import UsersPage from './pages/UsersPage';
import ApprovalFormSelectPage from './pages/ApprovalFormSelectPage';
import ApprovalCreatePage from './pages/ApprovalCreatePage';
import ApprovalPendingPage from './pages/ApprovalPendingPage';
import ApprovalMyDraftsPage from './pages/ApprovalMyDraftsPage';
import ApprovalDetailPage from './pages/ApprovalDetailPage';
import ApprovalManagementPage from './pages/ApprovalManagementPage';
import EquipmentStockPage from './pages/EquipmentStockPage';
import EquipmentIssuedPage from './pages/EquipmentIssuedPage';
import EquipmentDisposedPage from './pages/EquipmentDisposedPage';
import EquipmentHistoryPage from './pages/EquipmentHistoryPage';
import Layout from './components/Layout';
import { useAuthStore } from './store/authStore';
import { useNavigate } from 'react-router-dom';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore();
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated } = useAuthStore();
  const navigate = useNavigate();

  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  if (user?.role !== 'ADMIN') {
    return (
      <Result
        status="403"
        title="접근 권한 없음"
        subTitle="이 페이지는 관리자만 접근할 수 있습니다."
        extra={
          <Button type="primary" onClick={() => navigate('/')}>
            대시보드로 이동
          </Button>
        }
      />
    );
  }

  return <>{children}</>;
}

function App() {
  return (
    <ConfigProvider locale={koKR}>
      <BrowserRouter
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true,
        }}
      >
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="organization" element={<OrganizationPage />} />
            <Route path="users" element={
              <AdminRoute>
                <UsersPage />
              </AdminRoute>
            } />
            <Route path="approvals/new" element={<ApprovalFormSelectPage />} />
            <Route path="approvals/new/expense-report" element={<ApprovalCreatePage />} />
            <Route path="approvals/pending" element={<ApprovalPendingPage />} />
            <Route path="approvals/my-drafts" element={<ApprovalMyDraftsPage />} />
            <Route path="approvals/:id" element={<ApprovalDetailPage />} />
            <Route path="approvals/management" element={
              <AdminRoute>
                <ApprovalManagementPage />
              </AdminRoute>
            } />
            <Route path="equipments/stock" element={<EquipmentStockPage />} />
            <Route path="equipments/issued" element={<EquipmentIssuedPage />} />
            <Route path="equipments/disposed" element={<EquipmentDisposedPage />} />
            <Route path="equipments/history" element={<EquipmentHistoryPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ConfigProvider>
  );
}

export default App;
