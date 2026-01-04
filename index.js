/**
 * Alzoz-POS Vanilla JS Implementation
 * A complete Single Page Application logic without build tools.
 */

// --- STATE MANAGEMENT ---
const state = {
    products: JSON.parse(localStorage.getItem('alzoz_products')) || [],
    invoices: JSON.parse(localStorage.getItem('alzoz_invoices')) || [],
    customers: JSON.parse(localStorage.getItem('alzoz_customers')) || [],
    users: JSON.parse(localStorage.getItem('alzoz_users')) || [
        { id: '1', name: 'System Admin', username: 'admin', password: '0000', role: 'ADMIN' },
        { id: '2', name: 'Employee', code: '1234', role: 'EMPLOYEE' } // Default employee
    ],
    settings: JSON.parse(localStorage.getItem('alzoz_settings')) || {
        name: 'Alzoz Market',
        taxPercentage: 14,
        currency: 'EGP',
        taxNumber: '123-456-789',
        logo: ''
    },
    cart: [],
    currentUser: null
};

// --- PERSISTENCE ---
const save = (key) => {
    localStorage.setItem(`alzoz_${key}`, JSON.stringify(state[key]));
};

// --- DOM ELEMENTS ---
const dom = {
    loginScreen: document.getElementById('login-screen'),
    appLayout: document.getElementById('app-layout'),
    pages: document.querySelectorAll('.page-section'),
    navItems: document.querySelectorAll('.nav-item'),
    cartItems: document.getElementById('cart-items'),
    cartCount: document.getElementById('cart-count'),
    posGrid: document.getElementById('pos-products-grid'),
    summarySubtotal: document.getElementById('summary-subtotal'),
    summaryTotal: document.getElementById('summary-total'),
    summaryTax: document.getElementById('summary-tax'),
    checkoutBtn: document.getElementById('btn-checkout'),
    modals: {
        backdrop: document.getElementById('modal-backdrop'),
        product: document.getElementById('modal-product'),
        checkout: document.getElementById('modal-checkout'),
        invoiceView: document.getElementById('modal-invoice-view')
    }
};

// --- INITIALIZATION ---
function init() {
    renderLogin();
    setupEventListeners();
    updateSettingsDisplay();
}

// --- NAVIGATION ---
function navTo(pageId) {
    // Hide all pages
    dom.pages.forEach(p => p.classList.add('hidden'));
    // Show target page
    document.getElementById(`page-${pageId}`).classList.remove('hidden');
    
    // Update Sidebar Active State
    dom.navItems.forEach(btn => {
        if(btn.id === `nav-${pageId}`) {
            btn.classList.add('bg-emerald-600', 'text-white', 'shadow-lg');
            btn.classList.remove('text-gray-500', 'hover:bg-gray-100');
        } else {
            btn.classList.remove('bg-emerald-600', 'text-white', 'shadow-lg');
            btn.classList.add('text-gray-500', 'hover:bg-gray-100');
        }
    });

    // Refresh Data for Specific Pages
    if (pageId === 'pos') renderPOS();
    if (pageId === 'dashboard') renderDashboard();
    if (pageId === 'products') renderProductsTable();
    if (pageId === 'invoices') renderInvoicesTable();
    if (pageId === 'customers') renderCustomersGrid();
    if (pageId === 'settings') loadSettingsForm();
}

