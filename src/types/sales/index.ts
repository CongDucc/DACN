export interface Customer {
  _id?: string;
  customerID: number;
  customerName: string;
  address?: string;
  phone?: string;
  email?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export type SalesOrderStatus = 'pending' | 'confirmed' | 'delivered' | 'cancelled';
export type PaymentStatus = 'pending' | 'partial' | 'paid';
export type PaymentMethod = 'cash' | 'bank_transfer' | 'credit_card' | 'e_wallet';

export interface Payment {
  _id?: string;
  paymentId: number;
  salesId: number;
  paymentDate: Date;
  amount: number;
  paymentMethod: PaymentMethod;
  notes?: string;
  createdByUserID?: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface SalesOrderDetail {
  _id?: string;
  salesDetail_Id: number;
  salesId: number;
  productId: number;
  variantSize?: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  subtotal: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface SalesOrder {
  _id?: string;
  salesId: number;
  salesDate: Date;
  customerId: number;
  status: SalesOrderStatus;
  total: number;
  vat?: number;
  discount?: number;
  notes?: string;
  depositAmount: number;
  paidAmount: number;
  remainingAmount: number;
  paymentStatus: PaymentStatus;
  createdByUserID?: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface SalesOrderWithDetails extends SalesOrder {
  customer?: {
    customerID: number;
    customerName: string;
    phone?: string;
    address?: string;
  };
  createdBy?: string;
  details: SalesOrderDetail[];
  payments?: Payment[];
}

export interface CreateCustomerRequest {
  customerName: string;
  address?: string;
  phone?: string;
  email?: string;
}

export interface UpdateCustomerRequest {
  customerName?: string;
  address?: string;
  phone?: string;
  email?: string;
}

export interface CreateSalesOrderRequest {
  customerId: number;
  salesDate?: string;
  vat?: number;
  discount?: number;
  notes?: string;
  depositAmount?: number;
  details: Array<{
    productId: number;
    variantSize?: string;
    quantity: number;
    unitPrice: number;
    discount?: number;
  }>;
}

export interface CreatePaymentRequest {
  paymentDate?: string;
  amount: number;
  paymentMethod: PaymentMethod;
  notes?: string;
}

export interface CustomersResponse {
  data: Customer[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface SalesOrdersResponse {
  data: SalesOrder[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
