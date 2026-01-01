import { NextRequest, NextResponse } from 'next/server';
import { authenticate } from '@/server/middlewares/auth.middleware';
import { connectDB } from '@/server/db';
import { ProductVariant } from '@/server/models/product-variant.model';
import { Product } from '@/server/models/product.model';
import { Category } from '@/server/models/category.model';

export async function GET(request: NextRequest) {
  return authenticate(async (authReq) => {
    try {
      await connectDB();

      const searchParams = request.nextUrl.searchParams;
      const page = parseInt(searchParams.get('page') || '1');
      const limit = parseInt(searchParams.get('limit') || '50');
      const status = searchParams.get('status') || 'all';
      const categoryId = searchParams.get('category_id');
      const search = searchParams.get('search') || '';

      const skip = (page - 1) * limit;

      // Build query for filtering
      let variantQuery: any = {};

      // Filter by stock status
      if (status === 'in-stock') {
        variantQuery.quantity_in_stock = { $gt: 10 };
      } else if (status === 'low-stock') {
        variantQuery.quantity_in_stock = { $gt: 0, $lte: 10 };
      } else if (status === 'out-of-stock') {
        variantQuery.quantity_in_stock = 0;
      }

      // Get products filtered by category
      let productQuery: any = {};
      if (categoryId && categoryId !== 'all') {
        productQuery.category_id = parseInt(categoryId);
      }

      const allProducts = await Product.find(productQuery).lean();
      const productIds = allProducts.map(p => p.product_id);

      // Add product filter to variant query
      if (productIds.length > 0) {
        variantQuery.product_id = { $in: productIds };
      }

      // Get all variants with pagination
      const [variants, total] = await Promise.all([
        ProductVariant.find(variantQuery)
          .sort({ quantity_in_stock: 1, product_id: 1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        ProductVariant.countDocuments(variantQuery),
      ]);

      // Get product details
      const variantProductIds = [...new Set(variants.map(v => v.product_id))];
      const products = await Product.find({ product_id: { $in: variantProductIds } }).lean();
      const productMap = new Map(products.map(p => [p.product_id, p]));

      // Get categories
      const categoryIds = [...new Set(allProducts.map(p => p.category_id))];
      const categories = await Category.find({ category_id: { $in: categoryIds } }).lean();
      const categoryMap = new Map(categories.map(c => [c.category_id, c]));

      // Combine data
      const inventoryData = variants.map(variant => {
        const product = productMap.get(variant.product_id);
        const category = product ? categoryMap.get(product.category_id) : null;
        const quantity = variant.quantity_in_stock;
        const price = product?.price || 0;

        return {
          variant_id: variant.variant_id,
          product_id: variant.product_id,
          product_name: product?.name || 'Unknown',
          category_id: product?.category_id,
          category_name: category?.category_name || 'N/A',
          size: variant.size,
          sku: variant.sku,
          quantity_in_stock: quantity,
          price_in: price, // Giá nhập (tạm dùng price)
          price_out: price, // Giá bán (tạm dùng price)
          total_value: quantity * price,
          status: quantity === 0 
            ? 'out-of-stock' 
            : quantity <= 10 
              ? 'low-stock' 
              : 'in-stock',
        };
      });

      // Filter by search if provided
      let filteredData = inventoryData;
      if (search) {
        filteredData = inventoryData.filter(item =>
          item.product_name.toLowerCase().includes(search.toLowerCase()) ||
          item.sku?.toLowerCase().includes(search.toLowerCase())
        );
      }

      // Calculate statistics for all data (respecting category filter)
      const allVariantsQuery = productIds.length > 0 ? { product_id: { $in: productIds } } : {};
      const allVariants = await ProductVariant.find(allVariantsQuery).lean();
      
      const stats = {
        total: allVariants.length,
        inStock: allVariants.filter(v => v.quantity_in_stock > 10).length,
        lowStock: allVariants.filter(v => v.quantity_in_stock > 0 && v.quantity_in_stock <= 10).length,
        outOfStock: allVariants.filter(v => v.quantity_in_stock === 0).length,
      };

      // Calculate total inventory value
      let totalInventoryValue = 0;
      for (const variant of allVariants) {
        const product = allProducts.find(p => p.product_id === variant.product_id);
        if (product) {
          totalInventoryValue += variant.quantity_in_stock * product.price;
        }
      }

      // Calculate value by category
      const categoryStats: any[] = [];
      for (const category of categories) {
        const categoryProducts = allProducts.filter(p => p.category_id === category.category_id);
        const categoryProductIds = categoryProducts.map(p => p.product_id);
        const categoryVariants = allVariants.filter(v => categoryProductIds.includes(v.product_id));
        
        let categoryTotalQty = 0;
        let categoryTotalValue = 0;
        
        for (const variant of categoryVariants) {
          const product = allProducts.find(p => p.product_id === variant.product_id);
          if (product) {
            categoryTotalQty += variant.quantity_in_stock;
            categoryTotalValue += variant.quantity_in_stock * product.price;
          }
        }

        categoryStats.push({
          category_id: category.category_id,
          category_name: category.category_name,
          product_count: categoryProducts.length,
          total_quantity: categoryTotalQty,
          total_value: categoryTotalValue,
        });
      }

      // Get all categories for filter dropdown
      const allCategories = await Category.find({}).lean();

      return NextResponse.json({
        success: true,
        data: filteredData,
        stats,
        totalInventoryValue,
        categoryStats,
        categories: allCategories.map(c => ({
          category_id: c.category_id,
          category_name: c.category_name,
        })),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (error: any) {
      console.error('Error in GET /api/reports/inventory:', error);
      return NextResponse.json(
        { success: false, error: error.message || 'Failed to fetch inventory report' },
        { status: 500 }
      );
    }
  })(request);
}