// --- AUTHENTICATION ---
function renderLogin() {
    const tabEmp = document.getElementById('tab-employee');
    const tabAdmin = document.getElementById('tab-admin');
    const formEmp = document.getElementById('form-employee');
    const formAdmin = document.getElementById('form-admin');
    const errorMsg = document.getElementById('login-error');

    tabEmp.onclick = () => {
        formEmp.classList.remove('hidden');
        formAdmin.classList.add('hidden');
        tabEmp.className = "flex-1 pb-3 text-sm font-bold text-emerald-600 border-b-2 border-emerald-600 transition-colors";
        tabAdmin.className = "flex-1 pb-3 text-sm font-bold text-gray-500 hover:text-gray-700 transition-colors";
        errorMsg.classList.add('hidden');
    };

    tabAdmin.onclick = () => {
        formEmp.classList.add('hidden');
        formAdmin.classList.remove('hidden');
        tabAdmin.className = "flex-1 pb-3 text-sm font-bold text-emerald-600 border-b-2 border-emerald-600 transition-colors";
        tabEmp.className = "flex-1 pb-3 text-sm font-bold text-gray-500 hover:text-gray-700 transition-colors";
        errorMsg.classList.add('hidden');
    };

    formEmp.onsubmit = (e) => {
        e.preventDefault();
        const code = document.getElementById('login-code').value;
        const user = state.users.find(u => u.role === 'EMPLOYEE' && u.code === code);
        if (user) loginUser(user);
        else showError('كود الموظف غير صحيح');
    };

    formAdmin.onsubmit = (e) => {
        e.preventDefault();
        const uName = document.getElementById('login-username').value;
        const pass = document.getElementById('login-password').value;
        const user = state.users.find(u => u.role === 'ADMIN' && u.username === uName && u.password === pass);
        if (user) loginUser(user);
        else showError('بيانات المدير غير صحيحة');
    };

    function showError(msg) {
        errorMsg.textContent = msg;
        errorMsg.classList.remove('hidden');
    }
}

function loginUser(user) {
    state.currentUser = user;
    dom.loginScreen.classList.add('hidden');
    dom.appLayout.classList.remove('hidden');
    
    // Update Sidebar User Info
    document.getElementById('user-name-display').textContent = user.name;
    document.getElementById('user-role-display').textContent = user.role === 'ADMIN' ? 'مدير النظام' : 'موظف مبيعات';
    document.getElementById('user-avatar').textContent = user.name[0].toUpperCase();

    // Hide/Show Admin Links
    const adminLinks = document.getElementById('admin-links');
    if (user.role === 'ADMIN') {
        adminLinks.classList.remove('hidden');
    } else {
        adminLinks.classList.add('hidden');
    }

    navTo('pos');
}

function logout() {
    state.currentUser = null;
    dom.appLayout.classList.add('hidden');
    dom.loginScreen.classList.remove('hidden');
    document.getElementById('login-code').value = '';
    document.getElementById('login-password').value = '';
}

// --- POS LOGIC ---
function renderPOS() {
    const grid = dom.posGrid;
    grid.innerHTML = '';
    
    const search = document.getElementById('pos-search').value.toLowerCase();
    const filtered = state.products.filter(p => p.name.toLowerCase().includes(search) || p.code.includes(search));

    if(filtered.length === 0) {
        grid.innerHTML = `<div class="col-span-full text-center py-10 text-gray-400">لا توجد منتجات مطابقة</div>`;
        return;
    }

    filtered.forEach(p => {
        const el = document.createElement('div');
        el.className = `relative bg-white border-2 rounded-xl p-4 cursor-pointer transition-all hover:border-emerald-500 hover:shadow-md ${p.quantity <= 0 ? 'opacity-50 grayscale' : ''}`;
        el.innerHTML = `
            <div class="flex justify-between items-start mb-2">
                <span class="text-xs font-bold px-2 py-0.5 rounded-full ${p.quantity <= p.lowStockThreshold ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-600'}">${p.quantity} متبقي</span>
            </div>
            <h3 class="font-black text-gray-800 text-lg mb-1 leading-tight">${p.name}</h3>
            <p class="text-xs text-gray-500 font-bold font-mono mb-3">${p.code}</p>
            <div class="flex justify-end items-center border-t border-gray-100 pt-2">
                <span class="font-black text-emerald-600 text-xl">${p.salePrice}</span>
            </div>
        `;
        if(p.quantity > 0) el.onclick = () => addToCart(p);
        grid.appendChild(el);
    });

    document.getElementById('pos-search').oninput = renderPOS;
}

function addToCart(product) {
    const existing = state.cart.find(i => i.id === product.id);
    if (existing) {
        if (existing.qty < product.quantity) existing.qty++;
        else alert('الكمية غير متوفرة');
    } else {
        state.cart.push({ ...product, qty: 1 });
    }
    renderCart();
}

