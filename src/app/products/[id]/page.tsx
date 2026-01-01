'use client';

import { ProductDetailPage } from '@/features/products/pages/ProductDetailPage';
import { useParams } from 'next/navigation';

export default function ProductDetailRoute() {
  const params = useParams();
  const productId = parseInt(params.id as string);

  return <ProductDetailPage productId={productId} />;
}
