import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/server/db/mongodb';
import { productRepository } from '@/server/repositories/product/product.repository';
import type { IProduct } from '@/server/models/product.model';

/**
 * GET /api/products/export
 * Export danh sách sản phẩm để tạo Excel template
 */
export async function GET(req: NextRequest) {
  try {
    await connectDB();

    // Lấy tất cả sản phẩm active
    const products = await productRepository.findAll({
      limit: 10000, // Lấy hết
    });

    // Format dữ liệu cho Excel template
    const exportData = products.map((product: IProduct) => ({
      productCode: `SP${String(product.product_id).padStart(4, '0')}`, // SP0001, SP0002...
      productId: product.product_id,
      productName: product.name,
      categoryId: product.category_id,
      price: product.price,
      description: product.description || '',
    }));

    return NextResponse.json({
      success: true,
      data: exportData,
      message: 'Export products successfully',
    });
  } catch (error: any) {
    console.error('Error exporting products:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to export products',
      },
      { status: 500 }
    );
  }
}
