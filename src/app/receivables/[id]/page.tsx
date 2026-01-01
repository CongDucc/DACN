import { CustomerReceivableDetailPage } from '@/features/receivables/pages/CustomerReceivableDetailPage';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/DashboardLayout';

interface Params {
  id: string;
}

interface Props {
  params: Promise<Params>;
}

export default async function CustomerReceivableDetailRoute({ params }: Props) {
  const { id } = await params;
  const customerId = parseInt(id, 10);
  
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <CustomerReceivableDetailPage customerId={customerId} />
      </DashboardLayout>
    </ProtectedRoute>
  );
}
