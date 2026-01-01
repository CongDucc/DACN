import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/server/db/mongodb';
import { ProductVariant } from '@/server/models/product-variant.model';
import { authenticate } from '@/server/middlewares/auth.middleware';

interface RouteContext {
  params: Promise<{ id: string }>;
}

// GET /api/products/[id]/variants - Get all variants for a product (public endpoint)
export async function GET(request: NextRequest, context: RouteContext) {
  try {
    await connectDB();
    const { id } = await context.params;
    const productId = parseInt(id);

    if (isNaN(productId)) {
      return NextResponse.json(
        { error: 'Invalid product ID' },
        { status: 400 }
      );
    }

    const variants = await ProductVariant.find({ product_id: productId })
      .sort({ size: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      data: variants,
    });
  } catch (error: any) {
    console.error('Error fetching product variants:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch variants' },
      { status: 500 }
    );
  }
}
