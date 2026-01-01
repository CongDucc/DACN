import { NextRequest, NextResponse } from 'next/server';
import { purchaseOrderService } from '@/server/services/purchase-order/purchase-order.service';
import { successResponse, errorResponse } from '@/lib/api';

/**
 * POST /api/purchase-orders/upload
 * Upload and parse Excel file
 */
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        errorResponse('File is required'),
        { status: 400 }
      );
    }

    // Convert file to buffer
    const buffer = Buffer.from(await file.arrayBuffer());

    // Parse Excel
    const result = await purchaseOrderService.parseExcelFile(buffer);

    // Validate against database
    const dbValidationErrors = await purchaseOrderService.validateParsedData(result.items);
    
    // Combine errors
    const allErrors = [...result.errors, ...dbValidationErrors];

    return NextResponse.json(
      successResponse({
        fileName: file.name,
        fileSize: file.size,
        items: result.items,
        errors: allErrors,
        totalAmount: result.totalAmount,
        totalItems: result.totalItems,
        hasErrors: allErrors.filter((e) => e.severity === 'error').length > 0,
      })
    );
  } catch (error: any) {
    console.error('Error uploading file:', error);
    return NextResponse.json(
      errorResponse(error.message || 'Failed to upload file'),
      { status: 400 }
    );
  }
}

// Configure max file size (10MB)
export const config = {
  api: {
    bodyParser: {
      sizeLimit: '10mb',
    },
  },
};
