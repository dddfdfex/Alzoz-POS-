import React, { useState } from 'react';
import { useData } from '../context/DataContext';
import { Card, Button, Input, Modal } from '../components/UI';
import { UserRole, User } from '../types';
import { UserPlus, Edit, Trash2, Key } from 'lucide-react';

const Employees: React.FC = () => {
  const { users, addUser, updateUser, deleteUser } = useData();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  
  const [formData, setFormData] = useState({ name: '', code: '' });

  const employees = users.filter(u => u.role === UserRole.EMPLOYEE);

  const handleSubmit = () => {
    if (formData.name && formData.code) {
        if (editingUser) {
            updateUser({
                ...editingUser,
                name: formData.name,
                code: formData.code
            });
        } else {
            addUser({
                id: crypto.randomUUID(),
                name: formData.name,
                code: formData.code,
                role: UserRole.EMPLOYEE
            });
        }
        closeModal();
    }
  };

  const openAdd = () => {
      setEditingUser(null);
      setFormData({ name: '', code: '' });
      setIsModalOpen(true);
  };

  const openEdit = (user: User) => {
      setEditingUser(user);
      setFormData({ name: user.name, code: user.code || '' });
      setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
      if(confirm('هل أنت متأكد من حذف هذا الموظف؟')) {
          deleteUser(id);
      }
  };

  const closeModal = () => {
      setIsModalOpen(false);
      setEditingUser(null);
  };

  return (
    <div className="space-y-6">
       <div className="flex justify-between items-center bg-slate-800 p-6 rounded-2xl shadow-lg border border-slate-700">
        <div>
            <h1 className="text-2xl font-bold text-white mb-1">إدارة الموظفين</h1>
            <p className="text-slate-400 text-sm">إضافة وتعديل بيانات الكاشير وموظفي المبيعات</p>
        </div>
        <Button onClick={openAdd} className="bg-emerald-600 hover:bg-emerald-500 shadow-emerald-900/40">
            <UserPlus size={18} /> إضافة موظف
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {employees.map(u => (
            <Card key={u.id} className="relative group hover:shadow-2xl transition-all duration-300 border-t-4 border-t-emerald-500 bg-slate-800">
                <div className="absolute top-4 left-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openEdit(u)} className="p-2 bg-slate-700 text-blue-400 rounded-lg hover:bg-blue-900/30 transition-colors"><Edit size={16}/></button>
                    <button onClick={() => handleDelete(u.id)} className="p-2 bg-slate-700 text-red-400 rounded-lg hover:bg-red-900/30 transition-colors"><Trash2 size={16}/></button>
                </div>
                
                <div className="flex items-center gap-4 mb-4">
                    <div className="w-14 h-14 rounded-2xl bg-slate-700 flex items-center justify-center text-emerald-500 font-black text-2xl shadow-inner">
                        {u.name[0]}
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-white">{u.name}</h3>
                        <p className="text-xs text-slate-400 font-bold bg-slate-900 px-2 py-0.5 rounded inline-block mt-1">كاشير / مبيعات</p>
                    </div>
                </div>
                
                <div className="bg-slate-900/50 p-3 rounded-xl border border-slate-700 flex justify-between items-center">
                    <div className="flex items-center gap-2 text-slate-400 text-sm font-bold">
                        <Key size={16} />
                        كود الدخول
                    </div>
                    <div className="font-mono text-xl font-black text-white tracking-widest">{u.code}</div>
                </div>
            </Card>
        ))}
        {employees.length === 0 && (
            <div className="col-span-full py-12 text-center text-slate-500 bg-slate-800 rounded-2xl border border-slate-700 border-dashed">
                لا يوجد موظفين مسجلين حالياً
            </div>
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={closeModal} title={editingUser ? "تعديل بيانات موظف" : "إضافة موظف جديد"}>
        <div className="space-y-6">
            <Input label="اسم الموظف" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="الاسم الثلاثي" />
            <Input label="كود الدخول (كلمة المرور)" value={formData.code} onChange={e => setFormData({...formData, code: e.target.value})} placeholder="أرقام فقط يفضل" />
             <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-700">
                <Button variant="secondary" onClick={closeModal}>إلغاء</Button>
                <Button onClick={handleSubmit} className="bg-emerald-600 hover:bg-emerald-500">{editingUser ? 'حفظ التعديلات' : 'إضافة الموظف'}</Button>
            </div>
        </div>
      </Modal>
    </div>
  );
};

export default Employees;