function renderCart() {
    const container = dom.cartItems;
    container.innerHTML = '';
    let subtotal = 0;

    state.cart.forEach(item => {
        subtotal += item.salePrice * item.qty;
        const el = document.createElement('div');
        el.className = "flex justify-between items-center p-3 bg-white border border-gray-200 rounded-xl shadow-sm";
        el.innerHTML = `
            <div class="flex-1 min-w-0">
                <div class="font-black text-gray-800 text-sm truncate">${item.name}</div>
                <div class="text-xs text-gray-500 font-bold">${item.salePrice}</div>
            </div>
            <div class="flex items-center gap-2 mx-2 bg-gray-100 rounded-lg p-1">
                <button class="w-6 h-6 flex items-center justify-center bg-white rounded text-emerald-600 font-bold hover:bg-emerald-50" onclick="updateQty('${item.id}', 1)">+</button>
                <span class="font-bold text-gray-800 w-6 text-center text-sm">${item.qty}</span>
                <button class="w-6 h-6 flex items-center justify-center bg-white rounded text-red-500 font-bold hover:bg-red-50" onclick="updateQty('${item.id}', -1)">-</button>
            </div>
            <div class="flex items-center gap-2 pl-1">
                <span class="font-black text-gray-900 text-sm w-12 text-left">${(item.salePrice * item.qty).toFixed(2)}</span>
                <button onclick="removeFromCart('${item.id}')" class="text-gray-400 hover:text-red-500"><i data-lucide="trash-2" size="16"></i></button>
            </div>
        `;
        container.appendChild(el);
    });

    // Totals
    const taxRate = state.settings.taxPercentage;
    const discountType = document.getElementById('discount-type').value;
    const discountVal = parseFloat(document.getElementById('discount-value').value) || 0;
    
    let discountAmount = discountType === 'PERCENTAGE' ? (subtotal * discountVal / 100) : discountVal;
    if(discountAmount > subtotal) discountAmount = subtotal;

    const taxable = subtotal - discountAmount;
    const tax = taxable * (taxRate / 100);
    const total = taxable + tax;

    dom.cartCount.textContent = `${state.cart.reduce((a,b)=>a+b.qty, 0)} Items`;
    dom.summarySubtotal.textContent = subtotal.toFixed(2);
    dom.summaryTax.textContent = tax.toFixed(2);
    dom.summaryTotal.textContent = total.toFixed(2);
    dom.checkoutBtn.disabled = state.cart.length === 0;

    // Render icons for new elements
    lucide.createIcons();
    
    // Store current calculation for checkout
    state.currentTransaction = { subtotal, discountAmount, tax, total };
}

// Global scope functions for HTML onclick
window.updateQty = (id, delta) => {
    const item = state.cart.find(i => i.id === id);
    const prod = state.products.find(p => p.id === id);
    if(item) {
        const newQty = item.qty + delta;
        if(newQty > prod.quantity) return alert('الكمية غير متوفرة');
        if(newQty < 1) return;
        item.qty = newQty;
        renderCart();
    }
};

window.removeFromCart = (id) => {
    state.cart = state.cart.filter(i => i.id !== id);
    renderCart();
};

// --- CHECKOUT ---
window.openCheckoutModal = () => {
    const modal = dom.modals.checkout;
    document.getElementById('checkout-total-display').textContent = state.currentTransaction.total.toFixed(2);
    document.getElementById('checkout-paid').value = '';
    document.getElementById('checkout-change').textContent = '0.00';
    document.getElementById('checkout-change-box').classList.add('hidden');
    openModal(modal);
    setTimeout(() => document.getElementById('checkout-paid').focus(), 100);
};

document.getElementById('checkout-paid').oninput = (e) => {
    const paid = parseFloat(e.target.value) || 0;
    const total = state.currentTransaction.total;
    const change = paid - total;
    
    const changeBox = document.getElementById('checkout-change-box');
    const btn = document.getElementById('btn-confirm-pay');
    
    if (paid >= total) {
        changeBox.classList.remove('hidden');
        document.getElementById('checkout-change').textContent = change.toFixed(2);
        btn.disabled = false;
        btn.classList.remove('bg-gray-300', 'cursor-not-allowed');
        btn.classList.add('bg-emerald-600');
    } else {
        changeBox.classList.add('hidden');
        btn.disabled = true;
        btn.classList.add('bg-gray-300', 'cursor-not-allowed');
    }
};

