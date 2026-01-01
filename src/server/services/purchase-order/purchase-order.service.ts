import * as XLSX from 'xlsx';
import { purchaseOrderRepository } from '../../repositories/purchase-order/purchase-order.repository';
import { purchaseOrderDetailRepository, CreateDetailData } from '../../repositories/purchase-order/purchase-order-detail.repository';
import { productRepository } from '../../repositories/product/product.repository';
import { productVariantRepository } from '../../repositories/product/product-variant.repository';
import { supplierRepository } from '../../repositories/supplier/supplier.repository';
import { IPurchaseOrder, PurchaseOrderStatus } from '../../models/purchase-order.model';
import mongoose from 'mongoose';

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

export interface ValidationError {
  rowIndex: number;
  field: string;
  value: any;
  message: string;
  severity: 'error' | 'warning';
}

export interface ParsedExcelResult {
  items: ParsedExcelItem[];
  errors: ValidationError[];
  totalAmount: number;
  totalItems: number;
}

export interface CreatePurchaseOrderData {
  supplierID: number;
  items: ParsedExcelItem[];
  notes?: string;
  importedFileName?: string;
  createdByUserID?: number;
  status?: PurchaseOrderStatus;
  depositAmount?: number;
  paidAmount?: number;
  remainingAmount?: number;
  paymentStatus?: 'pending' | 'partial' | 'paid';
}

class PurchaseOrderService {
  /**
   * Parse Excel file buffer
   */
  async parseExcelFile(buffer: Buffer): Promise<ParsedExcelResult> {
    try {
      // Read workbook
      const workbook = XLSX.read(buffer, { type: 'buffer' });
      
      // Get first sheet (always "Nhập hàng")
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      
      // Convert to JSON (array of arrays)
      const jsonData: any[][] = XLSX.utils.sheet_to_json(worksheet, {
        header: 1,
        defval: '',
        raw: false,
      });

      // Validate data exists
      if (jsonData.length === 0) {
        throw new Error('File Excel không có dữ liệu');
      }

      // Find the header row dynamically (look for row containing "STT" and "Mã sản phẩm")
      let headerRowIndex = -1;
      const expectedHeaders = ['STT', 'Mã sản phẩm', 'Tên sản phẩm', 'Size', 'Số lượng', 'Đơn giá'];
      
      for (let i = 0; i < Math.min(10, jsonData.length); i++) {
        const row = jsonData[i];
        if (!row) continue;
        
        // Check if this row contains the expected headers
        const rowStr = row.join('|').toLowerCase();
        const hasSTT = rowStr.includes('stt') || rowStr.includes('no.');
        const hasMaSP = rowStr.includes('mã sản phẩm') || rowStr.includes('product code');
        const hasSize = rowStr.includes('size');
        const hasSoLuong = rowStr.includes('số lượng') || rowStr.includes('qty');
        
        if (hasSTT && hasMaSP && hasSize && hasSoLuong) {
          headerRowIndex = i;
          break;
        }
      }

      if (headerRowIndex === -1) {
        throw new Error('Không tìm thấy header trong file Excel. Vui lòng sử dụng template chuẩn');
      }

      console.log(`Found header at row ${headerRowIndex + 1}`);

      // Identify column indices from header row
      const headers = jsonData[headerRowIndex];
      const colIndices = {
        stt: -1,
        productCode: -1,
        productName: -1,
        size: -1,
        quantity: -1,
        unitPrice: -1,
      };

      headers.forEach((header: string, idx: number) => {
        const h = String(header).toLowerCase().trim();
        if (h.includes('stt') || h === 'no.') colIndices.stt = idx;
        if (h.includes('mã sản phẩm') || h.includes('product code')) colIndices.productCode = idx;
        if (h.includes('tên sản phẩm') || h.includes('product name')) colIndices.productName = idx;
        if (h.includes('size') || h.includes('kích')) colIndices.size = idx;
        if (h.includes('số lượng') || h.includes('qty') || h.includes('quantity')) colIndices.quantity = idx;
        if (h.includes('đơn giá') || h.includes('unit price')) colIndices.unitPrice = idx;
      });

      // Validate all required columns found
      if (colIndices.productCode === -1 || colIndices.quantity === -1 || colIndices.unitPrice === -1) {
        throw new Error('File Excel thiếu các cột bắt buộc (Mã sản phẩm, Số lượng, Đơn giá)');
      }

      console.log('Column indices:', colIndices);

      // Parse data rows (start from row after header)
      const items: ParsedExcelItem[] = [];
      const errors: ValidationError[] = [];

      for (let i = headerRowIndex + 1; i < jsonData.length; i++) {
        const row = jsonData[i];
        
        // Skip empty rows
        if (!row || row.every((cell: any) => !cell)) continue;

        // Skip summary rows (TỔNG CỘNG, TOTAL, etc.)
        // Check multiple columns for summary indicators
        const rowStr = row.join('|').toLowerCase();
        if (rowStr.includes('tổng cộng') || rowStr.includes('subtotal') || rowStr.includes('total')) {
          console.log(`Skipping summary row ${i + 1}`);
          continue;
        }

        // Skip notes/signature rows
        if (rowStr.includes('ghi chú') || rowStr.includes('notes') || 
            rowStr.includes('người lập') || rowStr.includes('signature') ||
            rowStr.includes('thủ kho') || rowStr.includes('giám đốc')) {
          console.log(`Skipping footer row ${i + 1}`);
          continue;
        }

        const rowIndex = i + 1; // Excel row number (1-indexed)

        // Extract data using dynamic column indices
        const productCode = String(row[colIndices.productCode] || '').trim();
        const productName = colIndices.productName >= 0 ? String(row[colIndices.productName] || '').trim() : '';
        const size = colIndices.size >= 0 ? String(row[colIndices.size] || '').trim() : '';
        const quantity = this.parseNumber(row[colIndices.quantity]);
        const unitPrice = this.parseNumber(row[colIndices.unitPrice]);

        // Skip rows with missing critical data (productCode is required)
        if (!productCode || productCode === '') {
          continue;
        }

        const item: ParsedExcelItem = {
          rowIndex,
          productCode,
          productName,
          size,
          quantity,
          unitPrice,
          subtotal: 0,
          vatRate: 10, // Default 10% VAT for shoes
          vatAmount: 0,
          totalAmount: 0,
        };

        // Calculate subtotal (before VAT)
        item.subtotal = item.quantity * item.unitPrice;
        
        // Calculate VAT
        item.vatAmount = (item.subtotal * item.vatRate) / 100;
        
        // Calculate total (subtotal + VAT)
        item.totalAmount = item.subtotal + item.vatAmount;

        // Validate
        this.validateItem(item, errors);

        items.push(item);
      }

      // Calculate total (include VAT)
      const totalAmount = items.reduce((sum, item) => sum + item.totalAmount, 0);

      return {
        items,
        errors,
        totalAmount,
        totalItems: items.length,
      };
    } catch (error: any) {
      throw new Error(`Lỗi đọc file Excel: ${error.message}`);
    }
  }

