import React, { useState } from 'react';
import { useData } from '../context/DataContext';
import { Card, Button, Modal, Input } from '../components/UI';
import { FileText, Phone, Calendar, DollarSign, UserPlus, Edit, Trash2, Printer } from 'lucide-react';
import { Customer } from '../types';

const Customers: React.FC = () => {
  const { customers, invoices, settings, addCustomer, updateCustomer, deleteCustomer } = useData();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [formData, setFormData] = useState({ name: '', phone: '' });

  const openAdd = () => {
      setEditingCustomer(null);
      setFormData({ name: '', phone: '' });
      setIsModalOpen(true);
  };

  const openEdit = (c: Customer) => {
      setEditingCustomer(c);
      setFormData({ name: c.name, phone: c.phone });
      setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
      if(confirm('هل أنت متأكد من حذف هذا العميل؟ سيتم الاحتفاظ بالفواتير السابقة ولكن ستحذف بيانات العميل.')) {
          deleteCustomer(id);
      }
  };

  const handleSubmit = () => {
      if (formData.name && formData.phone) {
          if (editingCustomer) {
              updateCustomer({
                  ...editingCustomer,
                  name: formData.name,
                  phone: formData.phone
              });
          } else {
              addCustomer({
                  id: crypto.randomUUID(),
                  name: formData.name,
                  phone: formData.phone,
                  totalPurchases: 0,
                  lastPurchaseDate: new Date().toISOString()
              });
          }
          closeModal();
      }
  };

  const closeModal = () => {
      setIsModalOpen(false);
      setEditingCustomer(null);
  };

  const handlePrint = () => {
      const printArea = document.getElementById('report-print-area');
      if (!printArea) return;

      const rows = customers.map(c => `
        <tr>
            <td>${c.name}</td>
            <td>${c.phone}</td>
            <td>${new Date(c.lastPurchaseDate).toLocaleDateString()}</td>
            <td>${c.totalPurchases.toFixed(2)}</td>
        </tr>
      `).join('');

      printArea.innerHTML = `
        <div class="report-header">
            ${settings.logo ? `<img src="${settings.logo}" style="height: 60px; margin-bottom: 10px;" />` : ''}
            <h1>${settings.name}</h1>
            <h2>قائمة العملاء</h2>
            <p>${new Date().toLocaleString()}</p>
        </div>
        <table class="report-table">
            <thead>
                <tr>
                    <th>اسم العميل</th>
                    <th>الهاتف</th>
                    <th>آخر شراء</th>
                    <th>الإجمالي (${settings.currency})</th>
                </tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>
        <div class="report-footer">
            <p>Developed by Alzoz OS</p>
        </div>
      `;
      window.print();
      setTimeout(() => { printArea.innerHTML = ''; }, 1000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
        <div className="mb-4 sm:mb-0">
            <h1 className="text-2xl font-bold text-gray-800 mb-1">قائمة العملاء</h1>
            <p className="text-gray-500 text-sm">سجل العملاء والفواتير المرتبطة بهم</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
            <Button onClick={handlePrint} variant="secondary" className="flex-1 sm:flex-none">
                <Printer size={18} /> طباعة القائمة
            </Button>
            <Button onClick={openAdd} className="bg-emerald-600 hover:bg-emerald-700 flex-1 sm:flex-none">
                <UserPlus size={18} /> عميل جديد
            </Button>
        </div>
      </div>

      <div className="grid gap-6 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
        {customers.map(c => {
            const customerInvoices = invoices.filter(inv => inv.customerPhone === c.phone && !inv.isRefunded);
            
            return (
                <Card key={c.id} className="relative group hover:shadow-md transition-all border-r-4 border-r-emerald-500 bg-white">
                     <div className="absolute top-4 left-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => openEdit(c)} className="p-2 bg-gray-100 text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"><Edit size={16}/></button>
                        <button onClick={() => handleDelete(c.id)} className="p-2 bg-gray-100 text-red-600 rounded-lg hover:bg-red-50 transition-colors"><Trash2 size={16}/></button>
                    </div>

                    <div className="flex flex-col gap-4">
                        {/* Customer Info */}
                        <div className="flex-1">
                            <h3 className="text-xl font-black text-gray-800 mb-2">{c.name}</h3>
                            <div className="flex items-center gap-2 text-gray-600 mb-1">
                                <Phone size={16} className="text-emerald-600" />
                                <span className="font-bold font-mono text-lg">{c.phone}</span>
                            </div>
                            <div className="flex items-center gap-2 text-gray-500 text-sm">
                                <Calendar size={16} />
                                <span>آخر شراء: {new Date(c.lastPurchaseDate).toLocaleDateString('ar-EG')}</span>
                            </div>
                            <div className="mt-3 inline-flex items-center gap-2 bg-emerald-50 px-3 py-1 rounded-lg border border-emerald-100 w-full">
                                <DollarSign size={16} className="text-emerald-600" />
                                <span className="text-sm font-bold text-emerald-800">إجمالي المشتريات: {c.totalPurchases.toFixed(2)} {settings.currency}</span>
                            </div>
                        </div>

                        {/* Invoices List */}
                        <div className="bg-gray-50 rounded-xl p-3 border border-gray-200">
                            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1">
                                <FileText size={14} /> آخر الفواتير
                            </h4>
                            <div className="flex flex-wrap gap-2">
                                {customerInvoices.length > 0 ? (
                                    customerInvoices.slice(0, 3).map(inv => (
                                        <div key={inv.id} className="bg-white px-2 py-1 rounded border border-gray-300 shadow-sm flex flex-col items-center min-w-[80px]">
                                            <span className="text-[10px] font-black text-gray-800 font-mono">{inv.invoiceNumber}</span>
                                            <span className="text-[9px] text-emerald-600 font-bold">{inv.total}</span>
                                        </div>
                                    ))
                                ) : (
                                    <span className="text-xs text-gray-400 italic">لا توجد فواتير نشطة</span>
                                )}
                                {customerInvoices.length > 3 && <span className="text-xs text-gray-400 self-center">+{customerInvoices.length - 3}</span>}
                            </div>
                        </div>
                    </div>
                </Card>
            );
        })}
        {customers.length === 0 && (
            <div className="col-span-full text-center py-10 text-gray-500 bg-white rounded-xl shadow-sm border border-gray-200">
                لا يوجد عملاء مسجلين حتى الآن
            </div>
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={closeModal} title={editingCustomer ? "تعديل بيانات عميل" : "تسجيل عميل جديد"}>
        <div className="space-y-6">
            <Input label="اسم العميل" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="الاسم" />
            <Input label="رقم الهاتف" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} placeholder="رقم الهاتف" />
             <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
                <Button variant="secondary" onClick={closeModal}>إلغاء</Button>
                <Button onClick={handleSubmit} className="bg-emerald-600 hover:bg-emerald-700">{editingCustomer ? 'حفظ التعديلات' : 'إضافة العميل'}</Button>
            </div>
        </div>
      </Modal>
    </div>
  );
};

export default Customers;