window.processPayment = () => {
    const paid = parseFloat(document.getElementById('checkout-paid').value);
    const phone = document.getElementById('checkout-phone').value;
    const custName = document.getElementById('checkout-name').value;
    const total = state.currentTransaction.total;

    // Create Invoice
    const invoice = {
        id: crypto.randomUUID(),
        invoiceNumber: `INV-${Date.now().toString().slice(-6)}`,
        date: new Date().toISOString(),
        customerName: custName || 'عميل نقدي',
        customerPhone: phone || '-',
        items: state.cart.map(i => ({...i})),
        ...state.currentTransaction,
        paidAmount: paid,
        changeAmount: paid - total,
        employeeName: state.currentUser.name,
        isRefunded: false
    };

    // Save Invoice
    state.invoices.unshift(invoice);
    save('invoices');

    // Update Stock
    state.cart.forEach(cItem => {
        const p = state.products.find(prod => prod.id === cItem.id);
        if(p) p.quantity -= cItem.qty;
    });
    save('products');

    // Update Customer
    if(phone) {
        const cust = state.customers.find(c => c.phone === phone);
        if(cust) {
            cust.totalPurchases += total;
            cust.lastPurchaseDate = new Date().toISOString();
        } else {
            state.customers.push({
                id: crypto.randomUUID(),
                name: custName || 'New Customer',
                phone: phone,
                totalPurchases: total,
                lastPurchaseDate: new Date().toISOString()
            });
        }
        save('customers');
    }

    // Print
    printInvoice(invoice);

    // Reset
    state.cart = [];
    renderCart();
    renderPOS();
    closeModal('modal-checkout');
};

function printInvoice(inv) {
    const printArea = document.getElementById('print-area');
    const date = new Date(inv.date);
    
    const itemsRows = inv.items.map(i => `
        <tr>
            <td>${i.name}</td>
            <td style="text-align:center">${i.qty}</td>
            <td style="text-align:center">${i.salePrice}</td>
            <td style="text-align:left">${(i.qty * i.salePrice).toFixed(2)}</td>
        </tr>
    `).join('');

    printArea.innerHTML = `
        <div class="receipt-container">
            <div class="receipt-header">
                ${state.settings.logo ? `<img src="${state.settings.logo}" style="height:50px; display:block; margin:0 auto;" />` : `<h2 style="margin:0">${state.settings.name}</h2>`}
                <p>Tax No: ${state.settings.taxNumber}</p>
                <p>فاتورة ضريبية مبسطة</p>
            </div>
            <div class="receipt-info">
                <span>Ref: ${inv.invoiceNumber}</span>
                <span>${date.toLocaleDateString()} ${date.toLocaleTimeString()}</span>
            </div>
             <div class="receipt-info">
                <span>Cashier: ${inv.employeeName}</span>
                <span>Client: ${inv.customerName}</span>
            </div>
            
            <table class="receipt-table">
                <thead>
                    <tr>
                        <th>Item</th>
                        <th style="text-align:center">Qty</th>
                        <th style="text-align:center">Price</th>
                        <th style="text-align:left">Total</th>
                    </tr>
                </thead>
                <tbody>${itemsRows}</tbody>
            </table>

            <div class="receipt-totals">
                <div class="receipt-row"><span>Subtotal:</span> <span>${inv.subtotal.toFixed(2)}</span></div>
                ${inv.discountAmount > 0 ? `<div class="receipt-row"><span>Discount:</span> <span>-${inv.discountAmount.toFixed(2)}</span></div>` : ''}
                <div class="receipt-row"><span>Tax (${state.settings.taxPercentage}%):</span> <span>${inv.tax.toFixed(2)}</span></div>
                <div class="receipt-total-row receipt-row"><span>TOTAL:</span> <span>${inv.total.toFixed(2)}</span></div>
            </div>

            <div class="receipt-divider"></div>
            <div class="receipt-row"><span>Paid:</span> <span>${inv.paidAmount.toFixed(2)}</span></div>
            <div class="receipt-row"><span>Change:</span> <span>${inv.changeAmount.toFixed(2)}</span></div>

            <div class="receipt-footer">
                <p>Thanks for visiting!</p>
                <p>Powered by Alzoz OS</p>
            </div>
        </div>
    `;
    window.print();
}