  /**
   * Parse number from Excel cell (handle formatted strings)
   */
  private parseNumber(value: any): number {
    if (typeof value === 'number') return value;
    if (typeof value === 'string') {
      // Remove commas, dots (thousand separators)
      const cleaned = value.replace(/[,\s]/g, '');
      const num = parseFloat(cleaned);
      return isNaN(num) ? 0 : num;
    }
    return 0;
  }

  /**
   * Validate single item
   */
  private validateItem(item: ParsedExcelItem, errors: ValidationError[]): void {
    // Product code required
    if (!item.productCode) {
      errors.push({
        rowIndex: item.rowIndex,
        field: 'productCode',
        value: item.productCode,
        message: 'Mã sản phẩm không được để trống',
        severity: 'error',
      });
    }

    // Size required
    if (!item.size) {
      errors.push({
        rowIndex: item.rowIndex,
        field: 'size',
        value: item.size,
        message: 'Size không được để trống',
        severity: 'error',
      });
    }

    // Quantity validation
    if (item.quantity <= 0) {
      errors.push({
        rowIndex: item.rowIndex,
        field: 'quantity',
        value: item.quantity,
        message: 'Số lượng phải lớn hơn 0',
        severity: 'error',
      });
    }

    // Unit price validation
    if (item.unitPrice <= 0) {
      errors.push({
        rowIndex: item.rowIndex,
        field: 'unitPrice',
        value: item.unitPrice,
        message: 'Đơn giá phải lớn hơn 0',
        severity: 'error',
      });
    }
  }

  /**
   * Parse productCode to product_id
   * Support: "SP0001" -> 1, "1" -> 1, "NIKE001" -> extract number
   */
  private parseProductId(productCode: string): number | null {
    // Try direct number
    const directNum = parseInt(productCode, 10);
    if (!isNaN(directNum)) return directNum;

    // Try extract from format SP0001
    const match = productCode.match(/\d+/);
    if (match) {
      return parseInt(match[0], 10);
    }

    return null;
  }

