export type PurchaseOrderStatus = 'draft' | 'pending' | 'approved' | 'received' | 'cancelled';
export type PaymentStatus = 'pending' | 'partial' | 'paid';

export interface PurchaseOrder {
  purchaseOrderID: number;
  supplierID: number;
  orderDate: string;
  status: PurchaseOrderStatus;
  totalAmount: number;
  notes?: string;
  importedFileName?: string;
  createdByUserID?: number;
  createdBy?: string; // User's full name
  depositAmount?: number;
  paidAmount?: number;
  remainingAmount?: number;
  paymentStatus?: PaymentStatus;
  createdAt: string;
  updatedAt: string;
  supplier?: {
    supplierID: number;
    supplierName: string;
    address: string;
    supplierMobilePhone: string;
  };
}

export interface PurchaseOrderDetail {
  detailID: number;
  purchaseOrderID: number;
  productID: number;
  variantSize: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  vatRate: number;
  vatAmount: number;
  totalAmount: number;
  rowIndex?: number;
  product?: {
    product_id: number;
    name: string;
    price: number;
    image?: string;
  };
}

export interface ParsedExcelItem {
  rowIndex: number;
  productCode: string;
  productName: string;
  size: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  vatRate: number;
  vatAmount: number;
  totalAmount: number;
}

export interface ProductItem {
  id: string; // For React key
  productID: number;
  productName: string;
  size: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  vatRate: number;
  vatAmount: number;
  totalAmount: number;
}

export interface ValidationError {
  rowIndex: number;
  field: string;
  value: any;
  message: string;
  severity: 'error' | 'warning';
}

export interface ParsedExcelResult {
  fileName: string;
  fileSize: number;
  items: ParsedExcelItem[];
  errors: ValidationError[];
  totalAmount: number;
  totalItems: number;
  hasErrors: boolean;
}

export interface CreatePurchaseOrderData {
  supplierID: number;
  items: ParsedExcelItem[];
  notes?: string;
  importedFileName?: string;
  createdBy?: string;
  status?: PurchaseOrderStatus;
  depositAmount?: number;
  paidAmount?: number;
  remainingAmount?: number;
  paymentStatus?: PaymentStatus;
}

export interface PurchaseOrderWithDetails extends PurchaseOrder {
  details: Array<PurchaseOrderDetail & { product?: any }>;
}
