'use client';

import { Dashboard } from '@/features/dashboard';
import { DashboardLayout } from '@/components/DashboardLayout';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { PERMISSIONS } from '@/server/types/auth.types';

export default function DashboardPage() {
  return (
    <ProtectedRoute requiredPermission={PERMISSIONS.VIEW_DASHBOARD}>
      <DashboardLayout>
        <Dashboard />
      </DashboardLayout>
    </ProtectedRoute>
  );
}