  /**
   * Validate parsed data against database
   */
  async validateParsedData(items: ParsedExcelItem[]): Promise<ValidationError[]> {
    const errors: ValidationError[] = [];

    // Get all products
    const products = await productRepository.findAll({ limit: 10000 });
    const productMap = new Map(
      products.map((p) => [p.product_id, p])
    );

    for (const item of items) {
      // Parse productCode to product_id
      const productId = this.parseProductId(item.productCode);
      
      if (productId === null) {
        errors.push({
          rowIndex: item.rowIndex,
          field: 'productCode',
          value: item.productCode,
          message: `Mã sản phẩm "${item.productCode}" không đúng định dạng`,
          severity: 'error',
        });
        continue;
      }

      const product = productMap.get(productId);

      if (!product) {
        errors.push({
          rowIndex: item.rowIndex,
          field: 'productCode',
          value: item.productCode,
          message: `Sản phẩm "${item.productCode}" không tồn tại trong hệ thống`,
          severity: 'error',
        });
      }
    }

    return errors;
  }

  /**
   * Create purchase order from parsed data
   */
  async createPurchaseOrder(data: CreatePurchaseOrderData): Promise<IPurchaseOrder> {
    const { 
      supplierID, 
      items, 
      notes, 
      importedFileName, 
      createdByUserID, 
      status,
      depositAmount,
      paidAmount,
      remainingAmount,
      paymentStatus
    } = data;

    // Validate supplier exists and is active
    const supplier = await supplierRepository.findById(supplierID);
    if (!supplier) {
      throw new Error('Nhà cung cấp không tồn tại');
    }
    if (!supplier.isActive) {
      throw new Error(`Nhà cung cấp "${supplier.supplierName}" đang không hoạt động. Vui lòng chọn nhà cung cấp khác.`);
    }

    // Validate items against database
    const validationErrors = await this.validateParsedData(items);
    if (validationErrors.length > 0) {
      throw new Error(`Có ${validationErrors.length} lỗi trong dữ liệu. Vui lòng kiểm tra lại`);
    }

    // Calculate total amount (with VAT)
    const totalAmount = items.reduce((sum, item) => sum + item.totalAmount, 0);

    // Start transaction
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Create purchase order
      const purchaseOrder = await purchaseOrderRepository.create({
        supplierID,
        orderDate: new Date(),
        status: status || 'pending',
        totalAmount,
        notes: notes || '',
        importedFileName: importedFileName || '',
        createdByUserID,
        depositAmount: depositAmount || 0,
        paidAmount: paidAmount || 0,
        remainingAmount: remainingAmount || totalAmount,
        paymentStatus: paymentStatus || 'pending',
      });

      // Get products map for product_id lookup
      const products = await productRepository.findAll({ limit: 10000 });
      const productMap = new Map(
        products.map((p) => [p.product_id, p])
      );

      // Create details
      const detailsData: CreateDetailData[] = items.map((item) => {
        const productId = this.parseProductId(item.productCode);
        const product = productMap.get(productId!);
        
        if (!product) {
          throw new Error(`Sản phẩm ${item.productCode} không tồn tại`);
        }
        
        return {
          purchaseOrderID: purchaseOrder.purchaseOrderID,
          productID: product.product_id,
          variantSize: item.size,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          vatRate: item.vatRate, // Pass VAT rate (10%)
          rowIndex: item.rowIndex,
        };
      });

      await purchaseOrderDetailRepository.createMany(detailsData);

      // Create payment record if there's a deposit amount
      if (depositAmount && depositAmount > 0) {
        const Payment = (await import('@/server/models/payment.model')).default;
        await Payment.create({
          paymentType: 'purchase',
          orderId: purchaseOrder.purchaseOrderID,
          amount: depositAmount,
          paymentMethod: 'bank_transfer',
          paymentDate: new Date(),
          notes: `Thanh toán đặt cọc - Đơn nhập ${purchaseOrder.purchaseOrderID}`,
          createdByUserID,
        });
      }

      // Commit transaction
      await session.commitTransaction();

      return purchaseOrder;
    } catch (error) {
      // Rollback transaction
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  /**
   * Get all purchase orders with filters
   */
  async getAllPurchaseOrders(
    page: number = 1,
    limit: number = 50,
    filters?: {
      supplierID?: number;
      status?: PurchaseOrderStatus;
      startDate?: Date;
      endDate?: Date;
    }
  ) {
    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      purchaseOrderRepository.findAll({ skip, limit, ...filters }),
      purchaseOrderRepository.count(filters),
    ]);

    // Get suppliers for all orders
    const supplierIDs = [...new Set(orders.map((o) => o.supplierID))];
    const suppliers = await Promise.all(
      supplierIDs.map((id) => supplierRepository.findById(id))
    );
    const supplierMap = new Map(suppliers.filter(Boolean).map((s) => [s!.supplierID, s]));