// --- DASHBOARD ---
function renderDashboard() {
    const totalSales = state.invoices.filter(i => !i.isRefunded).reduce((a,b) => a + b.total, 0);
    const invCount = state.invoices.filter(i => !i.isRefunded).length;
    const lowStock = state.products.filter(p => p.quantity <= p.lowStockThreshold).length;

    document.getElementById('stat-sales').textContent = `${totalSales.toFixed(2)} ${state.settings.currency}`;
    document.getElementById('stat-invoices').textContent = invCount;
    document.getElementById('stat-customers').textContent = state.customers.length;
    document.getElementById('stat-stock').textContent = lowStock;

    const tbody = document.getElementById('dashboard-recent-sales');
    tbody.innerHTML = '';
    state.invoices.slice(0, 5).forEach(inv => {
        tbody.innerHTML += `
            <tr>
                <td class="p-3 font-bold">${inv.invoiceNumber}</td>
                <td class="p-3 text-emerald-600 font-bold">${inv.total.toFixed(2)}</td>
                <td class="p-3 text-gray-500">${new Date(inv.date).toLocaleDateString()}</td>
            </tr>
        `;
    });
}

// --- PRODUCTS PAGE ---
function renderProductsTable() {
    const tbody = document.getElementById('products-table-body');
    tbody.innerHTML = '';
    state.products.forEach(p => {
        tbody.innerHTML += `
            <tr class="hover:bg-gray-50 border-b border-gray-100">
                <td class="p-4 font-mono">${p.code}</td>
                <td class="p-4 font-bold text-gray-800">${p.name}</td>
                <td class="p-4 text-emerald-600 font-bold">${p.salePrice}</td>
                <td class="p-4 font-bold ${p.quantity <= p.lowStockThreshold ? 'text-red-600' : 'text-gray-800'}">${p.quantity}</td>
                <td class="p-4 flex gap-2">
                    <button onclick="editProduct('${p.id}')" class="text-emerald-600 bg-emerald-50 p-2 rounded"><i data-lucide="edit" size="16"></i></button>
                    <button onclick="deleteProduct('${p.id}')" class="text-red-600 bg-red-50 p-2 rounded"><i data-lucide="trash-2" size="16"></i></button>
                </td>
            </tr>
        `;
    });
    lucide.createIcons();
}

// Product Management
window.openProductModal = () => {
    document.getElementById('prod-id').value = '';
    document.querySelectorAll('#modal-product input:not([type=hidden])').forEach(i => i.value = '');
    openModal(dom.modals.product);
};

window.saveProduct = () => {
    const id = document.getElementById('prod-id').value;
    const product = {
        id: id || crypto.randomUUID(),
        code: document.getElementById('prod-code').value,
        name: document.getElementById('prod-name').value,
        salePrice: parseFloat(document.getElementById('prod-price').value),
        purchasePrice: parseFloat(document.getElementById('prod-cost').value),
        quantity: parseInt(document.getElementById('prod-qty').value),
        lowStockThreshold: parseInt(document.getElementById('prod-alert').value) || 5
    };

    if(!product.code || !product.name) return alert('البيانات ناقصة');

    if(id) {
        const idx = state.products.findIndex(p => p.id === id);
        state.products[idx] = product;
    } else {
        state.products.push(product);
    }
    save('products');
    renderProductsTable();
    closeModal('modal-product');
};

window.editProduct = (id) => {
    const p = state.products.find(x => x.id === id);
    document.getElementById('prod-id').value = p.id;
    document.getElementById('prod-code').value = p.code;
    document.getElementById('prod-name').value = p.name;
    document.getElementById('prod-price').value = p.salePrice;
    document.getElementById('prod-cost').value = p.purchasePrice;
    document.getElementById('prod-qty').value = p.quantity;
    document.getElementById('prod-alert').value = p.lowStockThreshold;
    openModal(dom.modals.product);
};

window.deleteProduct = (id) => {
    if(confirm('حذف المنتج؟')) {
        state.products = state.products.filter(p => p.id !== id);
        save('products');
        renderProductsTable();
    }
};

