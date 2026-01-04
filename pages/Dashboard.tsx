import React from 'react';
import { useData } from '../context/DataContext';
import { Card, Button } from '../components/UI';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { DollarSign, ShoppingBag, Users, AlertTriangle, Printer, FileText, ClipboardList } from 'lucide-react';

const StatCard = ({ title, value, icon: Icon, color, bg }: any) => (
  <Card className="flex items-center gap-4 border-l-4" style={{ borderLeftColor: color }}>
    <div className={`p-4 rounded-full ${bg} text-white shadow-md`}>
      <Icon size={24} />
    </div>
    <div>
      <p className="text-gray-500 text-sm font-bold">{title}</p>
      <h3 className="text-2xl font-black text-gray-800">{value}</h3>
    </div>
  </Card>
);

const Dashboard: React.FC = () => {
  const { invoices, products, customers, settings } = useData();

  const totalSales = invoices.filter(i => !i.isRefunded).reduce((sum, inv) => sum + inv.total, 0);
  const totalInvoices = invoices.filter(i => !i.isRefunded).length;
  const lowStockCount = products.filter(p => p.quantity <= p.lowStockThreshold).length;
  
  // Data for charts
  const salesByDate = invoices.reduce((acc: any, inv) => {
    const date = new Date(inv.date).toLocaleDateString('en-GB');
    if (!inv.isRefunded) {
        acc[date] = (acc[date] || 0) + inv.total;
    }
    return acc;
  }, {});
  
  const chartData = Object.keys(salesByDate).map(date => ({
    date,
    sales: salesByDate[date]
  })).slice(-7); // Last 7 days

  // --- Printing Reports Logic ---
  const printReport = (title: string, content: string) => {
      const printArea = document.getElementById('report-print-area');
      if (printArea) {
          printArea.innerHTML = `
            <div class="report-header">
                ${settings.logo ? `<img src="${settings.logo}" style="height: 60px; margin-bottom: 10px;" />` : ''}
                <h1>${settings.name}</h1>
                <h2>${title}</h2>
                <p>تاريخ التقرير: ${new Date().toLocaleString()}</p>
            </div>
            ${content}
            <div class="report-footer">
                <p>تم استخراج التقرير من نظام: Alzoz-POS Developed by Alzoz OS</p>
            </div>
          `;
          window.print();
          // Clear after print dialog closes (timeout is a simple way, though not perfect)
          setTimeout(() => { printArea.innerHTML = ''; }, 1000);
      }
  };

  const handlePrintSales = () => {
      const rows = invoices.filter(i => !i.isRefunded).map(inv => `
        <tr>
            <td>${inv.invoiceNumber}</td>
            <td>${new Date(inv.date).toLocaleDateString()}</td>
            <td>${inv.customerName}</td>
            <td>${inv.employeeName}</td>
            <td>${inv.total.toFixed(2)}</td>
        </tr>
      `).join('');

      const table = `
        <table class="report-table">
            <thead>
                <tr>
                    <th>رقم الفاتورة</th>
                    <th>التاريخ</th>
                    <th>العميل</th>
                    <th>الموظف</th>
                    <th>الإجمالي (${settings.currency})</th>
                </tr>
            </thead>
            <tbody>${rows}</tbody>
            <tfoot>
                <tr>
                    <td colspan="4" style="text-align:left; font-weight:bold;">الإجمالي الكلي</td>
                    <td style="font-weight:bold;">${totalSales.toFixed(2)}</td>
                </tr>
            </tfoot>
        </table>
      `;
      printReport('تقرير المبيعات الشامل', table);
  };

  const handlePrintInventory = () => {
      const rows = products.map(p => `
        <tr>
            <td>${p.code}</td>
            <td>${p.name}</td>
            <td>${p.purchasePrice}</td>
            <td>${p.salePrice}</td>
            <td>${p.quantity}</td>
            <td>${(p.quantity * p.purchasePrice).toFixed(2)}</td>
        </tr>
      `).join('');
      
      const totalValue = products.reduce((acc, p) => acc + (p.quantity * p.purchasePrice), 0);

      const table = `
        <table class="report-table">
            <thead>
                <tr>
                    <th>الكود</th>
                    <th>المنتج</th>
                    <th>سعر الشراء</th>
                    <th>سعر البيع</th>
                    <th>الكمية الحالية</th>
                    <th>قيمة المخزون</th>
                </tr>
            </thead>
            <tbody>${rows}</tbody>
            <tfoot>
                <tr>
                    <td colspan="5" style="text-align:left; font-weight:bold;">إجمالي قيمة المخزون (شراء)</td>
                    <td style="font-weight:bold;">${totalValue.toFixed(2)}</td>
                </tr>
            </tfoot>
        </table>
      `;
      printReport('تقرير جرد المخزون والمنتجات', table);
  };

  const handlePrintCustomers = () => {
      const rows = customers.map(c => `
        <tr>
            <td>${c.name}</td>
            <td>${c.phone}</td>
            <td>${new Date(c.lastPurchaseDate).toLocaleDateString()}</td>
            <td>${c.totalPurchases.toFixed(2)}</td>
        </tr>
      `).join('');

      const table = `
        <table class="report-table">
            <thead>
                <tr>
                    <th>اسم العميل</th>
                    <th>رقم الهاتف</th>
                    <th>آخر شراء</th>
                    <th>إجمالي المشتريات (${settings.currency})</th>
                </tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>
      `;
      printReport('تقرير بيانات العملاء', table);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h1 className="text-2xl font-bold text-gray-800">لوحة التحكم والتقارير</h1>
        <div className="flex flex-wrap gap-2">
            <Button onClick={handlePrintSales} className="text-sm px-4 py-2 bg-blue-600 hover:bg-blue-700 shadow-blue-200">
                <FileText size={16} /> تقرير المبيعات
            </Button>
            <Button onClick={handlePrintInventory} className="text-sm px-4 py-2 bg-orange-600 hover:bg-orange-700 shadow-orange-200">
                <ClipboardList size={16} /> جرد المخزون
            </Button>
            <Button onClick={handlePrintCustomers} className="text-sm px-4 py-2 bg-purple-600 hover:bg-purple-700 shadow-purple-200">
                <Users size={16} /> تقرير العملاء
            </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="إجمالي المبيعات" value={`${totalSales.toFixed(2)} ${settings.currency}`} icon={DollarSign} color="#059669" bg="bg-emerald-600" />
        <StatCard title="عدد الفواتير" value={totalInvoices} icon={ShoppingBag} color="#2563eb" bg="bg-blue-600" />
        <StatCard title="إجمالي العملاء" value={customers.length} icon={Users} color="#7c3aed" bg="bg-purple-600" />
        <StatCard title="نواقص المخزون" value={lowStockCount} icon={AlertTriangle} color="#dc2626" bg="bg-red-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="تحليل المبيعات اليومية">
            <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis dataKey="date" stroke="#6b7280" />
                        <YAxis stroke="#6b7280" />
                        <Tooltip 
                            contentStyle={{ backgroundColor: '#fff', borderColor: '#e5e7eb', color: '#1f2937', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                            itemStyle={{ color: '#059669' }}
                        />
                        <Legend />
                        <Bar dataKey="sales" name="المبيعات" fill="#059669" radius={[4, 4, 0, 0]} />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </Card>

        <Card title="أحدث العمليات">
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-right">
                    <thead className="bg-gray-50 text-gray-700">
                        <tr>
                            <th className="p-3 border-b">رقم الفاتورة</th>
                            <th className="p-3 border-b">المبلغ</th>
                            <th className="p-3 border-b">التاريخ</th>
                        </tr>
                    </thead>
                    <tbody className="text-gray-600">
                        {invoices.slice(0, 5).map(inv => (
                            <tr key={inv.id} className="border-b border-gray-100 hover:bg-gray-50">
                                <td className="p-3 text-gray-800 font-bold">{inv.invoiceNumber}</td>
                                <td className="p-3 font-bold text-emerald-600">{inv.total}</td>
                                <td className="p-3 text-gray-500">{new Date(inv.date).toLocaleDateString()}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;