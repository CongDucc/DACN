import { NextRequest, NextResponse } from 'next/server';
import { productService } from '@/server/services/product/product.service';
import { successResponse, errorResponse } from '@/server/utils/response';
import { UpdateProductRequest } from '@/types/api';

/**
 * GET /api/products/[id] - Get single product by ID
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idStr } = await params;
    const id = parseInt(idStr);

    if (isNaN(id)) {
      return NextResponse.json(
        errorResponse('Invalid product ID'),
        { status: 400 }
      );
    }

    const product = await productService.getProductById(id);

    return NextResponse.json(
      successResponse(product, 'Product retrieved successfully'),
      { status: 200 }
    );
  } catch (error: any) {
    console.error(`GET /api/products/${params.id} error:`, error);

    if (error.message === 'Product not found') {
      return NextResponse.json(
        errorResponse(error.message),
        { status: 404 }
      );
    }

    return NextResponse.json(
      errorResponse(error.message || 'Failed to retrieve product'),
      { status: 500 }
    );
  }
}

/**
 * PUT /api/products/[id] - Update product with variants
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idStr } = await params;
    const id = parseInt(idStr);

    if (isNaN(id)) {
      return NextResponse.json(
        errorResponse('Invalid product ID'),
        { status: 400 }
      );
    }

    const contentType = request.headers.get('content-type');

    // Handle form-data
    if (contentType?.includes('multipart/form-data')) {
      const formData = await request.formData();
      const name = formData.get('name') as string | null;
      const description = formData.get('description') as string | null;
      const priceStr = formData.get('price') as string | null;
      const categoryStr = formData.get('category_id') as string | null;
      const imageFile = formData.get('image') as File | null;
      const variantsJson = formData.get('variants') as string | null;

      const updateData: any = {};

      if (name) updateData.name = name;
      if (description) updateData.description = description;
      if (priceStr) updateData.price = parseFloat(priceStr);
      if (categoryStr) updateData.category_id = parseInt(categoryStr);

      // Parse variants
      if (variantsJson) {
        try {
          updateData.variants = JSON.parse(variantsJson);
        } catch (e) {
          return NextResponse.json(
            errorResponse('Invalid variants format'),
            { status: 400 }
          );
        }
      }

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

        updateData.image = `/images/products/${filename}`;
      }

      const product = await productService.updateProduct(id, updateData);

      return NextResponse.json(
        successResponse(product, 'Product updated successfully'),
        { status: 200 }
      );
    }

    // Handle JSON
    const body = await request.json();
    const product = await productService.updateProduct(id, body);

    return NextResponse.json(
      successResponse(product, 'Product updated successfully'),
      { status: 200 }
    );
  } catch (error: any) {
    console.error(`PUT /api/products/${params.id} error:`, error);

    if (error.message === 'Product not found') {
      return NextResponse.json(
        errorResponse(error.message),
        { status: 404 }
      );
    }

    if (
      error.message.includes('cannot be empty') ||
      error.message.includes('must be greater than') ||
      error.message.includes('cannot be negative') ||
      error.message.includes('Category not found') ||
      error.message.includes('Duplicate')
    ) {
      return NextResponse.json(
        errorResponse(error.message),
        { status: 400 }
      );
    }

    return NextResponse.json(
      errorResponse(error.message || 'Failed to update product'),
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/products/[id] - Delete product
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idStr } = await params;
    const id = parseInt(idStr);

    if (isNaN(id)) {
      return NextResponse.json(
        errorResponse('Invalid product ID'),
        { status: 400 }
      );
    }

    await productService.deleteProduct(id);

    return NextResponse.json(
      successResponse(null, 'Product deleted successfully'),
      { status: 200 }
    );
  } catch (error: any) {
    console.error(`DELETE /api/products/${params.id} error:`, error);

    if (error.message === 'Product not found') {
      return NextResponse.json(
        errorResponse(error.message),
        { status: 404 }
      );
    }

    return NextResponse.json(
      errorResponse(error.message || 'Failed to delete product'),
      { status: 500 }
    );
  }
}
