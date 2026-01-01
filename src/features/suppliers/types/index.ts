export interface Supplier {
  supplierID: number;
  supplierCode: string; // Mã NCC
  supplierName: string;
  address: string;
  supplierMobilePhone: string;
  email?: string;
  contactPerson?: string; // Người liên hệ
  taxInfo: string;
  bankAccount?: string; // Số tài khoản
  bankName?: string; // Tên ngân hàng
  notes?: string; // Ghi chú
  totalDebt: number; // Tổng công nợ
  isActive: boolean; // Đang hoạt động
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateSupplierFormData {
  supplierCode?: string; // Optional, auto-generated if not provided
  supplierName: string;
  address: string;
  supplierMobilePhone: string;
  email?: string;
  contactPerson?: string;
  taxInfo: string;
  bankAccount?: string;
  bankName?: string;
  notes?: string;
  totalDebt?: number;
  isActive?: boolean;
}

export interface UpdateSupplierFormData {
  supplierName?: string;
  address?: string;
  supplierMobilePhone?: string;
  email?: string;
  contactPerson?: string;
  taxInfo?: string;
  bankAccount?: string;
  bankName?: string;
  notes?: string;
  totalDebt?: number;
  isActive?: boolean;
}
