import React, { useState, useEffect } from 'react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { Button, Input, Card } from '../components/UI';
import { UserRole } from '../types';
import { Upload, Save } from 'lucide-react';

const Settings: React.FC = () => {
  const { settings, updateSettings, users, updateUser } = useData();
  const { currentUser } = useAuth();
  
  // Store Settings State
  const [storeData, setStoreData] = useState(settings);

  // Admin Profile State
  const [adminData, setAdminData] = useState({ id: '', name: '', username: '', password: '' });
  
  useEffect(() => {
    // Load current admin data
    const admin = users.find(u => u.role === UserRole.ADMIN);
    if (admin) {
      setAdminData({
        id: admin.id,
        name: admin.name,
        username: admin.username || '',
        password: admin.password || ''
      });
    }
  }, [users]);

  const handleSaveStore = () => {
    updateSettings(storeData);
    alert('تم حفظ إعدادات المتجر بنجاح');
  };

  const handleSaveAdmin = () => {
    // Find the original admin object to ensure we preserve other fields like ID/Role
    const originalAdmin = users.find(u => u.role === UserRole.ADMIN);

    if (originalAdmin && adminData.username && adminData.password) {
      updateUser({
        ...originalAdmin, // Keep original ID and Role
        name: adminData.name,
        username: adminData.username,
        password: adminData.password
      });
      alert('تم تحديث بيانات المدير بنجاح. يرجى إعادة تسجيل الدخول عند الحاجة.');
    } else {
      alert('الرجاء التأكد من إدخال اسم المستخدم وكلمة المرور');
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setStoreData({ ...storeData, logo: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold text-white mb-6">إعدادات النظام</h1>

      {/* Store Settings Section */}
      <Card title="بيانات المتجر والفاتورة" className="bg-slate-800 border-slate-700">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="md:col-span-2 space-y-6">
                <Input label="اسم المتجر (يظهر في الفاتورة)" value={storeData.name} onChange={e => setStoreData({...storeData, name: e.target.value})} />
                <Input label="الرقم الضريبي" value={storeData.taxNumber} onChange={e => setStoreData({...storeData, taxNumber: e.target.value})} />
                <div className="flex gap-4">
                     <Input label="نسبة الضريبة %" type="number" value={storeData.taxPercentage} onChange={e => setStoreData({...storeData, taxPercentage: Number(e.target.value)})} />
                     <Input label="العملة" value={storeData.currency} disabled className="opacity-70 cursor-not-allowed" />
                </div>
                <div className="pt-4">
                    <Button onClick={handleSaveStore} className="w-full md:w-auto bg-emerald-600 hover:bg-emerald-500">
                        <Save size={18} /> حفظ إعدادات المتجر
                    </Button>
                </div>
            </div>
            
            <div className="flex flex-col items-center justify-center border-2 border-dashed border-slate-600 rounded-xl p-6 bg-slate-900/50 h-full relative group hover:border-emerald-500 transition-colors">
                {storeData.logo ? (
                    <img src={storeData.logo} alt="Store Logo" className="h-32 w-full object-contain mb-4 bg-white p-2 rounded shadow-sm" />
                ) : (
                    <div className="text-slate-500 mb-4 font-bold flex flex-col items-center">
                        <Upload size={40} className="mb-2 opacity-50" />
                        <span>اسحب الشعار هنا</span>
                        <span className="text-xs opacity-70">أو اضغط للرفع</span>
                    </div>
                )}
                <input type="file" className="absolute inset-0 opacity-0 cursor-pointer w-full h-full" accept="image/*" onChange={handleLogoUpload} />
                <div className="absolute bottom-4 bg-slate-900/80 text-white text-xs px-3 py-1 rounded-full pointer-events-none">
                    يدعم JPG, PNG
                </div>
            </div>
        </div>
      </Card>

      {/* Admin Settings Section */}
      <Card title="إعدادات حساب المدير" className="border-t-4 border-t-emerald-600 bg-slate-800 border-slate-700">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input 
                label="الاسم الظاهر للمدير" 
                value={adminData.name} 
                onChange={e => setAdminData({...adminData, name: e.target.value})} 
              />
              <div className="hidden md:block"></div> {/* Spacer */}
              
              <Input 
                label="اسم المستخدم (لتسجيل الدخول)" 
                value={adminData.username} 
                onChange={e => setAdminData({...adminData, username: e.target.value})} 
                className="bg-yellow-900/10 focus:bg-slate-800 border-yellow-800/50 focus:border-yellow-600"
              />
              <Input 
                label="كلمة المرور" 
                type="text" // Visible for ease of use as requested
                value={adminData.password} 
                onChange={e => setAdminData({...adminData, password: e.target.value})} 
                className="bg-yellow-900/10 focus:bg-slate-800 border-yellow-800/50 focus:border-yellow-600"
              />
          </div>
          <div className="mt-6 flex justify-end">
            <Button onClick={handleSaveAdmin} variant="warning">تحديث بيانات الدخول</Button>
          </div>
      </Card>
    </div>
  );
};

export default Settings;