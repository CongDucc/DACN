import { NextRequest, NextResponse } from 'next/server';
import { categoryService } from '@/server/services/category/category.service';
import { successResponse, errorResponse } from '@/server/utils/response';
import { UpdateCategoryRequest } from '@/types/api';

/**
 * GET /api/categories/[id] - Get single category by ID
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = parseInt(params.id);

    if (isNaN(id)) {
      return NextResponse.json(
        errorResponse('Invalid category ID'),
        { status: 400 }
      );
    }

    const category = await categoryService.getCategoryById(id);

    return NextResponse.json(
      successResponse(category, 'Category retrieved successfully'),
      { status: 200 }
    );
  } catch (error: any) {
    console.error(`GET /api/categories/${params.id} error:`, error);

    if (error.message === 'Category not found') {
      return NextResponse.json(
        errorResponse(error.message),
        { status: 404 }
      );
    }

    return NextResponse.json(
      errorResponse(error.message || 'Failed to retrieve category'),
      { status: 500 }
    );
  }
}

/**
 * PUT /api/categories/[id] - Update category
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = parseInt(params.id);

    if (isNaN(id)) {
      return NextResponse.json(
        errorResponse('Invalid category ID'),
        { status: 400 }
      );
    }

    const contentType = request.headers.get('content-type');

    // Handle form-data
    if (contentType?.includes('multipart/form-data')) {
      const formData = await request.formData();
      const category_name = formData.get('category_name') as string | null;
      const imageFile = formData.get('image') as File | null;

      const updateData: { category_name?: string; image?: string } = {};

      if (category_name) {
        updateData.category_name = category_name;
      }

      // Upload image if provided
      if (imageFile) {
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        if (!allowedTypes.includes(imageFile.type)) {
          return NextResponse.json(
            errorResponse('Invalid file type. Only JPEG, PNG, WEBP allowed'),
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

        const uploadDir = join(process.cwd(), 'public', 'images', 'categories');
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

        updateData.image = `/images/categories/${filename}`;
      }

      const category = await categoryService.updateCategory(id, updateData);

      return NextResponse.json(
        successResponse(category, 'Category updated successfully'),
        { status: 200 }
      );
    }

    // Handle JSON
    const body: UpdateCategoryRequest = await request.json();
    const category = await categoryService.updateCategory(id, body);

    return NextResponse.json(
      successResponse(category, 'Category updated successfully'),
      { status: 200 }
    );
  } catch (error: any) {
    console.error(`PUT /api/categories/${params.id} error:`, error);

    if (error.message === 'Category not found') {
      return NextResponse.json(
        errorResponse(error.message),
        { status: 404 }
      );
    }

    if (error.message.includes('cannot be empty') || error.message.includes('already exists')) {
      return NextResponse.json(
        errorResponse(error.message),
        { status: 400 }
      );
    }

    return NextResponse.json(
      errorResponse(error.message || 'Failed to update category'),
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/categories/[id] - Delete category
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = parseInt(params.id);

    if (isNaN(id)) {
      return NextResponse.json(
        errorResponse('Invalid category ID'),
        { status: 400 }
      );
    }

    await categoryService.deleteCategory(id);

    return NextResponse.json(
      successResponse(null, 'Category deleted successfully'),
      { status: 200 }
    );
  } catch (error: any) {
    console.error(`DELETE /api/categories/${params.id} error:`, error);

    if (error.message === 'Category not found') {
      return NextResponse.json(
        errorResponse(error.message),
        { status: 404 }
      );
    }

    return NextResponse.json(
      errorResponse(error.message || 'Failed to delete category'),
      { status: 500 }
    );
  }
}
