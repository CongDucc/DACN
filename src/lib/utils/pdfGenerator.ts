interface InvoiceItem {
  name: string;
  unit: string;
  quantity: number;
  price: number;
  total: number;
}

interface InvoiceData {
  orderCode: string;
  orderDate: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  status: string;
  seller: string;
  items: InvoiceItem[];
  subtotal: number;
  vat: number;
  totalPaid: number;
  totalAmount: number;
  remaining: number;
}

interface CompanyInfo {
  name: string;
  address: string;
  phone: string;
  email: string;
  website: string;
}

interface PDFResult {
  blob: Blob;
  fileName: string;
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('vi-VN', { 
    style: 'currency', 
    currency: 'VND',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
}

function createInvoiceHTML(invoiceData: InvoiceData, companyInfo: CompanyInfo): string {
  const statusColor = invoiceData.status.includes('thanh toán') || invoiceData.status.includes('paid') 
    ? '#16a34a' 
    : invoiceData.status.includes('Chưa') || invoiceData.status.includes('pending')
    ? '#ef4444'
    : '#eab308';

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          font-family: 'Arial', sans-serif;
          padding: 20px;
          color: #000;
          max-width: 100%;
        }
        .header {
          text-align: center;
          margin-bottom: 20px;
        }
        .company-name {
          font-size: 20px;
          font-weight: bold;
          color: #2563eb;
          margin-bottom: 8px;
        }
        .company-info {
          font-size: 11px;
          color: #666;
          line-height: 1.6;
        }
        .title {
          text-align: center;
          font-size: 22px;
          font-weight: bold;
          color: #2563eb;
          margin: 20px 0;
          padding-bottom: 10px;
          border-bottom: 2px solid #2563eb;
        }
        .info-section {
          display: flex;
          justify-content: space-between;
          margin-bottom: 20px;
          font-size: 11px;
        }
        .info-column {
          flex: 1;
        }
        .info-row {
          margin-bottom: 6px;
        }
        .info-label {
          font-weight: bold;
          display: inline-block;
          width: 110px;
        }
        
        table {
          width: 100%;
          border-collapse: collapse;
          margin: 20px 0;
          font-size: 11px;
          table-layout: fixed;
        }
        th {
          background-color: #2563eb;
          color: white;
          padding: 10px 5px;
          text-align: center;
          font-weight: bold;
        }
        td {
          padding: 8px 5px;
          border: 1px solid #ddd;
          word-wrap: break-word;
        }
        .text-center { text-align: center; }
        .text-right { text-align: right; white-space: nowrap; }
        .summary {
          margin-top: 30px;
          width: 100%;
        }
        .summary-row {
          padding: 10px 50px 10px 0;
          font-size: 13px;
          text-align: right;
          line-height: 2;
        }
        .summary-row .label {
          margin-right: 20px;
        }
        .summary-row .value {
          font-weight: bold;
          min-width: 150px;
          display: inline-block;
          text-align: right;
        }
        .summary-row.total {
          font-size: 14px;
          font-weight: bold;
          border-top: 2px solid #2563eb;
          border-bottom: 2px solid #2563eb;
          background-color: #f0f7ff;
          margin: 5px 0;
          padding: 10px 50px 10px 0;
          width: 100%;
        }
        .summary-row.total .label,
        .summary-row.total .value {
          color: #2563eb;
          font-weight: bold;
        }
        .summary-row.debt {
          margin-top: 10px;
        }
        .summary-row.debt .label,
        .summary-row.debt .value {
          color: #ef4444;
          font-weight: bold;
        }
        .footer {
          text-align: center;
          margin-top: 40px;
          font-size: 11px;
          color: #666;
          font-style: italic;
          line-height: 1.8;
          padding: 0 40px;
          white-space: normal;
          max-width: 100%;
        }
        .footer br {
          display: block;
          content: "";
          margin: 4px 0;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="company-name">${companyInfo.name}</div>
        <div class="company-info">
          ${companyInfo.address}<br>
          Điện thoại: ${companyInfo.phone} | Email: ${companyInfo.email}<br>
          Website: ${companyInfo.website}
        </div>
      </div>

      <div class="title">HÓA ĐƠN BÁN HÀNG</div>

      <div class="info-section">
        <div class="info-column">
          <div class="info-row">
            <span class="info-label">Mã đơn hàng:</span>
            <span>${invoiceData.orderCode}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Ngày bán:</span>
            <span>${invoiceData.orderDate}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Người bán:</span>
            <span>${invoiceData.seller}</span>
          </div>
        </div>
        <div class="info-column">
          <div class="info-row">
            <span class="info-label">Khách hàng:</span>
            <span>${invoiceData.customerName}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Số điện thoại:</span>
            <span>${invoiceData.customerPhone}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Địa chỉ:</span>
            <span>${invoiceData.customerAddress}</span>
          </div>
          
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th style="width: 40px;">STT</th>
            <th style="width: auto;">Sản phẩm</th>
            <th style="width: 70px;">Đơn vị</th>
            <th style="width: 40px;">SL</th>
            <th style="width: 110px;">Đơn giá</th>
            <th style="width: 130px;">Thành tiền</th>
          </tr>
        </thead>
        <tbody>
          ${invoiceData.items.map((item, index) => `
            <tr>
              <td class="text-center">${index + 1}</td>
              <td>${item.name}</td>
              <td class="text-center">${item.unit}</td>
              <td class="text-center">${item.quantity}</td>
              <td class="text-right">${formatCurrency(item.price)}</td>
              <td class="text-right"><strong>${formatCurrency(item.total)}</strong></td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="summary">
        <div class="summary-row">
          <span class="label">Tổng tiền hàng:</span>
          <span class="value">${formatCurrency(invoiceData.subtotal)}</span>
        </div>
        <div class="summary-row">
          <span class="label">VAT (10%):</span>
          <span class="value">${formatCurrency(invoiceData.vat)}</span>
        </div>
        <div class="summary-row total">
          <span class="label">Tổng thanh toán:</span>
          <span class="value">${formatCurrency(invoiceData.totalAmount)}</span>
        </div>
      </div>

      <div class="footer">
        Cảm ơn quý khách đã mua hàng!<br>
        Vui lòng kiểm tra kỹ hàng hóa trước khi rời khỏi cửa hàng
      </div>
    </body>
    </html>
  `;
}

export async function generateInvoicePDF(invoiceData: InvoiceData, companyInfo?: CompanyInfo): Promise<PDFResult> {
  // Dynamic import to ensure it only runs on client-side
  if (typeof window === 'undefined') {
    throw new Error('PDF generation only works in browser');
  }

  const html2pdf = (await import('html2pdf.js')).default;

  const company = companyInfo || {
    name: 'WMS - Quản lý kho hàng',
    address: '11 Thành thái, Phường Thành Thái, TPHCM',
    phone: '0909057565',
    email: 'WMScompany@gmail.com',
    website: 'wms.company.com',
  };

  const htmlContent = createInvoiceHTML(invoiceData, company);
  
  // Create temporary element
  const element = document.createElement('div');
  element.innerHTML = htmlContent;
  
  const opt = {
    margin: 10,
    filename: `HoaDon_${invoiceData.orderCode}_${Date.now()}.pdf`,
    image: { type: 'jpeg' as const, quality: 0.98 },
    html2canvas: { 
      scale: 2,
      useCORS: true,
      letterRendering: true
    },
    jsPDF: { 
      unit: 'mm', 
      format: 'a4', 
      orientation: 'portrait' as const
    }
  };

  try {
    const pdf = await html2pdf().set(opt).from(element).output('blob');
    const fileName = `HoaDon_${invoiceData.orderCode}_${Date.now()}.pdf`;
    
    return {
      blob: pdf as Blob,
      fileName: fileName
    };
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw new Error('Không thể tạo PDF');
  }
}

export function downloadPDF(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