// --- INVOICES PAGE ---
function renderInvoicesTable() {
    const tbody = document.getElementById('invoices-table-body');
    tbody.innerHTML = '';
    const search = document.getElementById('invoice-search').value.toLowerCase();
    
    state.invoices.filter(i => i.invoiceNumber.toLowerCase().includes(search) || i.customerName.toLowerCase().includes(search)).forEach(inv => {
        tbody.innerHTML += `
            <tr class="hover:bg-gray-50 border-b border-gray-100 ${inv.isRefunded ? 'bg-red-50' : ''}">
                <td class="p-4 font-bold">${inv.invoiceNumber}</td>
                <td class="p-4">${inv.customerName}</td>
                <td class="p-4 text-gray-500">${new Date(inv.date).toLocaleDateString()}</td>
                <td class="p-4 font-bold text-emerald-600">${inv.total.toFixed(2)}</td>
                <td class="p-4">${inv.isRefunded ? '<span class="text-red-600 font-bold text-xs">مسترجع</span>' : '<span class="text-emerald-600 font-bold text-xs">مكتمل</span>'}</td>
                <td class="p-4"><button onclick="viewInvoice('${inv.id}')" class="bg-white border border-gray-300 text-gray-600 px-3 py-1 rounded text-xs font-bold hover:bg-gray-100">عرض</button></td>
            </tr>
        `;
    });
    document.getElementById('invoice-search').oninput = renderInvoicesTable;
}

window.viewInvoice = (id) => {
    const inv = state.invoices.find(i => i.id === id);
    const content = document.getElementById('invoice-view-content');
    
    const itemsHtml = inv.items.map(i => `
        <div class="flex justify-between text-sm py-2 border-b border-gray-50">
            <span>${i.name} (x${i.qty})</span>
            <span class="font-bold">${(i.qty * i.salePrice).toFixed(2)}</span>
        </div>
    `).join('');

    content.innerHTML = `
        <div class="mb-4 text-center border-b pb-4">
            <h2 class="text-2xl font-black text-gray-800">${inv.invoiceNumber}</h2>
            <p class="text-gray-500">${new Date(inv.date).toLocaleString()}</p>
        </div>
        <div class="mb-4">
            <p><strong>العميل:</strong> ${inv.customerName}</p>
            <p><strong>الموظف:</strong> ${inv.employeeName}</p>
        </div>
        <div class="mb-4 bg-gray-50 p-4 rounded-lg">
            ${itemsHtml}
        </div>
        <div class="space-y-2">
            <div class="flex justify-between"><span>المجموع:</span> <span>${inv.subtotal.toFixed(2)}</span></div>
            <div class="flex justify-between text-red-500"><span>الخصم:</span> <span>-${inv.discountAmount.toFixed(2)}</span></div>
            <div class="flex justify-between"><span>الضريبة:</span> <span>${inv.tax.toFixed(2)}</span></div>
            <div class="flex justify-between text-xl font-black text-emerald-600 pt-2 border-t"><span>الإجمالي:</span> <span>${inv.total.toFixed(2)}</span></div>
        </div>
    `;

    // Refund logic
    const btnRefund = document.getElementById('btn-refund');
    if (!inv.isRefunded) {
        btnRefund.classList.remove('hidden');
        btnRefund.onclick = () => refund(id);
    } else {
        btnRefund.classList.add('hidden');
    }
    
    document.getElementById('btn-reprint').onclick = () => printInvoice(inv);
    openModal(dom.modals.invoiceView);
};

function refund(id) {
    if(confirm('استرجاع الفاتورة؟ سيتم إعادة الكميات للمخزن.')) {
        const inv = state.invoices.find(i => i.id === id);
        inv.isRefunded = true;
        // Restore stock
        inv.items.forEach(item => {
            const p = state.products.find(x => x.id === item.id);
            if(p) p.quantity += item.qty;
        });
        save('invoices');
        save('products');
        
        // Update customer balance (simplified)
        const cust = state.customers.find(c => c.phone === inv.customerPhone);
        if(cust) {
            cust.totalPurchases -= inv.total;
            save('customers');
        }

        renderInvoicesTable();
        closeModal('modal-invoice-view');
    }
}

