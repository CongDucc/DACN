import { NextRequest, NextResponse } from 'next/server';
import { categoryService } from '@/server/services/category/category.service';
import { successResponse, errorResponse } from '@/server/utils/response';
import { CreateCategoryRequest } from '@/types/api';

/**
 * GET /api/categories - Get all categories with pagination
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');

    const result = await categoryService.getAllCategories(page, limit);

    return NextResponse.json(
      successResponse(result.data, 'Categories retrieved successfully', result.pagination),
      { status: 200 }
    );
  } catch (error: any) {
    console.error('GET /api/categories error:', error);
    return NextResponse.json(
      errorResponse(error.message || 'Failed to retrieve categories'),
      { status: 500 }
    );
  }
}

/**
 * POST /api/categories - Create new category
 */
export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get('content-type');

    // Handle form-data
    if (contentType?.includes('multipart/form-data')) {
      const formData = await request.formData();
      const category_name = formData.get('category_name') as string;
      const imageFile = formData.get('image') as File | null;

      let imageUrl: string | undefined;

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

        imageUrl = `/images/categories/${filename}`;
      }

      const category = await categoryService.createCategory({
        category_name,
        image: imageUrl,
      });

      return NextResponse.json(
        successResponse(category, 'Category created successfully'),
        { status: 201 }
      );
    }

    // Handle JSON
    const body: CreateCategoryRequest = await request.json();
    const category = await categoryService.createCategory(body);

    return NextResponse.json(
      successResponse(category, 'Category created successfully'),
      { status: 201 }
    );
  } catch (error: any) {
    console.error('POST /api/categories error:', error);
    
    // Handle validation errors
    if (error.message.includes('required') || error.message.includes('already exists')) {
      return NextResponse.json(
        errorResponse(error.message),
        { status: 400 }
      );
    }

    return NextResponse.json(
      errorResponse(error.message || 'Failed to create category'),
      { status: 500 }
    );
  }
}
