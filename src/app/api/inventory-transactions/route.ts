import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/server/db';
import { inventoryTransactionService } from '@/server/services/inventory/inventory-transaction.service';

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const product_id = searchParams.get('product_id');
    const variant_id = searchParams.get('variant_id');
    const limit = parseInt(searchParams.get('limit') || '100');

    if (variant_id) {
      // Lấy lịch sử của một variant cụ thể
      const transactions = await inventoryTransactionService.getVariantHistory(
        parseInt(variant_id),
        limit
      );
      
      return NextResponse.json({
        success: true,
        data: transactions,
      });
    } else if (product_id) {
      // Lấy lịch sử của tất cả variants của sản phẩm
      const transactions = await inventoryTransactionService.getProductHistory(
        parseInt(product_id),
        limit
      );
      
      return NextResponse.json({
        success: true,
        data: transactions,
      });
    } else {
      return NextResponse.json(
        { success: false, error: 'Missing product_id or variant_id parameter' },
        { status: 400 }
      );
    }
  } catch (error: any) {
    console.error('Error fetching inventory transactions:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
