import { NextRequest, NextResponse } from 'next/server';
import { productService } from '@/server/services/product/product.service';
import { successResponse, errorResponse } from '@/server/utils/response';
import { CreateProductRequest } from '@/types/api';

/**
 * GET /api/products - Get all products with filters and pagination
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const search = searchParams.get('search') || undefined;
    const category_id = searchParams.get('category_id');
    const minPrice = searchParams.get('minPrice');
    const maxPrice = searchParams.get('maxPrice');
    const inStock = searchParams.get('inStock');

    const filters = {
      search,
      category_id: category_id ? parseInt(category_id) : undefined,
      minPrice: minPrice ? parseFloat(minPrice) : undefined,
      maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
      inStock: inStock === 'true' ? true : inStock === 'false' ? false : undefined,
    };

    const result = await productService.getAllProducts(page, limit, filters);

    return NextResponse.json(
      successResponse(result.data, 'Products retrieved successfully', result.pagination),
      { status: 200 }
    );
  } catch (error: any) {
    console.error('GET /api/products error:', error);
    return NextResponse.json(
      errorResponse(error.message || 'Failed to retrieve products'),
      { status: 500 }
    );
  }
}

/**
 * POST /api/products - Create new product with variants
 */
export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get('content-type');

    // Handle form-data
    if (contentType?.includes('multipart/form-data')) {
      const formData = await request.formData();
      const name = formData.get('name') as string;
      const description = formData.get('description') as string | null;
      const price = parseFloat(formData.get('price') as string);
      const category_id = parseInt(formData.get('category_id') as string);
      const imageFile = formData.get('image') as File | null;
      
      // Parse variants from formData
      const variantsJson = formData.get('variants') as string;
      let variants: Array<{ size: string; quantity_in_stock: number }> = [];
      
      if (variantsJson) {
        try {
          variants = JSON.parse(variantsJson);
        } catch (e) {
          return NextResponse.json(
            errorResponse('Invalid variants format'),
            { status: 400 }
          );
        }
      }

      let imageUrl: string | undefined;

      // Upload image if provided
      if (imageFile) {
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/avif'];
        if (!allowedTypes.includes(imageFile.type)) {
          return NextResponse.json(
            errorResponse('Invalid file type. Only JPEG, PNG, WEBP, AVIF allowed'),
            { status: 400 }
          );
        }

        const maxSize = 5 * 1024 * 1024; // 5MB
        if (imageFile.size > maxSize) {
          return NextResponse.json(
            errorResponse('File size too large. Maximum 5MB allowed'),
            { status: 400 }
          );
        }

        // Save file
        const { writeFile, mkdir } = await import('fs/promises');
        const { join } = await import('path');
        const { existsSync } = await import('fs');

        const uploadDir = join(process.cwd(), 'public', 'images', 'products');
        if (!existsSync(uploadDir)) {
          await mkdir(uploadDir, { recursive: true });
        }

        const timestamp = Date.now();
        const extension = imageFile.name.split('.').pop();
        const filename = `${timestamp}.${extension}`;
        const filepath = join(uploadDir, filename);

        const bytes = await imageFile.arrayBuffer();
        const buffer = Buffer.from(bytes);
        await writeFile(filepath, buffer);

        imageUrl = `/images/products/${filename}`;
      }

      const product = await productService.createProduct({
        name,
        description: description || undefined,
        price,
        category_id,
        image: imageUrl,
        variants,
      });

      return NextResponse.json(
        successResponse(product, 'Product created successfully'),
        { status: 201 }
      );
    }

    // Handle JSON
    const body = await request.json();
    const product = await productService.createProduct(body);

    return NextResponse.json(
      successResponse(product, 'Product created successfully'),
      { status: 201 }
    );
  } catch (error: any) {
    console.error('POST /api/products error:', error);
    
    // Handle validation errors
    if (
      error.message.includes('required') ||
      error.message.includes('must be greater than') ||
      error.message.includes('cannot be negative') ||
      error.message.includes('not found') ||
      error.message.includes('Duplicate')
    ) {
      return NextResponse.json(
        errorResponse(error.message),
        { status: 400 }
      );
    }

    return NextResponse.json(
      errorResponse(error.message || 'Failed to create product'),
      { status: 500 }
    );
  }
}
