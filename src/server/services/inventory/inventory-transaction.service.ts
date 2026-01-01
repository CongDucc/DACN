import { InventoryTransaction } from '../../models/inventory-transaction.model';
import { ProductVariant } from '../../models/product-variant.model';

interface CreateTransactionData {
  variant_id: number;
  product_id: number;
  size: string;
  type: 'PURCHASE_IN' | 'SALE_OUT' | 'ADJUSTMENT' | 'RETURN_IN' | 'DAMAGE_OUT' | 'CHECK_ADJUST';
  quantity_change: number;
  reference_type?: 'PURCHASE_ORDER' | 'SALES_ORDER' | 'INVENTORY_CHECK' | 'MANUAL';
  reference_id?: number;
  reference_code?: string;
  notes?: string;
  created_by?: number;
}

export class InventoryTransactionService {
  /**
   * Tạo giao dịch thay đổi tồn kho
   */
  async createTransaction(data: CreateTransactionData) {
    try {
      // Lấy số lượng hiện tại
      const variant = await ProductVariant.findOne({ variant_id: data.variant_id });
      if (!variant) {
        throw new Error(`Không tìm thấy variant ${data.variant_id}`);
      }

      const quantity_before = variant.quantity_in_stock;
      const quantity_after = quantity_before + data.quantity_change;

      // Tạo transaction
      const transaction = await InventoryTransaction.create({
        variant_id: data.variant_id,
        product_id: data.product_id,
        size: data.size,
        type: data.type,
        quantity_change: data.quantity_change,
        quantity_before,
        quantity_after,
        reference_type: data.reference_type,
        reference_id: data.reference_id,
        reference_code: data.reference_code,
        notes: data.notes,
        created_by: data.created_by,
      });

      return transaction;
    } catch (error) {
      console.error('Error creating inventory transaction:', error);
      throw error;
    }
  }

  /**
   * Lấy lịch sử thay đổi của một variant
   */
  async getVariantHistory(variant_id: number, limit = 50) {
    try {
      const transactions = await InventoryTransaction.find({ variant_id })
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();
      
      return transactions;
    } catch (error) {
      console.error('Error fetching variant history:', error);
      throw error;
    }
  }

  /**
   * Lấy lịch sử thay đổi của tất cả variants của một sản phẩm
   */
  async getProductHistory(product_id: number, limit = 100) {
    try {
      const transactions = await InventoryTransaction.find({ product_id })
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();
      
      return transactions;
    } catch (error) {
      console.error('Error fetching product history:', error);
      throw error;
    }
  }

  /**
   * Lấy thống kê thay đổi tồn kho
   */
  async getInventoryStats(product_id: number, startDate?: Date, endDate?: Date) {
    try {
      const matchStage: any = { product_id };
      
      if (startDate || endDate) {
        matchStage.createdAt = {};
        if (startDate) matchStage.createdAt.$gte = startDate;
        if (endDate) matchStage.createdAt.$lte = endDate;
      }

      const stats = await InventoryTransaction.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: '$type',
            total_quantity: { $sum: '$quantity_change' },
            count: { $sum: 1 },
          },
        },
      ]);

      return stats;
    } catch (error) {
      console.error('Error fetching inventory stats:', error);
      throw error;
    }
  }
}

export const inventoryTransactionService = new InventoryTransactionService();
