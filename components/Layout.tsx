import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, ShoppingCart, Package, Users, FileText, Settings, LogOut, Briefcase, RotateCcw, Menu, X } from 'lucide-react';
import { useData } from '../context/DataContext';

const SidebarItem = ({ to, icon: Icon, label, onClick }: any) => {
    const baseClass = "flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all font-bold text-base my-1";
    const activeClass = "bg-emerald-600 text-white shadow-lg shadow-emerald-200 transform scale-[1.02]";
    const inactiveClass = "text-gray-500 hover:bg-gray-100 hover:text-emerald-600 hover:pl-6";

    if (onClick) {
        return (
            <button onClick={onClick} className={`${baseClass} ${inactiveClass} w-full text-right`}>
                <Icon size={22} />
                <span>{label}</span>
            </button>
        )
    }

  return (
    <NavLink to={to} className={({ isActive }) => `${baseClass} ${isActive ? activeClass : inactiveClass}`}>
      <Icon size={22} />
      <span>{label}</span>
    </NavLink>
  );
};

const Layout: React.FC = () => {
  const { currentUser, logout, isAdmin } = useAuth();
  const { settings } = useData();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const toggleMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);

  return (
    <div className="flex min-h-screen bg-gray-50 font-sans text-gray-900">
      
      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 w-full bg-white border-b border-gray-200 z-30 px-4 py-3 flex justify-between items-center shadow-sm">
         <div className="flex items-center gap-2">
            <button onClick={toggleMenu} className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg">
                {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
            <span className="font-black text-lg text-emerald-600">{settings.name}</span>
         </div>
         <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 font-bold border border-emerald-200">
              {currentUser?.name[0]}
         </div>
      </div>

      {/* Sidebar Overlay for Mobile */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 bg-black/50 z-20 md:hidden" onClick={() => setIsMobileMenuOpen(false)}></div>
      )}

      {/* Sidebar */}
      <aside className={`
            w-72 bg-white border-l border-gray-200 flex flex-col fixed h-full z-30 transition-transform duration-300 shadow-2xl md:shadow-none
            ${isMobileMenuOpen ? 'translate-x-0' : 'translate-x-full md:translate-x-0'}
            right-0 md:right-0
      `}>
        <div className="p-8 border-b border-gray-100 flex flex-col items-center gap-3 bg-gradient-to-b from-white to-gray-50">
            {settings.logo ? (
                <img src={settings.logo} alt="Logo" className="h-16 w-auto object-contain drop-shadow-sm" />
            ) : (
                <div className="h-16 w-16 bg-emerald-600 rounded-2xl flex items-center justify-center text-white font-black text-3xl shadow-lg shadow-emerald-200">A</div>
            )}
          <div className="text-center">
            <h1 className="text-2xl font-black text-gray-800 tracking-tight">{settings.name}</h1>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">نظام نقاط البيع</p>
          </div>
        </div>
        
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto custom-scrollbar" onClick={() => window.innerWidth < 768 && setIsMobileMenuOpen(false)}>
          {isAdmin && <SidebarItem to="/dashboard" icon={LayoutDashboard} label="لوحة التحكم" />}
          <SidebarItem to="/pos" icon={ShoppingCart} label="نقطة البيع" />
          
          {isAdmin && (
            <>
              <SidebarItem to="/products" icon={Package} label="المنتجات والمخزون" />
              <SidebarItem to="/invoices" icon={FileText} label="سجل المبيعات" />
              <SidebarItem to="/refunds" icon={RotateCcw} label="استرداد الفواتير" />
              <SidebarItem to="/customers" icon={Users} label="العملاء" />
              <SidebarItem to="/employees" icon={Briefcase} label="الموظفين" />
              <div className="my-4 border-t border-gray-200"></div>
              <SidebarItem to="/settings" icon={Settings} label="الإعدادات" />
            </>
          )}
        </nav>

        <div className="p-5 border-t border-gray-100 bg-gray-50">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-emerald-600 font-black border border-gray-200 shadow-sm">
              {currentUser?.name[0]}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-black text-gray-800 truncate">{currentUser?.name}</p>
              <p className="text-xs font-bold text-gray-500 truncate">{currentUser?.role === 'ADMIN' ? 'مدير النظام' : 'موظف مبيعات'}</p>
            </div>
          </div>
          <SidebarItem onClick={handleLogout} icon={LogOut} label="تسجيل الخروج" />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:mr-72 transition-all duration-300 pt-16 md:pt-0">
        <div className="p-4 md:p-8 min-h-[calc(100vh-2rem)]">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default Layout;