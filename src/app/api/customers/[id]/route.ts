import { NextRequest, NextResponse } from 'next/server';
import { customerService } from '@/server/services/customer/customer.service';
import { authenticate } from '@/server/middlewares/auth.middleware';

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  return authenticate(async (authReq) => {
    try {
      const { id } = await params;
      const customerID = parseInt(id);

      if (isNaN(customerID)) {
        return NextResponse.json(
          { error: 'Invalid customer ID' },
          { status: 400 }
        );
      }

      const customer = await customerService.getCustomerById(customerID);
      return NextResponse.json(customer);
    } catch (error: any) {
      return NextResponse.json(
        { error: error.message || 'Failed to fetch customer' },
        { status: error.message === 'Không tìm thấy khách hàng' ? 404 : 500 }
      );
    }
  })(request);
}

export async function PUT(
  request: NextRequest,
  { params }: RouteParams
) {
  return authenticate(async (authReq) => {
    try {
      const { id } = await params;
      const customerID = parseInt(id);

      if (isNaN(customerID)) {
        return NextResponse.json(
          { error: 'Invalid customer ID' },
          { status: 400 }
        );
      }

      const body = await authReq.json();

      const customer = await customerService.updateCustomer(customerID, {
        customerName: body.customerName,
        address: body.address,
        phone: body.phone,
        email: body.email,
      });

      return NextResponse.json(customer);
    } catch (error: any) {
      return NextResponse.json(
        { error: error.message || 'Failed to update customer' },
        { status: 400 }
      );
    }
  })(request);
}

export async function DELETE(
  request: NextRequest,
  { params }: RouteParams
) {
  return authenticate(async (authReq) => {
    try {
      const { id } = await params;
      const customerID = parseInt(id);

      if (isNaN(customerID)) {
        return NextResponse.json(
          { error: 'Invalid customer ID' },
          { status: 400 }
        );
      }

      await customerService.deleteCustomer(customerID);
      return NextResponse.json({ success: true });
    } catch (error: any) {
      return NextResponse.json(
        { error: error.message || 'Failed to delete customer' },
        { status: 400 }
      );
    }
  })(request);
}
