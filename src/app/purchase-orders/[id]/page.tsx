import { PurchaseOrderDetailPage } from '@/features/purchase-orders/pages/PurchaseOrderDetailPage';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/DashboardLayout';
import { PERMISSIONS } from '@/server/types/auth.types';

interface Params {
  id: string;
}

interface Props {
  params: Promise<Params>;
}

export default async function PurchaseOrderDetailRoute({ params }: Props) {
  const { id } = await params;
  const orderId = parseInt(id, 10);
  return (
    <ProtectedRoute requiredPermission={PERMISSIONS.VIEW_PURCHASE_ORDERS}>
      <DashboardLayout>
        <PurchaseOrderDetailPage id={orderId} />
      </DashboardLayout>
    </ProtectedRoute>
  );
}
