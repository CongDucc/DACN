'use client';

import { ProductsPage } from '@/features/products';
import { DashboardLayout } from '@/components/DashboardLayout';
import { ProtectedRoute } from '@/components/ProtectedRoute';

export default function ProductsRoute() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <ProductsPage />
      </DashboardLayout>
    </ProtectedRoute>
  );
}
