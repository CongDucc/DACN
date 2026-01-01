import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';
import { successResponse, errorResponse } from '@/server/utils/response';

/**
 * POST /api/categories/upload - Upload category image
 */
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('image') as File;

    if (!file) {
      return NextResponse.json(
        errorResponse('No image file provided'),
        { status: 400 }
      );
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        errorResponse('Invalid file type. Only JPEG, PNG, WEBP allowed'),
        { status: 400 }
      );
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      return NextResponse.json(
        errorResponse('File size too large. Maximum 5MB allowed'),
        { status: 400 }
      );
    }

    // Create upload directory if not exists
    const uploadDir = join(process.cwd(), 'public', 'images', 'categories');
    if (!existsSync(uploadDir)) {
      await mkdir(uploadDir, { recursive: true });
    }

    // Generate unique filename
    const timestamp = Date.now();
    const extension = file.name.split('.').pop();
    const filename = `${timestamp}.${extension}`;
    const filepath = join(uploadDir, filename);

    // Convert File to Buffer and save
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filepath, buffer);

    // Return public URL
    const imageUrl = `/images/categories/${filename}`;

    return NextResponse.json(
      successResponse({ url: imageUrl }, 'Image uploaded successfully'),
      { status: 200 }
    );
  } catch (error: any) {
    console.error('POST /api/categories/upload error:', error);
    return NextResponse.json(
      errorResponse(error.message || 'Failed to upload image'),
      { status: 500 }
    );
  }
}
