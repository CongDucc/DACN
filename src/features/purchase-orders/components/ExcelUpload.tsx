'use client';

import { useState, useRef, DragEvent } from 'react';
import * as XLSX from 'xlsx';

interface ExcelUploadProps {
  onFileSelect: (file: File) => void;
  isUploading?: boolean;
  disabled?: boolean;
}

export function ExcelUpload({
  onFileSelect,
  isUploading = false,
  disabled = false,
}: ExcelUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (disabled) return;

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (isExcelFile(file)) {
        onFileSelect(file);
      } else {
        alert('Vui lòng chọn file Excel (.xlsx, .xls)');
      }
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (isExcelFile(file)) {
        onFileSelect(file);
      } else {
        alert('Vui lòng chọn file Excel (.xlsx, .xls)');
      }
    }
  };

  const isExcelFile = (file: File): boolean => {
    const validTypes = [
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ];
    const validExtensions = ['.xlsx', '.xls'];
    return (
      validTypes.includes(file.type) ||
      validExtensions.some((ext) => file.name.toLowerCase().endsWith(ext))
    );
  };

  const handleClick = () => {
    if (!disabled) {
      fileInputRef.current?.click();
    }
  };

  const downloadTemplate = async () => {
    try {
      // Fetch danh sách sản phẩm từ API
      const response = await fetch('/api/products/export');
      const result = await response.json();
      const products = result.data || [];

      const wb = XLSX.utils.book_new();

      // ========== SHEET 1: PHIẾU NHẬP KHO CHUYÊN NGHIỆP ==========
      const today = new Date();
      const dateStr = today.toLocaleDateString('vi-VN');
      
      // Dữ liệu mẫu với 3 sản phẩm thật từ DB
      const sampleProducts = products.length > 0 
        ? products.slice(0, 3).map((p: any, idx: number) => {
            const row = 8 + idx; // Bắt đầu từ dòng 8
            return [
              idx + 1,                    // STT
              p.productCode,              // Mã SP
              p.productName,              // Tên SP
              idx === 0 ? '42' : idx === 1 ? '40' : '41', // Size
              10,                         // Số lượng
              2500000,                    // Đơn giá
              `=E${row}*F${row}`,        // Thành tiền = Qty × Price
              `=G${row}*0.1`,            // VAT 10%
              `=G${row}+H${row}`         // Tổng = Subtotal + VAT
            ];
          })
        : [
            [1, 'SP0001', 'Giày Nike Air Force 1', '42', 10, 2500000, '=E8*F8', '=G8*0.1', '=G8+H8'],
            [2, 'SP0002', 'Giày Adidas Superstar', '40', 5, 2200000, '=E9*F9', '=G9*0.1', '=G9+H9'],
            [3, 'SP0003', 'Giày Puma Suede Classic', '41', 8, 1800000, '=E10*F10', '=G10*0.1', '=G10+H10'],
          ];

      // Tạo 5 dòng trống với công thức
      const emptyRows = [4, 5, 6, 7, 8].map((idx) => {
        const row = 8 + sampleProducts.length + (idx - 4);
        return [
          idx, '', '', '', '', '',
          `=E${row}*F${row}`,
          `=G${row}*0.1`,
          `=G${row}+H${row}`
        ];
      });

      const totalRow = 8 + sampleProducts.length + emptyRows.length;

      const mainData = [
        // Header - Dòng 1-2
        ['PHIẾU NHẬP KHO - WAREHOUSE RECEIPT', '', '', '', '', '', '', '', ''],
        ['Warehouse Management System', '', '', '', '', '', '', '', ''],
        ['', '', '', '', '', '', '', '', ''],
        // Thông tin chung - Dòng 4
        ['Ngày tạo:', dateStr, '', 'Nhà cung cấp:', '[Điền tên NCC]', '', 'Người tạo:', '[Điền tên]', ''],
        ['', '', '', '', '', '', '', '', ''],
        // Header bảng - Dòng 6-7
        ['STT', 'Mã sản phẩm', 'Tên sản phẩm', 'Size', 'Số lượng', 'Đơn giá (VND)', 'Thành tiền (VND)', 'VAT 10%', 'Tổng tiền'],
        ['No.', 'Product Code', 'Product Name', 'Size', 'Qty', 'Unit Price', 'Subtotal', 'VAT Amount', 'Total'],
        // Dữ liệu - Từ dòng 8
        ...sampleProducts,
        ...emptyRows,
        ['', '', '', '', '', '', '', '', ''],
        // Tổng cộng
        ['', '', '', '', '', 'TỔNG CỘNG:', `=SUM(G8:G${totalRow-1})`, `=SUM(H8:H${totalRow-1})`, `=SUM(I8:I${totalRow-1})`],
        ['', '', '', '', '', '(SUBTOTAL)', '', '(VAT)', '(TOTAL)'],
        ['', '', '', '', '', '', '', '', ''],
        // Ghi chú
        ['GHI CHÚ (NOTES):', '', '', '', '', '', '', '', ''],
        ['', '', '', '', '', '', '', '', ''],
        ['', '', '', '', '', '', '', '', ''],
        ['', '', '', '', '', '', '', '', ''],
        // Chữ ký
        ['Người lập phiếu', '', '', 'Thủ kho', '', '', 'Giám đốc', '', ''],
        ['(Signature)', '', '', '(Warehouse keeper)', '', '', '(Director)', '', ''],
      ];

      const ws1 = XLSX.utils.aoa_to_sheet(mainData);

      // Thiết lập độ rộng cột
      ws1['!cols'] = [
        { wch: 5 },   // STT
        { wch: 13 },  // Mã SP
        { wch: 32 },  // Tên SP
        { wch: 8 },   // Size
        { wch: 10 },  // Số lượng
        { wch: 16 },  // Đơn giá
        { wch: 16 },  // Thành tiền
        { wch: 15 },  // VAT
        { wch: 16 },  // Tổng
      ];

      // Merge cells để tạo layout chuyên nghiệp
      ws1['!merges'] = [
        // Header
        { s: { r: 0, c: 0 }, e: { r: 0, c: 8 } }, // Title
        { s: { r: 1, c: 0 }, e: { r: 1, c: 8 } }, // Subtitle
        // Thông tin chung
        { s: { r: 3, c: 1 }, e: { r: 3, c: 2 } }, // Date value
        { s: { r: 3, c: 4 }, e: { r: 3, c: 5 } }, // Supplier value
        { s: { r: 3, c: 7 }, e: { r: 3, c: 8 } }, // Creator value
        // Ghi chú
        { s: { r: totalRow + 3, c: 0 }, e: { r: totalRow + 3, c: 4 } }, // Notes label
        { s: { r: totalRow + 4, c: 0 }, e: { r: totalRow + 6, c: 8 } }, // Notes area
        // Chữ ký
        { s: { r: totalRow + 7, c: 0 }, e: { r: totalRow + 7, c: 2 } }, // Sign 1
        { s: { r: totalRow + 7, c: 3 }, e: { r: totalRow + 7, c: 5 } }, // Sign 2
        { s: { r: totalRow + 7, c: 6 }, e: { r: totalRow + 7, c: 8 } }, // Sign 3
        { s: { r: totalRow + 8, c: 0 }, e: { r: totalRow + 8, c: 2 } }, // Sign label 1
        { s: { r: totalRow + 8, c: 3 }, e: { r: totalRow + 8, c: 5 } }, // Sign label 2
        { s: { r: totalRow + 8, c: 6 }, e: { r: totalRow + 8, c: 8 } }, // Sign label 3
      ];

      XLSX.utils.book_append_sheet(wb, ws1, 'Nhập hàng');

      // ========== SHEET 2: DANH SÁCH SẢN PHẨM ==========
      if (products.length > 0) {
        const productData = [
          ['DANH SÁCH SẢN PHẨM - PRODUCT LIST', '', '', '', ''],
          [`Tổng số sản phẩm: ${products.length} items`, '', '', '', ''],
          ['Cập nhật: ' + dateStr, '', '', '', ''],
          ['', '', '', '', ''],
          ['Mã SP', 'Tên sản phẩm', 'Giá bán lẻ', 'Danh mục', 'Ghi chú'],
          ['Code', 'Product Name', 'Retail Price', 'Category', 'Notes'],
          ...products.map((p: any) => [
            p.productCode || `SP${String(p.productId).padStart(4, '0')}`,
            p.productName,
            p.price || 0,
            p.categoryName || p.categoryId || 'N/A',
            `ID: ${p.productId} - ${p.brand || ''}`
          ])
        ];

        const ws2 = XLSX.utils.aoa_to_sheet(productData);

        ws2['!cols'] = [
          { wch: 13 },  // Mã SP
          { wch: 38 },  // Tên SP
          { wch: 16 },  // Giá
          { wch: 20 },  // Danh mục
          { wch: 25 },  // Ghi chú
        ];

        ws2['!merges'] = [
          { s: { r: 0, c: 0 }, e: { r: 0, c: 4 } }, // Title
        ];

        XLSX.utils.book_append_sheet(wb, ws2, 'Danh sách sản phẩm');
      }

      // ========== SHEET 3: HƯỚNG DẪN CHI TIẾT ==========
      const instructions = [
        ['🗂️ HƯỚNG DẪN SỬ DỤNG PHIẾU NHẬP KHO - USER GUIDE', '', '', ''],
        ['', '', '', ''],
        ['━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', '', '', ''],
        ['I. THÔNG TIN CHUNG (GENERAL INFORMATION)', '', '', ''],
        ['━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', '', '', ''],
        ['', '', '', ''],
        ['📋 Mục đích:', 'Phiếu này dùng để ghi nhận hàng hóa nhập từ nhà cung cấp vào kho', '', ''],
        ['🎯 Đối tượng:', 'Nhân viên kho, Quản lý mua hàng, Kế toán', '', ''],
        ['⏱️ Thời gian xử lý:', 'Trung bình 5-10 phút/phiếu', '', ''],
        ['', '', '', ''],
        ['━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', '', '', ''],
        ['II. HƯỚNG DẪN NHẬP LIỆU (DATA ENTRY GUIDE)', '', '', ''],
        ['━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', '', '', ''],
        ['', '', '', ''],
        ['A. THÔNG TIN CHUNG (General Info)', '', '', ''],
        ['   ▪ Ngày tạo: Đã tự động điền, có thể sửa nếu cần', '', ''],
        ['   ▪ Nhà cung cấp: Điền tên công ty cung cấp hàng', '', ''],
        ['   ▪ Người tạo: Điền tên nhân viên lập phiếu', '', ''],
        ['', '', '', ''],
        ['B. CHI TIẾT SẢN PHẨM (Product Details)', '', '', ''],
        ['', '', '', ''],
        ['   1️⃣ STT (No.): Số thứ tự tự động', '', ''],
        ['      → Không cần nhập', '', ''],
        ['', '', '', ''],
        ['   2️⃣ Mã sản phẩm (Product Code): ⚠️ BẮT BUỘC', '', ''],
        ['      → Nhập chính xác mã SP (VD: SP0001, SP0002)', '', ''],
        ['      → Xem danh sách ở sheet "Danh sách sản phẩm"', '', ''],
        ['      → Hỗ trợ: SP0001, 1, #1, NIKE001', '', ''],
        ['', '', '', ''],
        ['   3️⃣ Tên sản phẩm (Product Name): Tham khảo', '', ''],
        ['      → Nhập tên đầy đủ của sản phẩm', '', ''],
        ['      → Copy từ sheet "Danh sách sản phẩm" nếu cần', '', ''],
        ['', '', '', ''],
        ['   4️⃣ Size: ⚠️ BẮT BUỘC', '', ''],
        ['      → Nhập kích cỡ: 38, 39, 40, 41, 42, 43, 44, 45', '', ''],
        ['      → Size phải phù hợp với sản phẩm', '', ''],
        ['', '', '', ''],
        ['   5️⃣ Số lượng (Quantity): ⚠️ BẮT BUỘC', '', ''],
        ['      → Nhập số nguyên dương (VD: 10, 20, 50)', '', ''],
        ['      → Không được âm hoặc = 0', '', ''],
        ['', '', '', ''],
        ['   6️⃣ Đơn giá (Unit Price): ⚠️ BẮT BUỘC', '', ''],
        ['      → Giá nhập vào của sản phẩm (VND)', '', ''],
        ['      → VD: 2500000 (2,5 triệu đồng)', '', ''],
        ['      → Không cần dấu phẩy hoặc chấm', '', ''],
        ['', '', '', ''],
        ['   7️⃣ Thành tiền (Subtotal): ✅ TỰ ĐỘNG TÍNH', '', ''],
        ['      → Công thức: = Số lượng × Đơn giá', '', ''],
        ['      → ⚠️ KHÔNG SỬA hoặc XÓA công thức này', '', ''],
        ['', '', '', ''],
        ['   8️⃣ VAT 10%: ✅ TỰ ĐỘNG TÍNH', '', ''],
        ['      → Công thức: = Thành tiền × 10%', '', ''],
        ['      → ⚠️ KHÔNG SỬA hoặc XÓA công thức này', '', ''],
        ['', '', '', ''],
        ['   9️⃣ Tổng tiền (Total): ✅ TỰ ĐỘNG TÍNH', '', ''],
        ['      → Công thức: = Thành tiền + VAT', '', ''],
        ['      → ⚠️ KHÔNG SỬA hoặc XÓA công thức này', '', ''],
        ['', '', '', ''],
        ['━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', '', '', ''],
        ['III. CÔNG THỨC TÍNH TOÁN (CALCULATION FORMULAS)', '', '', ''],
        ['━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', '', '', ''],
        ['', '', '', ''],
        ['📊 Thành tiền = Số lượng × Đơn giá', '', ''],
        ['📊 VAT = Thành tiền × 10%', '', ''],
        ['📊 Tổng tiền = Thành tiền + VAT', '', ''],
        ['📊 TỔNG CỘNG = SUM(tất cả dòng)', '', ''],
        ['', '', '', ''],
        ['💡 VÍ DỤ TÍNH TOÁN:', '', '', ''],
        ['   Sản phẩm: Giày Nike Air Force 1', '', ''],
        ['   Size: 42', '', ''],
        ['   Số lượng: 10 đôi', '', ''],
        ['   Đơn giá: 2,500,000 VND', '', ''],
        ['   ───────────────────────────────', '', ''],
        ['   → Thành tiền: 25,000,000 VND', '', ''],
        ['   → VAT 10%: 2,500,000 VND', '', ''],
        ['   → Tổng tiền: 27,500,000 VND', '', ''],
        ['', '', '', ''],
        ['━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', '', '', ''],
        ['IV. LƯU Ý QUAN TRỌNG (IMPORTANT NOTES)', '', '', ''],
        ['━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', '', '', ''],
        ['', '', '', ''],
        ['⛔ CẤM TUYỆT ĐỐI:', '', '', ''],
        ['   ❌ Xóa hoặc sửa công thức trong cột Thành tiền, VAT, Tổng tiền', '', ''],
        ['   ❌ Xóa hoặc sửa dòng "TỔNG CỘNG"', '', ''],
        ['   ❌ Thêm cột mới vào giữa bảng', '', ''],
        ['   ❌ Đổi tên các sheet (Nhập hàng, Danh sách sản phẩm, Hướng dẫn)', '', ''],
        ['', '', '', ''],
        ['✅ NÊN LÀM:', '', '', ''],
        ['   ✔️ Kiểm tra kỹ mã sản phẩm trước khi nhập', '', ''],
        ['   ✔️ Copy mã SP từ sheet "Danh sách sản phẩm"', '', ''],
        ['   ✔️ Điền đầy đủ thông tin bắt buộc', '', ''],
        ['   ✔️ Kiểm tra số lượng và đơn giá > 0', '', ''],
        ['   ✔️ Lưu file trước khi upload', '', ''],
        ['', '', '', ''],
        ['⚠️ LƯU Ý KHÁC:', '', '', ''],
        ['   • Hệ thống tự động bỏ qua dòng "TỔNG CỘNG" khi import', '', ''],
        ['   • Hệ thống tự động bỏ qua dòng trống', '', ''],
        ['   • Mã sản phẩm không tồn tại sẽ báo lỗi', '', ''],
        ['   • Size không hợp lệ sẽ báo cảnh báo', '', ''],
        ['', '', '', ''],
        ['━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', '', '', ''],
        ['V. QUY TRÌNH XỬ LÝ (PROCESS FLOW)', '', '', ''],
        ['━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', '', '', ''],
        ['', '', '', ''],
        ['1️⃣ Tải file mẫu từ hệ thống', '', ''],
        ['   └─ Click "📥 Tải xuống file Excel mẫu"', '', ''],
        ['', '', '', ''],
        ['2️⃣ Điền thông tin chung', '', ''],
        ['   └─ Nhà cung cấp, Người tạo', '', ''],
        ['', '', '', ''],
        ['3️⃣ Nhập chi tiết sản phẩm', '', ''],
        ['   ├─ Tham khảo sheet "Danh sách sản phẩm"', '', ''],
        ['   ├─ Copy mã SP chính xác', '', ''],
        ['   └─ Điền Size, Số lượng, Đơn giá', '', ''],
        ['', '', '', ''],
        ['4️⃣ Kiểm tra công thức', '', ''],
        ['   ├─ Thành tiền tự động tính', '', ''],
        ['   ├─ VAT tự động tính', '', ''],
        ['   └─ Tổng cộng tự động tính', '', ''],
        ['', '', '', ''],
        ['5️⃣ Lưu file Excel', '', ''],
        ['   └─ Ctrl + S hoặc File → Save', '', ''],
        ['', '', '', ''],
        ['6️⃣ Upload lên hệ thống WMS', '', ''],
        ['   ├─ Kéo thả file vào vùng upload', '', ''],
        ['   └─ Hoặc click để chọn file', '', ''],
        ['', '', '', ''],
        ['7️⃣ Xem preview và kiểm tra', '', ''],
        ['   ├─ Hệ thống hiển thị dữ liệu đã đọc', '', ''],
        ['   ├─ Kiểm tra cảnh báo/lỗi nếu có', '', ''],
        ['   └─ Sửa file và upload lại nếu cần', '', ''],
        ['', '', '', ''],
        ['8️⃣ Xác nhận tạo phiếu', '', ''],
        ['   └─ Click "Xác nhận tạo đơn"', '', ''],
        ['', '', '', ''],
        ['9️⃣ Hoàn tất', '', ''],
        ['   ├─ Phiếu nhập được lưu vào hệ thống', '', ''],
        ['   ├─ Chờ duyệt để cập nhật tồn kho', '', ''],
        ['   └─ Có thể xem/in phiếu sau khi tạo', '', ''],
        ['', '', '', ''],
        ['━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', '', '', ''],
        ['VI. KHẮC PHỤC SỰ CỐ (TROUBLESHOOTING)', '', '', ''],
        ['━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', '', '', ''],
        ['', '', '', ''],
        ['❓ Vấn đề: "Mã sản phẩm không tồn tại"', '', ''],
        ['   💡 Giải pháp:', '', ''],
        ['      • Kiểm tra lại sheet "Danh sách sản phẩm"', '', ''],
        ['      • Copy chính xác mã SP (có phân biệt chữ hoa/thường)', '', ''],
        ['      • Liên hệ quản lý nếu sản phẩm mới chưa có trong hệ thống', '', ''],
        ['', '', '', ''],
        ['❓ Vấn đề: "Công thức bị lỗi"', '', ''],
        ['   💡 Giải pháp:', '', ''],
        ['      • Tải lại file mẫu mới', '', ''],
        ['      • KHÔNG copy/paste từ file khác', '', ''],
        ['      • Chỉ nhập dữ liệu, không sửa công thức', '', ''],
        ['', '', '', ''],
        ['❓ Vấn đề: "Upload file không thành công"', '', ''],
        ['   💡 Giải pháp:', '', ''],
        ['      • Kiểm tra file có đúng định dạng .xlsx không', '', ''],
        ['      • File không được quá 10MB', '', ''],
        ['      • Đóng file Excel trước khi upload', '', ''],
        ['      • Thử trình duyệt khác (Chrome, Edge)', '', ''],
        ['', '', '', ''],
        ['❓ Vấn đề: "Dữ liệu preview không đúng"', '', ''],
        ['   💡 Giải pháp:', '', ''],
        ['      • Kiểm tra không sửa tên các cột header', '', ''],
        ['      • Không thêm dòng trống giữa dữ liệu', '', ''],
        ['      • Kiểm tra định dạng số (không có chữ)', '', ''],
        ['', '', '', ''],
        ['━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', '', '', ''],
        ['VII. LIÊN HỆ HỖ TRỢ (SUPPORT CONTACT)', '', '', ''],
        ['━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', '', '', ''],
        ['', '', '', ''],
        ['📧 Email: support@wms.com', '', ''],
        ['📞 Hotline: 1900-xxxx (8:00 - 17:30, T2-T7)', '', ''],
        ['💬 Chat: Góc phải màn hình hệ thống', '', ''],
        ['🌐 Website: https://wms.com/help', '', ''],
        ['', '', '', ''],
        ['Phiên bản tài liệu: 2.0', '', ''],
        ['Cập nhật: ' + dateStr, '', ''],
        ['', '', '', ''],
        ['━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', '', '', ''],
        ['✅ END OF GUIDE - Chúc bạn làm việc hiệu quả!', '', '', ''],
        ['━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', '', '', ''],
      ];

      const ws3 = XLSX.utils.aoa_to_sheet(instructions);
      ws3['!cols'] = [{ wch: 85 }, { wch: 15 }, { wch: 15 }, { wch: 15 }];
      
      // Merge title
      ws3['!merges'] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: 3 } },
      ];

      XLSX.utils.book_append_sheet(wb, ws3, 'Hướng dẫn');

      // ========== DOWNLOAD FILE ==========
      const fileName = `PhieuNhapKho_${dateStr.replace(/\//g, '-')}_${Date.now()}.xlsx`;
      XLSX.writeFile(wb, fileName);

      // Hiển thị thông báo thành công
      alert(
        `✅ Tải file mẫu thành công!\n\n` +
        `📄 Tên file: ${fileName}\n\n` +
        `📚 File gồm 3 sheet:\n` +
        `   1. Nhập hàng - Form nhập liệu với công thức tự động\n` +
        `   2. Danh sách sản phẩm - ${products.length} sản phẩm có sẵn\n` +
        `   3. Hướng dẫn - Hướng dẫn chi tiết từng bước\n\n` +
        `💡 Vui lòng đọc sheet "Hướng dẫn" trước khi sử dụng!`
      );
    } catch (error) {
      console.error('Error creating template:', error);
      alert('❌ Không thể tạo file mẫu. Vui lòng thử lại hoặc liên hệ hỗ trợ.');
    }
  };

  return (
    <div className="space-y-4">
      <div
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleClick}
        className={`
          relative border-2 border-dashed rounded-lg p-8 text-center cursor-pointer
          transition-all duration-200
          ${
            isDragging
              ? 'border-blue-500 bg-blue-50'
              : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
          }
          ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
        `}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls"
          onChange={handleFileInput}
          className="hidden"
          disabled={disabled}
        />

        <div className="space-y-3">
          {isUploading ? (
            <>
              <div className="mx-auto w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-lg font-medium text-gray-700">Đang xử lý file...</p>
            </>
          ) : (
            <>
              <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                <svg
                  className="w-8 h-8 text-blue-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                  />
                </svg>
              </div>
              <div>
                <p className="text-lg font-medium text-gray-700">
                  Kéo thả file Excel vào đây
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  hoặc click để chọn file
                </p>
              </div>
              <p className="text-xs text-gray-400">
                Hỗ trợ file .xlsx, .xls (tối đa 10MB)
              </p>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center justify-center">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            downloadTemplate();
          }}
          className="text-sm text-blue-600 hover:text-blue-700 font-medium hover:underline"
          disabled={disabled}
        >
           Tải xuống file Excel mẫu
        </button>
      </div>
    </div>
  );
}
