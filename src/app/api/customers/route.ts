import { NextRequest, NextResponse } from 'next/server';
import { customerService } from '@/server/services/customer/customer.service';
import { authenticate } from '@/server/middlewares/auth.middleware';

export async function GET(request: NextRequest) {
  return authenticate(async (authReq) => {
    try {
      const searchParams = authReq.nextUrl.searchParams;
      const page = parseInt(searchParams.get('page') || '1');
      const limit = parseInt(searchParams.get('limit') || '50');
      const search = searchParams.get('search') || undefined;

      const result = await customerService.getAllCustomers({
        page,
        limit,
        search,
      });

      return NextResponse.json(result);
    } catch (error: any) {
      return NextResponse.json(
        { error: error.message || 'Failed to fetch customers' },
        { status: 500 }
      );
    }
  })(request);
}

export async function POST(request: NextRequest) {
  return authenticate(async (authReq) => {
    try {
      const body = await authReq.json();

      const customer = await customerService.createCustomer({
        customerName: body.customerName,
        address: body.address,
        phone: body.phone,
        email: body.email,
      });

      return NextResponse.json(customer, { status: 201 });
    } catch (error: any) {
      return NextResponse.json(
        { error: error.message || 'Failed to create customer' },
        { status: 400 }
      );
    }
  })(request);
}