    // Enrich orders with supplier info
    const enrichedOrders = orders.map((order) => ({
      ...order,
      supplier: supplierMap.get(order.supplierID),
    }));

    return {
      data: enrichedOrders,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get purchase order by ID with details
   */
  async getPurchaseOrderById(id: number) {
    const order = await purchaseOrderRepository.findById(id);
    
    if (!order) {
      throw new Error('Đơn nhập không tồn tại');
    }

    // Get details
    const details = await purchaseOrderDetailRepository.findByPurchaseOrderId(id);

    // Get supplier
    const supplier = await supplierRepository.findById(order.supplierID);

    // Get products for details
    const productIDs = [...new Set(details.map((d) => d.productID))];
    const products = await Promise.all(
      productIDs.map((id) => productRepository.findById(id))
    );
    const productMap = new Map(products.filter(Boolean).map((p) => [p!.product_id, p]));

    // Enrich details with product info
    const enrichedDetails = details.map((detail) => ({
      ...detail,
      product: productMap.get(detail.productID),
    }));

    return {
      ...order,
      supplier,
      details: enrichedDetails,
    };
  }

  /**
   * Approve purchase order and update stock
   */
  async approvePurchaseOrder(id: number): Promise<void> {
    const order = await purchaseOrderRepository.findById(id);
    
    if (!order) {
      throw new Error('Đơn nhập không tồn tại');
    }

    if (order.status !== 'pending') {
      throw new Error('Chỉ có thể duyệt đơn nhập đang chờ');
    }

    // Get details
    const details = await purchaseOrderDetailRepository.findByPurchaseOrderId(id);

    // Start transaction
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Import inventory transaction service
      const { inventoryTransactionService } = await import('@/server/services/inventory/inventory-transaction.service');

      // Update stock for each detail
      for (const detail of details) {
        // Find existing variant or create new
        const existing = await productVariantRepository.findByProductIdAndSize(
          detail.productID,
          detail.variantSize
        );

        if (existing) {
          // Create inventory transaction before updating stock
          await inventoryTransactionService.createTransaction({
            variant_id: existing.variant_id,
            product_id: detail.productID,
            size: detail.variantSize,
            type: 'PURCHASE_IN',
            quantity_change: detail.quantity,
            reference_type: 'PURCHASE_ORDER',
            reference_id: id,
            reference_code: order.orderCode,
            notes: `Nhập hàng từ nhà cung cấp`,
          });

          // Update existing variant - increase stock
          await productVariantRepository.update(existing.variant_id, {
            quantity_in_stock: existing.quantity_in_stock + detail.quantity,
          });
        } else {
          // Create new variant
          const newVariant = await productVariantRepository.create({
            product_id: detail.productID,
            size: detail.variantSize,
            quantity_in_stock: detail.quantity,
            sku: `P${detail.productID}-${detail.variantSize}`,
          });

          // Create inventory transaction for new variant
          await inventoryTransactionService.createTransaction({
            variant_id: newVariant.variant_id,
            product_id: detail.productID,
            size: detail.variantSize,
            type: 'PURCHASE_IN',
            quantity_change: detail.quantity,
            reference_type: 'PURCHASE_ORDER',
            reference_id: id,
            reference_code: order.orderCode,
            notes: `Nhập hàng từ nhà cung cấp (variant mới)`,
          });
        }
      }

      // Update order status
      await purchaseOrderRepository.updateStatus(id, 'approved');

      // Commit transaction
      await session.commitTransaction();
    } catch (error) {
      // Rollback transaction
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  /**
   * Cancel purchase order
   */
  async cancelPurchaseOrder(id: number): Promise<void> {
    const order = await purchaseOrderRepository.findById(id);
    
    if (!order) {
      throw new Error('Đơn nhập không tồn tại');
    }

    if (order.status === 'approved' || order.status === 'received') {
      throw new Error('Không thể hủy đơn nhập đã duyệt hoặc đã nhận');
    }

    await purchaseOrderRepository.updateStatus(id, 'cancelled');
  }

  /**
   * Delete purchase order
   */
  async deletePurchaseOrder(id: number): Promise<void> {
    const order = await purchaseOrderRepository.findById(id);
    
    if (!order) {
      throw new Error('Đơn nhập không tồn tại');
    }

    if (order.status !== 'draft' && order.status !== 'cancelled') {
      throw new Error('Chỉ có thể xóa đơn nhập nháp hoặc đã hủy');
    }

    // Delete details first
    await purchaseOrderDetailRepository.deleteByPurchaseOrderId(id);

    // Delete order
    await purchaseOrderRepository.delete(id);
  }
}

export const purchaseOrderService = new PurchaseOrderService();
