'use client';

import { SuppliersPage } from '@/features/suppliers';
import { DashboardLayout } from '@/components/DashboardLayout';
import { ProtectedRoute } from '@/components/ProtectedRoute';

export default function Page() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <SuppliersPage />
      </DashboardLayout>
    </ProtectedRoute>
  );
}
