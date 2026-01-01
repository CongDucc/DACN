import { PurchaseOrdersPage } from '@/features/purchase-orders/pages/PurchaseOrdersPage';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/DashboardLayout';
import { PERMISSIONS } from '@/server/types/auth.types';

export default function PurchaseOrdersRoute() {
  return (
    <ProtectedRoute requiredPermission={PERMISSIONS.VIEW_PURCHASE_ORDERS}>
      <DashboardLayout>
        <PurchaseOrdersPage />
      </DashboardLayout>
    </ProtectedRoute>
  );
}
