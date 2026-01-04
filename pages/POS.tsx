import React, { useState, useRef, useEffect } from 'react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { Product, CartItem, Invoice } from '../types';
import { Button, Input, Modal, Card } from '../components/UI';
import { Search, Trash2, ShoppingCart, Tag, AlertCircle, Calculator, Plus, Minus } from 'lucide-react';

const POS: React.FC = () => {
  const { products, addInvoice, customers, settings } = useData();
  const { currentUser } = useAuth();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  
  // Modals
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [qtyModalOpen, setQtyModalOpen] = useState(false);
  const [qtyInput, setQtyInput] = useState(1);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [lastInvoice, setLastInvoice] = useState<Invoice | null>(null);
  
  // Checkout Info
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [paidAmount, setPaidAmount] = useState<string>(''); 

  // Discount State
  const [discountType, setDiscountType] = useState<'PERCENTAGE' | 'FIXED'>('FIXED');
  const [discountValue, setDiscountValue] = useState<number>(0);

  // Refs for auto-focus
  const searchInputRef = useRef<HTMLInputElement>(null);
  const qtyInputRef = useRef<HTMLInputElement>(null);
  const paidInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (checkoutOpen && paidInputRef.current) {
        setTimeout(() => {
            paidInputRef.current?.focus();
        }, 100);
    }
  }, [checkoutOpen]);

  const filteredProducts = searchTerm.trim() === '' ? [] : products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.code.toLowerCase().includes(searchTerm.toLowerCase())
  ).slice(0, 12);

  const handleProductSelect = (product: Product) => {
    const liveProduct = products.find(p => p.id === product.id) || product;

    if(liveProduct.quantity <= 0) {
        alert("تنبيه: الكمية نفذت من المخزن!");
        return;
    }
    
    setSelectedProduct(liveProduct);
    setQtyInput(1);
    setQtyModalOpen(true);
    
    setTimeout(() => {
        if(qtyInputRef.current) {
            qtyInputRef.current.focus();
            qtyInputRef.current.select();
        }
    }, 100);
  };

  const updateCartQuantity = (productId: string, delta: number) => {
      setCart(prevCart => {
          return prevCart.map(item => {
              if (item.id === productId) {
                  const liveProduct = products.find(p => p.id === productId);
                  const maxStock = liveProduct?.quantity || 0;
                  const newQty = item.cartQuantity + delta;

                  if (newQty > maxStock) {
                      alert(`الحد الأقصى للمخزون هو ${maxStock}`);
                      return item;
                  }
                  if (newQty < 1) return item; 
                  
                  return { ...item, cartQuantity: newQty };
              }
              return item;
          });
      });
  };

  const addToCart = (e?: React.FormEvent) => {
    if(e) e.preventDefault();
    
    const liveProduct = products.find(p => p.id === selectedProduct?.id);

    if (liveProduct && selectedProduct) {
      if (qtyInput > liveProduct.quantity) {
        alert(`الكمية غير متوفرة! المتاح فقط: ${liveProduct.quantity}`);
        return;
      }
      if (qtyInput <= 0) {
        alert('الكمية يجب أن تكون 1 على الأقل');
        return;
      }
      
      const existing = cart.find(item => item.id === liveProduct.id);
      if (existing) {
         if (existing.cartQuantity + qtyInput > liveProduct.quantity) {
            alert(`لا يمكن إضافة الكمية. إجمالي المطلوب يتجاوز المتاح (${liveProduct.quantity})`);
            return;
         }
        setCart(cart.map(item => item.id === liveProduct.id ? { ...item, cartQuantity: item.cartQuantity + qtyInput } : item));
      } else {
        setCart([...cart, { ...liveProduct, cartQuantity: qtyInput }]);
      }
      setQtyModalOpen(false);
      setSearchTerm('');
      setSelectedProduct(null);
      setTimeout(() => searchInputRef.current?.focus(), 100);
    }
  };

  const removeFromCart = (id: string) => {
    setCart(cart.filter(item => item.id !== id));
  };

  const calculateTotal = () => {
    const subtotal = cart.reduce((acc, item) => acc + (item.salePrice * item.cartQuantity), 0);
    
    let discountAmount = 0;
    if (discountType === 'PERCENTAGE') {
        discountAmount = subtotal * (discountValue / 100);
    } else {
        discountAmount = discountValue;
    }

    if (discountAmount > subtotal) discountAmount = subtotal;
    if (discountAmount < 0) discountAmount = 0;

    const taxableAmount = subtotal - discountAmount;
    const tax = taxableAmount * (settings.taxPercentage / 100);
    
    return { 
        subtotal, 
        discountAmount,
        taxableAmount,
        tax, 
        total: taxableAmount + tax 
    };
  };

  const handleCustomerSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setCustomerPhone(val);
    const existing = customers.find(c => c.phone === val);
    if (existing) {
      setCustomerName(existing.name);
    }
  };

  const totals = calculateTotal();
  const paid = parseFloat(paidAmount) || 0;
  const change = paid - totals.total;
  const canCheckout = paid >= totals.total && customerName && customerPhone;

  const handleCheckout = () => {
    if (!canCheckout) return;
    
    const invoice: Invoice = {
      id: crypto.randomUUID(),
      invoiceNumber: `INV-${Date.now().toString().slice(-6)}`,
      customerName,
      customerPhone,
      date: new Date().toISOString(),
      items: cart.map(item => ({
        productId: item.id,
        productName: item.name,
        quantity: item.cartQuantity,
        unitPrice: item.salePrice,
        total: item.salePrice * item.cartQuantity
      })),
      subtotal: totals.subtotal,
      discountType: discountValue > 0 ? discountType : undefined,
      discountValue: discountValue > 0 ? discountValue : undefined,
      discountAmount: totals.discountAmount,
      taxAmount: totals.tax,
      total: totals.total,
      paidAmount: paid,
      changeAmount: change,
      employeeName: currentUser?.name || 'Unknown'
    };

    addInvoice(invoice);
    setLastInvoice(invoice);
    setCheckoutOpen(false);
    setCart([]);
    setCustomerName('');
    setCustomerPhone('');
    setDiscountValue(0);
    setPaidAmount('');
    
    setTimeout(() => {
        window.print();
    }, 500);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full items-start">
      {/* Left: Product Search */}
      <div className="lg:col-span-2 space-y-4">
        <Card className="min-h-[600px] flex flex-col border-0 shadow-sm bg-white" title="المنتجات">
            <div className="mb-6 relative z-10">
                <Search className="absolute right-4 top-4 text-gray-400" size={24} />
                <Input 
                    ref={searchInputRef}
                    placeholder="ابحث باسم المنتج أو الكود..." 
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="pr-12 text-xl py-4 font-black shadow-sm border-2 border-gray-200 focus:border-emerald-500 text-gray-800 bg-gray-50 placeholder-gray-400 rounded-xl"
                    autoFocus
                />
            </div>
            
            <div className="flex-1 bg-gray-50 rounded-xl p-4 overflow-y-auto max-h-[60vh] border border-gray-100">
                {filteredProducts.length > 0 ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        {filteredProducts.map(p => (
                            <div 
                                key={p.id} 
                                onClick={() => handleProductSelect(p)}
                                className={`
                                    relative bg-white border-2 rounded-xl p-4 cursor-pointer transition-all duration-200 group shadow-sm
                                    ${p.quantity > 0 ? 'hover:border-emerald-500 hover:shadow-md hover:-translate-y-1 border-gray-200' : 'opacity-60 cursor-not-allowed border-gray-100'}
                                `}
                            >
                                <div className="flex justify-between items-start mb-2">
                                    <Tag className="text-gray-400 group-hover:text-emerald-500" size={16} />
                                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${p.quantity <= p.lowStockThreshold ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-600'}`}>
                                        {p.quantity} متبقي
                                    </span>
                                </div>
                                <h3 className="font-black text-gray-800 text-lg mb-1 leading-tight">{p.name}</h3>
                                <p className="text-xs text-gray-500 font-bold font-mono mb-3">{p.code}</p>
                                <div className="flex justify-end items-center mt-auto border-t border-gray-100 pt-2">
                                    <span className="font-black text-emerald-600 text-xl">{p.salePrice} <small className="text-xs text-gray-500 font-bold">{settings.currency}</small></span>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : searchTerm ? (
                    <div className="text-center py-20 text-gray-400 flex flex-col items-center">
                        <AlertCircle size={48} className="mb-4 opacity-50" />
                        <p className="text-lg font-bold">لا توجد منتجات مطابقة للبحث</p>
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-6 py-20">
                        <div className="bg-white p-8 rounded-full shadow-sm border border-gray-200">
                            <ShoppingCart size={64} className="text-gray-300" />
                        </div>
                        <p className="text-2xl font-bold text-gray-400">امسح الكود أو ابحث لإضافة منتجات</p>
                    </div>
                )}
            </div>
        </Card>
      </div>

      {/* Right: Cart */}
      <div className="lg:col-span-1 h-full flex flex-col">
        <Card className="h-full flex flex-col border-0 shadow-lg relative overflow-hidden bg-white ring-1 ring-gray-200 p-0">
            {/* Header */}
            <div className="bg-gradient-to-r from-emerald-600 to-emerald-500 p-5 text-white shadow-md">
                <div className="flex justify-between items-center">
                    <h2 className="text-xl font-bold flex items-center gap-2">
                        <ShoppingCart /> سلة المشتريات
                    </h2>
                    <div className="bg-white/20 px-3 py-1 rounded-lg text-sm font-mono font-bold backdrop-blur-sm">
                        {cart.reduce((a, b) => a + b.cartQuantity, 0)} Items
                    </div>
                </div>
            </div>

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto space-y-2 p-4 bg-gray-50">
                {cart.length === 0 ? (
                    <div className="text-center py-10 text-gray-400 flex flex-col items-center justify-center h-full">
                        <ShoppingCart size={48} className="mb-2 opacity-30" />
                        <p className="font-bold">السلة فارغة</p>
                    </div>
                ) : (
                    cart.map((item) => (
                        <div key={item.id} className="flex justify-between items-center p-3 bg-white border border-gray-200 rounded-xl shadow-sm hover:border-emerald-300 transition-all">
                            <div className="flex-1 min-w-0">
                                <div className="font-black text-gray-800 text-sm truncate">{item.name}</div>
                                <div className="text-xs text-gray-500 font-bold mt-1">
                                    {item.salePrice.toFixed(2)} {settings.currency}
                                </div>
                            </div>
                            
                            {/* Quantity Controls */}
                            <div className="flex items-center gap-3 mx-2 bg-gray-100 rounded-lg p-1">
                                <button 
                                    onClick={() => updateCartQuantity(item.id, 1)}
                                    className="w-7 h-7 flex items-center justify-center bg-white rounded-md shadow-sm text-emerald-600 hover:bg-emerald-50 border border-gray-200 active:scale-95 transition-all"
                                >
                                    <Plus size={14} strokeWidth={3} />
                                </button>
                                <span className="font-bold text-gray-800 w-6 text-center">{item.cartQuantity}</span>
                                <button 
                                    onClick={() => updateCartQuantity(item.id, -1)}
                                    className="w-7 h-7 flex items-center justify-center bg-white rounded-md shadow-sm text-red-500 hover:bg-red-50 border border-gray-200 active:scale-95 transition-all"
                                    disabled={item.cartQuantity <= 1}
                                >
                                    <Minus size={14} strokeWidth={3} />
                                </button>
                            </div>

                            <div className="flex items-center gap-3 pl-1">
                                <span className="font-black text-gray-900 text-base min-w-[60px] text-left">{(item.cartQuantity * item.salePrice).toFixed(2)}</span>
                                <button onClick={() => removeFromCart(item.id)} className="text-gray-400 hover:text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition-colors">
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Summary Section - Light Theme */}
            <div className="bg-white p-5 border-t-2 border-gray-100 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-10">
                 {/* Discount Section */}
                <div className="mb-3 flex items-center gap-2">
                    <label className="text-xs font-bold text-gray-500 whitespace-nowrap">خصم إضافي:</label>
                    <div className="flex flex-1 gap-2 items-center">
                        <div className="flex border border-gray-300 rounded-lg overflow-hidden shrink-0">
                            <button 
                                className={`px-2 py-1 text-xs font-bold transition-all ${discountType === 'FIXED' ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-500'}`}
                                onClick={() => setDiscountType('FIXED')}
                            >
                                {settings.currency}
                            </button>
                            <button 
                                className={`px-2 py-1 text-xs font-bold transition-all ${discountType === 'PERCENTAGE' ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-500'}`}
                                onClick={() => setDiscountType('PERCENTAGE')}
                            >
                                %
                            </button>
                        </div>
                        <input 
                            type="number"
                            min="0"
                            placeholder="0"
                            value={discountValue === 0 ? '' : discountValue}
                            onChange={(e) => setDiscountValue(Number(e.target.value))}
                            className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm font-bold bg-white text-gray-800 focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                        />
                    </div>
                </div>

                <div className="space-y-1 mb-3 text-sm">
                    <div className="flex justify-between text-gray-500 font-bold">
                        <span>المجموع الفرعي</span>
                        <span>{totals.subtotal.toFixed(2)}</span>
                    </div>
                    {totals.discountAmount > 0 && (
                        <div className="flex justify-between text-red-500 font-bold">
                            <span>الخصم</span>
                            <span>-{totals.discountAmount.toFixed(2)}</span>
                        </div>
                    )}
                    <div className="flex justify-between text-gray-500 font-bold">
                        <span>الضريبة ({settings.taxPercentage}%)</span>
                        <span>{totals.tax.toFixed(2)}</span>
                    </div>
                </div>

                <div className="flex justify-between items-center bg-emerald-50 p-3 rounded-xl border border-emerald-100 mb-3">
                    <span className="text-lg font-bold text-gray-700">الإجمالي النهائي</span>
                    <span className="text-2xl font-black text-emerald-600">{totals.total.toFixed(2)} <span className="text-sm text-gray-500">{settings.currency}</span></span>
                </div>
                
                <Button 
                    variant="primary"
                    className="w-full py-4 text-xl shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all font-black rounded-xl bg-emerald-600 hover:bg-emerald-700" 
                    onClick={() => {
                        setPaidAmount(''); 
                        setCheckoutOpen(true);
                    }}
                    disabled={cart.length === 0}
                >
                    دفع وإصدار الفاتورة
                </Button>
            </div>
        </Card>
      </div>

      {/* Quantity Modal */}
      <Modal isOpen={qtyModalOpen} onClose={() => setQtyModalOpen(false)} title="تحديد الكمية">
        <form onSubmit={addToCart} className="flex flex-col gap-6">
            <div className="text-center">
                <p className="text-gray-500 font-bold mb-1">المنتج المحدد</p>
                <p className="text-2xl font-black text-gray-800">{selectedProduct?.name}</p>
                <p className="text-sm text-emerald-600 font-bold mt-1">المتوفر: {products.find(p=>p.id === selectedProduct?.id)?.quantity}</p>
            </div>
            
            <Input 
                ref={qtyInputRef}
                type="number" 
                min="1" 
                max={products.find(p=>p.id === selectedProduct?.id)?.quantity}
                value={qtyInput}
                onChange={e => setQtyInput(parseInt(e.target.value) || 0)}
                className="text-center text-5xl font-black h-24 tracking-widest text-emerald-600 bg-gray-50 border-gray-300"
            />
            
            <div className="flex gap-3 justify-end mt-4">
                <Button type="button" variant="secondary" onClick={() => setQtyModalOpen(false)} className="flex-1 font-bold">إلغاء</Button>
                <Button type="submit" className="flex-[2] text-lg bg-emerald-600 hover:bg-emerald-700">تأكيد وإضافة</Button>
            </div>
        </form>
      </Modal>

      {/* Checkout Modal */}
      <Modal isOpen={checkoutOpen} onClose={() => setCheckoutOpen(false)} title="إتمام عملية البيع">
        <div className="flex flex-col gap-6">
            <div className="bg-emerald-50 p-4 rounded-xl text-center border-2 border-emerald-100">
                <p className="text-sm text-emerald-600 font-bold uppercase tracking-wider mb-2">إجمالي الفاتورة</p>
                <p className="text-4xl font-black text-emerald-700">{totals.total.toFixed(2)} <span className="text-lg text-emerald-800">{settings.currency}</span></p>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                     <label className="text-sm font-bold text-gray-600 mb-2 block">المبلغ المدفوع</label>
                     <div className="relative">
                         <Calculator className="absolute right-4 top-4 text-gray-400" />
                         <input 
                            ref={paidInputRef}
                            type="number"
                            step="0.01"
                            value={paidAmount}
                            onChange={e => setPaidAmount(e.target.value)}
                            placeholder="أدخل المبلغ..."
                            className="w-full text-3xl font-black text-center h-16 border-2 border-gray-300 bg-white text-gray-900 rounded-xl focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/20 outline-none pr-10"
                         />
                     </div>
                </div>
            </div>

            {paid > 0 && (
                <div className={`p-4 rounded-xl text-center border-2 ${change >= 0 ? 'bg-blue-50 border-blue-200 text-blue-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
                    <p className="text-sm font-bold uppercase tracking-wider mb-1">
                        {change >= 0 ? 'الباقي للعميل' : 'المبلغ المتبقي للتحصيل'}
                    </p>
                    <p className="text-3xl font-black">
                        {Math.abs(change).toFixed(2)} {settings.currency}
                    </p>
                </div>
            )}
            
            <div className="space-y-4 border-t border-gray-200 pt-4">
                <Input 
                    label="رقم هاتف العميل *"
                    placeholder="01xxxxxxxxx"
                    value={customerPhone}
                    onChange={handleCustomerSearch}
                    className="text-xl font-bold h-12"
                />
                <Input 
                    label="اسم العميل *"
                    placeholder="الاسم الثلاثي"
                    value={customerName}
                    onChange={e => setCustomerName(e.target.value)}
                    className="text-xl font-bold h-12"
                />
            </div>
            
            <div className="flex gap-3 justify-end mt-4 pt-4 border-t border-gray-200">
                <Button variant="secondary" onClick={() => setCheckoutOpen(false)} className="flex-1 font-bold">إلغاء</Button>
                <Button 
                    onClick={handleCheckout} 
                    disabled={!canCheckout}
                    className="flex-[2] py-4 text-xl shadow-lg shadow-emerald-200 disabled:bg-gray-300 disabled:shadow-none bg-emerald-600 hover:bg-emerald-700"
                >
                    تأكيد وطباعة الفاتورة
                </Button>
            </div>
        </div>
      </Modal>

      {/* Detailed Invoice Template (Black & White Safe) */}
      {lastInvoice && (
        <div className="print-only fixed inset-0 bg-white z-[9999] p-0 text-black font-sans leading-tight">
            <div className="w-[80mm] mx-auto min-h-screen relative bg-white pb-10">
                
                {/* Header */}
                <div className="text-center mb-4 pt-2 border-b-2 border-black pb-2">
                    {settings.logo ? (
                        <div className="flex justify-center mb-2">
                            <img src={settings.logo} alt="Logo" className="h-16 object-contain" />
                        </div>
                    ) : (
                        <h1 className="text-2xl font-black uppercase tracking-wide border-2 border-black inline-block px-3 py-1 mb-1">{settings.name}</h1>
                    )}
                    <p className="text-[12px] font-bold mt-1">فاتورة ضريبية مبسطة</p>
                    <p className="text-[10px]">Tax Number: {settings.taxNumber}</p>
                </div>

                <div className="px-1">
                    {/* Info Block */}
                    <div className="flex justify-between items-end border-b border-dashed border-black pb-2 mb-2 text-[10px] font-bold">
                         <div>
                            <p>رقم الفاتورة: <span className="font-mono text-sm">{lastInvoice.invoiceNumber}</span></p>
                            <p>الكاشير: {lastInvoice.employeeName}</p>
                         </div>
                         <div className="text-right">
                            <p>التاريخ: {new Date(lastInvoice.date).toLocaleDateString('en-GB')}</p>
                            <p>الوقت: {new Date(lastInvoice.date).toLocaleTimeString()}</p>
                         </div>
                    </div>
                    
                    <div className="mb-2 text-[10px] font-bold">
                        <p>العميل: {lastInvoice.customerName}</p>
                        <p>الهاتف: {lastInvoice.customerPhone}</p>
                    </div>

                    {/* Items Table */}
                    <table className="w-full text-[10px] mb-2">
                        <thead>
                            <tr className="border-b-2 border-black">
                                <th className="text-right py-1">الصنف</th>
                                <th className="text-center py-1">العدد</th>
                                <th className="text-center py-1">السعر</th>
                                <th className="text-left py-1">الإجمالي</th>
                            </tr>
                        </thead>
                        <tbody>
                            {lastInvoice.items.map((item, idx) => (
                                <tr key={idx} className="border-b border-dashed border-gray-400">
                                    <td className="py-1 pr-1 font-bold">{item.productName}</td>
                                    <td className="text-center py-1 font-mono">{item.quantity}</td>
                                    <td className="text-center py-1 font-mono">{item.unitPrice}</td>
                                    <td className="text-left py-1 font-mono font-bold">{item.total.toFixed(2)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {/* Totals Box */}
                    <div className="border-t-2 border-black pt-2 mb-2">
                        <div className="flex justify-between text-[11px] font-bold mb-1">
                            <span>المجموع الفرعي:</span>
                            <span className="font-mono">{lastInvoice.subtotal.toFixed(2)}</span>
                        </div>
                        {lastInvoice.discountAmount > 0 && (
                            <div className="flex justify-between text-[11px] font-bold mb-1">
                                <span>الخصم:</span>
                                <span className="font-mono">-{lastInvoice.discountAmount.toFixed(2)}</span>
                            </div>
                        )}
                        <div className="flex justify-between text-[11px] font-bold mb-1">
                            <span>الضريبة ({settings.taxPercentage}%):</span>
                            <span className="font-mono">{lastInvoice.taxAmount.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center border-t border-black pt-1 mt-1 text-[14px] font-black">
                            <span>الإجمالي النهائي:</span>
                            <span className="font-mono">{lastInvoice.total.toFixed(2)} {settings.currency}</span>
                        </div>
                    </div>
                    
                    <div className="border-t border-dashed border-black pt-1 mb-4 text-[11px] font-bold">
                         <div className="flex justify-between">
                            <span>المدفوع نقداً:</span>
                            <span className="font-mono">{lastInvoice.paidAmount.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>الباقي:</span>
                            <span className="font-mono">{lastInvoice.changeAmount.toFixed(2)}</span>
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="text-center mt-4 border-t border-black pt-2">
                        <p className="text-[10px] font-bold mb-1">شكراً لزيارتكم</p>
                        <p className="text-[8px] font-mono">System Developed by Alzoz OS</p>
                    </div>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default POS;