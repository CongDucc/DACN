import { SupplierPayableDetailPage } from '@/features/payables/pages/SupplierPayableDetailPage';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/DashboardLayout';
import { PERMISSIONS } from '@/server/types/auth.types';

interface Params {
  id: string;
}

interface Props {
  params: Promise<Params>;
}

export default async function SupplierPayableDetailRoute({ params }: Props) {
  const { id } = await params;
  const supplierId = parseInt(id, 10);
  
  return (
    <ProtectedRoute requiredPermission={PERMISSIONS.VIEW_PURCHASE_ORDERS}>
      <DashboardLayout>
        <SupplierPayableDetailPage supplierId={supplierId} />
      </DashboardLayout>
    </ProtectedRoute>
  );
}
