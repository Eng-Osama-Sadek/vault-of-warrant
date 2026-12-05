import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuthStore } from './store/auth.store'
import { AppShell } from './components/AppShell'
import { LoginPage } from './features/auth/LoginPage'
import { DashboardPage } from './features/dashboard/DashboardPage'
import { CasesListPage } from './features/cases/CasesListPage'
import { CaseDetailsPage } from './features/cases/CaseDetailsPage'
import { AddCaseWizard } from './features/add-case/AddCaseWizard'
import { SearchPage } from './features/search/SearchPage'
import { BackupPage } from './features/backup/BackupPage'
import { AuditPage } from './features/audit/AuditPage'
import { SettingsPage } from './features/settings/SettingsPage'

export function AppRoutes() {
  const { token } = useAuthStore()

  if (!token) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/add" element={<AddCaseWizard />} />
        <Route path="/cases" element={<CasesListPage />} />
        <Route path="/cases/:id" element={<CaseDetailsPage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/backup" element={<BackupPage />} />
        <Route path="/audit" element={<AuditPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  )
}