// --- REPORTS ---
window.printReport = (type) => {
    const printArea = document.getElementById('report-print-area');
    let title = '';
    let rows = '';
    let header = '';

    if (type === 'sales') {
        title = 'تقرير المبيعات';
        header = '<tr><th>رقم الفاتورة</th><th>التاريخ</th><th>العميل</th><th>الإجمالي</th></tr>';
        rows = state.invoices.filter(i => !i.isRefunded).map(i => `
            <tr><td>${i.invoiceNumber}</td><td>${new Date(i.date).toLocaleDateString()}</td><td>${i.customerName}</td><td>${i.total.toFixed(2)}</td></tr>
        `).join('');
    } else if (type === 'inventory') {
        title = 'جرد المخزون';
        header = '<tr><th>الكود</th><th>المنتج</th><th>السعر</th><th>الكمية</th></tr>';
        rows = state.products.map(p => `
            <tr><td>${p.code}</td><td>${p.name}</td><td>${p.salePrice}</td><td>${p.quantity}</td></tr>
        `).join('');
    } else if (type === 'customers') {
        title = 'قائمة العملاء';
        header = '<tr><th>الاسم</th><th>الهاتف</th><th>إجمالي المشتريات</th></tr>';
        rows = state.customers.map(c => `
            <tr><td>${c.name}</td><td>${c.phone}</td><td>${c.totalPurchases.toFixed(2)}</td></tr>
        `).join('');
    }

    printArea.innerHTML = `
        <div class="report-header">
            ${state.settings.logo ? `<img src="${state.settings.logo}" style="height:60px" />` : ''}
            <h1>${state.settings.name}</h1>
            <h2>${title}</h2>
            <p>${new Date().toLocaleString()}</p>
        </div>
        <table class="report-table">
            <thead>${header}</thead>
            <tbody>${rows}</tbody>
        </table>
    `;
    window.print();
};

// --- UTILS ---
function openModal(el) {
    el.classList.remove('hidden');
    dom.modals.backdrop.classList.remove('hidden');
    dom.modals.backdrop.classList.add('opacity-100');
}

window.closeModal = (id) => {
    document.getElementById(id).classList.add('hidden');
    dom.modals.backdrop.classList.add('hidden');
    dom.modals.backdrop.classList.remove('opacity-100');
};

// --- SETTINGS ---
function loadSettingsForm() {
    document.getElementById('setting-store-name').value = state.settings.name;
    document.getElementById('setting-tax-number').value = state.settings.taxNumber;
    document.getElementById('setting-tax-percent').value = state.settings.taxPercentage;
}

window.saveSettings = () => {
    state.settings.name = document.getElementById('setting-store-name').value;
    state.settings.taxNumber = document.getElementById('setting-tax-number').value;
    state.settings.taxPercentage = parseFloat(document.getElementById('setting-tax-percent').value);
    save('settings');
    updateSettingsDisplay();
    alert('تم الحفظ');
};

function updateSettingsDisplay() {
    document.getElementById('store-name-display').textContent = state.settings.name;
    document.querySelectorAll('.store-currency').forEach(el => el.textContent = state.settings.currency);
}

// --- SETUP ---
function setupEventListeners() {
    // Mobile menu logic
    // Keyboard logic (Simple simulation)
    const kb = document.getElementById('virtual-keyboard');
    const keysContainer = document.getElementById('kb-keys');
    const toggleKbBtn = document.getElementById('toggle-keyboard');
    
    toggleKbBtn.onclick = () => {
        kb.classList.toggle('translate-y-full');
    };

    document.getElementById('kb-close').onclick = () => kb.classList.add('translate-y-full');

    const keys = ['1','2','3','4','5','6','7','8','9','0','Q','W','E','R','T','Y','U','I','O','P','A','S','D','F','G','H','J','K','L','Z','X','C','V','B','N','M'];
    const row1 = document.createElement('div');
    row1.className = "flex flex-wrap justify-center gap-1";
    keys.forEach(k => {
        const btn = document.createElement('button');
        btn.className = "w-10 h-12 bg-gray-100 rounded font-bold hover:bg-emerald-600 hover:text-white shadow";
        btn.textContent = k;
        btn.onclick = () => {
           const active = document.activeElement;
           if(active && active.tagName === 'INPUT') active.value += k;
        };
        row1.appendChild(btn);
    });
    keysContainer.appendChild(row1);
}

// Start
init();