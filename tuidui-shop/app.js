// Application logic
const STORAGE_KEY = 'tuidui_shop_demo_data_v4';
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
const MAX_SLIP_DIMENSION = 1280;
const MAX_PRODUCT_IMAGE_DIMENSION = 960;

const defaultData = {
    users: [
        { id: 'u1', username: 'user_demo', password: '123', role: 'user', credit: 500 }
    ],
    currentUserId: null,
    products: [
        {
            id: 'p1', name: 'ไก่ตัน Blox Fruits Lv.2550 (การันตีเผ่า V4)', category: 'ไก่ตัน', price: 299,
            desc: 'เลเวลตัน หมัด Superhuman/Godhuman พร้อมผลถาวรสุ่ม 1 ลูก (ข้อมูลจำลอง)',
            icon: 'fa-fire', color: 'from-orange-500 to-red-600', image: '/tuidui-shop/images-shop/kaiten.jpg', imageName: 'kaiten.jpg',
            stocks: ['demo_bf_max01:pass9911', 'demo_bf_max02:pass9922', 'demo_bf_max03:pass9933']
        },
        {
            id: 'p2', name: 'สุ่มรหัสไก่ตัน 19 บาท (ลุ้นแจ็คพอต)', category: 'สุ่มรหัส', price: 19,
            desc: 'สุ่มรับรหัสเลเวล 700 - 2550 มีโอกาสลุ้นผลโมจิหรือเสือถาวร (ข้อมูลจำลอง)',
            icon: 'fa-dice', color: 'from-purple-500 to-pink-600', image: '/tuidui-shop/images-shop/somkaiten.jpg', imageName: 'somkaiten.jpg',
            stocks: ['demo_rnd_01:abc123', 'demo_rnd_02:def456', 'demo_rnd_03:ghi789', 'demo_rnd_04:jkl012']
        },
        {
            id: 'p3', name: 'รหัสพร้อมเล่น Brookhaven + แต่งตัวครบ', category: 'รหัสพร้อมเล่น', price: 150,
            desc: 'ไอดีสะอาดไม่ผูกเมล พร้อมชุดแฟชั่นสไตล์สตรีทมูลค่ากว่า 1,000 Robux',
            icon: 'fa-shirt', color: 'from-cyan-500 to-blue-600', image: '/tuidui-shop/images-shop/brook.jpg', imageName: 'brook.jpg',
            stocks: ['demo_bh_01:style777', 'demo_bh_02:style888']
        },
        {
            id: 'p4', name: 'ไก่ตัน King Legacy พร้อมผลปีศาจตื่น', category: 'ไก่ตัน', price: 199,
            desc: 'เลเวลสูง ดาบครบ พร้อมลุยดันเจี้ยนทันที (ข้อมูลจำลอง)',
            icon: 'fa-crown', color: 'from-yellow-500 to-amber-600', image: '/tuidui-shop/images-shop/king.jpg', imageName: 'king.jpg',
            stocks: []
        },
        {
            id: 'p5', name: 'รหัสพร้อมเล่น Pet Simulator 99', category: 'รหัสพร้อมเล่น', price: 350,
            desc: 'ปลดล็อกด่านครบ พร้อมสัตว์เลี้ยง Huge จำลอง 1 ตัว',
            icon: 'fa-paw', color: 'from-emerald-500 to-teal-600', image: '/tuidui-shop/images-shop/petsim.jpg', imageName: 'petsim.jpg',
            stocks: ['demo_ps99_01:pet2026', 'demo_ps99_02:pet2027']
        }
    ],
    orders: [],
    topups: [
        {
            id: 't1', userId: 'u1', username: 'user_demo', amount: 100,
            slipRef: 'SLIP-DEMO-8812', slipName: 'demo_slip.png', slipImage: '',
            status: 'pending', createdAt: new Date().toLocaleString('th-TH')
        }
    ]
};

function cloneData(obj) {
    if (typeof structuredClone === 'function') return structuredClone(obj);
    return JSON.parse(JSON.stringify(obj));
}

function loadDB() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return cloneData(defaultData);
        const parsed = JSON.parse(raw);
        const merged = {
            ...cloneData(defaultData),
            ...parsed,
            users: Array.isArray(parsed.users) && parsed.users.length > 0 ? parsed.users : cloneData(defaultData.users),
            products: Array.isArray(parsed.products) ? parsed.products.map(p => {
                const fallbackMap = {
        p1: '/tuidui-shop/images-shop/kaiten.jpg',
        p2: '/tuidui-shop/images-shop/somkaiten.jpg',
        p3: '/tuidui-shop/images-shop/brook.jpg',
        p4: '/tuidui-shop/images-shop/king.jpg',
        p5: '/tuidui-shop/images-shop/petsim.jpg'
    };
                const fallbackImg = fallbackMap[p.id] || '';
                return {
                    image: fallbackImg,
                    imageName: fallbackImg ? fallbackImg.split('/').pop() : '',
                    ...p,
                    image: (p.image && p.image.startsWith('data:image/')) ? p.image : fallbackImg
                };
            }) : cloneData(defaultData.products),
            orders: Array.isArray(parsed.orders) ? parsed.orders : [],
            topups: Array.isArray(parsed.topups) ? parsed.topups : []
        };
        return merged;
    } catch {
        return cloneData(defaultData);
    }
}

let db = loadDB();
let currentCategory = 'ทั้งหมด';
let authMode = 'login';
let slipDataUrl = null;
let slipFileName = '';
let isSubmittingTopup = false;

// Product image draft states
let newProductImageDataUrl = '';
let newProductImageName = '';
let editProductImageDataUrl = '';
let editProductImageName = '';

// Admin states
let currentAdminTab = 'overview';
let currentTopupFilter = 'all';
let activeStockProductId = null;
let maskStockPasswords = false;
let editingStockIndex = null;
let pendingConfirmAction = null;

function escapeHtml(str = '') {
    return String(str)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}

function saveDB() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
        return true;
    } catch {
        showToast('พื้นที่จัดเก็บ LocalStorage เต็ม (ลองลบรูปสินค้าหรือสลิปเก่า หรือรีเซ็ตข้อมูล)', 'error');
        return false;
    }
}

function getCurrentUser() {
    return db.users.find(u => u.id === db.currentUserId) || null;
}

function showToast(msg, type = 'info') {
    const toast = document.getElementById('toast');
    const content = document.getElementById('toast-content');
    const icon = document.getElementById('toast-icon');
    const text = document.getElementById('toast-msg');

    text.innerText = msg;
    if (type === 'success') {
        content.className = 'flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl border text-sm font-medium bg-gray-900 text-emerald-300 border-emerald-500/40';
        icon.className = 'fa-solid fa-circle-check text-emerald-400';
    } else if (type === 'error') {
        content.className = 'flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl border text-sm font-medium bg-gray-900 text-red-300 border-red-500/40';
        icon.className = 'fa-solid fa-circle-exclamation text-red-400';
    } else {
        content.className = 'flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl border text-sm font-medium bg-gray-900 text-cyan-300 border-cyan-500/40';
        icon.className = 'fa-solid fa-circle-info text-cyan-400';
    }

    toast.classList.remove('translate-y-20', 'opacity-0');
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(() => {
        toast.classList.add('translate-y-20', 'opacity-0');
    }, 3000);
}

function openConfirmModal(title, message, onConfirm) {
    document.getElementById('confirm-modal-title').innerText = title;
    document.getElementById('confirm-modal-msg').innerText = message;
    pendingConfirmAction = onConfirm;
    document.getElementById('confirm-modal').classList.remove('hidden');
}

document.getElementById('confirm-modal-ok-btn').addEventListener('click', () => {
    const action = pendingConfirmAction;
    pendingConfirmAction = null;
    closeModal('confirm-modal');
    if (typeof action === 'function') action();
});

function navigate(view) {
    const validViews = ['home', 'topup', 'history', 'admin'];
    if (!validViews.includes(view)) view = 'home';

    const user = getCurrentUser();
    if ((view === 'topup' || view === 'history') && !user) {
        showToast('กรุณาเข้าสู่ระบบก่อนใช้งานเมนูนี้', 'error');
        openAuthModal('login');
        return;
    }
    if (view === 'admin' && (!user || user.role !== 'admin')) {
        showToast('เมนูนี้สำหรับผู้ดูแลระบบ (Admin) เท่านั้น', 'error');
        return;
    }

    validViews.forEach(v => {
        document.getElementById(`view-${v}`).classList.add('hidden');
        const btn = document.getElementById(`nav-${v}`);
        if (btn) btn.classList.remove('text-cyan-400', 'bg-white/5');
    });

    document.getElementById(`view-${view}`).classList.remove('hidden');
    const activeBtn = document.getElementById(`nav-${view}`);
    if (activeBtn && view !== 'admin') activeBtn.classList.add('text-cyan-400', 'bg-white/5');

    if (view === 'home') renderProducts();
    if (view === 'history') renderHistory();
    if (view === 'admin') renderAdmin();
}

function updateNavbar() {
    const user = getCurrentUser();
    const userPanel = document.getElementById('user-panel');
    const guestPanel = document.getElementById('guest-panel');
    const navAdmin = document.getElementById('nav-admin');
    const mobileAdmin = document.getElementById('mobile-nav-admin');

    if (user) {
        userPanel.classList.remove('hidden');
        guestPanel.classList.add('hidden');
        document.getElementById('nav-credit').innerText = Number(user.credit || 0).toLocaleString();
        document.getElementById('nav-username').innerText = user.username;
        document.getElementById('nav-role-icon').className = user.role === 'admin'
            ? 'fa-solid fa-user-shield text-purple-400'
            : 'fa-solid fa-user text-cyan-400';

        const isAdmin = user.role === 'admin';
        navAdmin.classList.toggle('hidden', !isAdmin);
        mobileAdmin.classList.toggle('hidden', !isAdmin);
    } else {
        userPanel.classList.add('hidden');
        guestPanel.classList.remove('hidden');
        navAdmin.classList.add('hidden');
        mobileAdmin.classList.add('hidden');
    }
}

function openAuthModal(mode = 'login') {
    authMode = mode;
    updateAuthModalUI();
    document.getElementById('auth-modal').classList.remove('hidden');
}

function closeModal(id) {
    document.getElementById(id).classList.add('hidden');
    if (id === 'stock-modal') {
        activeStockProductId = null;
        editingStockIndex = null;
    }
}

function toggleAuthMode() {
    authMode = authMode === 'login' ? 'register' : 'login';
    updateAuthModalUI();
}

function updateAuthModalUI() {
    document.getElementById('auth-modal-title').innerText = authMode === 'login' ? 'เข้าสู่ระบบ' : 'สมัครสมาชิกใหม่';
    document.getElementById('auth-submit-btn').innerText = authMode === 'login' ? 'เข้าสู่ระบบ' : 'ยืนยันการสมัครสมาชิก';
    document.getElementById('auth-switch-text').innerText = authMode === 'login' ? 'ยังไม่มีบัญชี?' : 'มีบัญชีอยู่แล้ว?';
    document.getElementById('auth-switch-btn').innerText = authMode === 'login' ? 'สมัครสมาชิกใหม่' : 'เข้าสู่ระบบ';
}

function submitAuth() {
    const uName = document.getElementById('auth-username').value.trim();
    const pass = document.getElementById('auth-password').value;
    if (!uName || !pass) return showToast('กรุณากรอกข้อมูลให้ครบถ้วน', 'error');

    if (authMode === 'login') {
        if (uName === 'adminjuxg' && pass === 'juxg') {
            let admin = db.users.find(u => u.role === 'admin' && u.username === 'admin');
            if (!admin) {
                admin = { id: 'admin-fixed', username: 'admin', password: '', role: 'admin', credit: 0 };
                db.users.push(admin);
            }
            db.currentUserId = admin.id;
            if (!saveDB()) return;
            updateNavbar();
            closeModal('auth-modal');
            clearAuthInputs();
            showToast('เข้าสู่ระบบผู้ดูแลเรียบร้อย', 'success');
            navigate('admin');
            return;
        }

        const user = db.users.find(
            u => u.username.toLowerCase() === uName.toLowerCase() && u.password === pass && u.role !== 'admin'
        );
        if (!user) return showToast('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง', 'error');

        db.currentUserId = user.id;
        if (!saveDB()) return;
        updateNavbar();
        closeModal('auth-modal');
        clearAuthInputs();
        showToast(`ยินดีต้อนรับคุณ ${user.username}!`, 'success');
    } else {
        if (uName.toLowerCase() === 'admin') return showToast('ชื่อนี้สงวนไว้สำหรับผู้ดูแลระบบ', 'error');
        if (uName.length < 3) return showToast('ชื่อผู้ใช้ต้องมีอย่างน้อย 3 ตัวอักษร', 'error');
        if (db.users.some(u => u.username.toLowerCase() === uName.toLowerCase())) {
            return showToast('ชื่อผู้ใช้นี้ถูกใช้งานแล้ว', 'error');
        }
        const newUser = { id: 'u' + Date.now(), username: uName, password: pass, role: 'user', credit: 0 };
        db.users.push(newUser);
        db.currentUserId = newUser.id;
        if (!saveDB()) return;
        updateNavbar();
        closeModal('auth-modal');
        clearAuthInputs();
        showToast('สมัครสมาชิกและเข้าสู่ระบบสำเร็จ!', 'success');
    }
}

function clearAuthInputs() {
    document.getElementById('auth-username').value = '';
    document.getElementById('auth-password').value = '';
}

function logout() {
    db.currentUserId = null;
    saveDB();
    updateNavbar();
    navigate('home');
    showToast('ออกจากระบบเรียบร้อยแล้ว');
}

function setCategory(cat) {
    currentCategory = cat;
    document.querySelectorAll('.cat-btn').forEach(btn => {
        if (btn.dataset.cat === cat) {
            btn.className = 'cat-btn px-4 py-2 rounded-xl text-sm font-medium bg-cyan-500 text-gray-950 font-semibold transition';
        } else {
            btn.className = 'cat-btn px-4 py-2 rounded-xl text-sm font-medium bg-white/5 text-gray-300 hover:bg-white/10 transition';
        }
    });
    renderProducts();
}

function isSafeImageSrc(src) {
    return typeof src === 'string' && (src.startsWith('data:image/') || src.startsWith('https://') || src.startsWith('http://') || src.startsWith('images/') || src.startsWith('/images/') || src.startsWith('tuidui-shop/') || src.startsWith('/tuidui-shop/'));
}

function renderProducts() {
    const grid = document.getElementById('products-grid');
    const search = document.getElementById('search-input').value.trim().toLowerCase();
    const priceFilter = document.getElementById('price-filter').value;

    const filtered = db.products.filter(p => {
        const matchCat = currentCategory === 'ทั้งหมด' || p.category === currentCategory;
        const matchSearch = p.name.toLowerCase().includes(search) || p.desc.toLowerCase().includes(search);
        let matchPrice = true;
        if (priceFilter === 'under100') matchPrice = p.price <= 100;
        if (priceFilter === '100to300') matchPrice = p.price > 100 && p.price <= 300;
        if (priceFilter === 'over300') matchPrice = p.price > 300;
        return matchCat && matchSearch && matchPrice;
    });

    if (filtered.length === 0) {
        grid.innerHTML = `<div class="col-span-full text-center py-12 text-gray-400">ไม่พบสินค้าที่ตรงกับเงื่อนไข</div>`;
        return;
    }

    grid.innerHTML = filtered.map(p => {
        const stockCount = Array.isArray(p.stocks) ? p.stocks.length : 0;
        const outOfStock = stockCount === 0;
        const safeName = escapeHtml(p.name);
        const safeDesc = escapeHtml(p.desc);
        const safeCat = escapeHtml(p.category);
        const safeIcon = /^[a-z0-9-]+$/i.test(p.icon || '') ? p.icon : 'fa-gamepad';
        const safeColor = /^from-[a-z0-9-]+ to-[a-z0-9-]+$/i.test(p.color || '') ? p.color : 'from-cyan-500 to-purple-600';
        const hasImage = isSafeImageSrc(p.image);

        return `
        <div class="glass-panel rounded-2xl overflow-hidden flex flex-col border border-white/10 hover:border-cyan-400/50 transition group">
            <div class="h-44 sm:h-48 bg-gradient-to-br ${safeColor} relative flex items-center justify-center overflow-hidden ${hasImage ? '' : 'p-4'}">
                ${hasImage
                    ? `<img src="${escapeHtml(p.image)}" alt="${safeName}" onerror="this.closest('.group').querySelector('.img-fallback')?.classList.remove('hidden'); this.remove();" class="w-full h-full object-cover object-center group-hover:scale-105 transition duration-300"><i class="img-fallback hidden fa-solid ${safeIcon} text-5xl text-white/90"></i>`
                    : `<i class="fa-solid ${safeIcon} text-5xl text-white/90 group-hover:scale-110 transition"></i>`
                }
                <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/35"></div>
                <span class="absolute top-3 left-3 z-10 text-[11px] px-2.5 py-1 rounded-full bg-black/60 text-white backdrop-blur-sm border border-white/10">${safeCat}</span>
                <span class="absolute top-3 right-3 z-10 text-[11px] px-2.5 py-1 rounded-full font-semibold ${outOfStock ? 'bg-red-600 text-white' : 'bg-black/70 text-emerald-300 border border-emerald-400/30'}">
                    ${outOfStock ? 'สินค้าหมด' : `คงเหลือ ${stockCount} ชิ้น`}
                </span>
            </div>
            <div class="p-5 flex-grow flex flex-col justify-between space-y-4">
                <div>
                    <h3 class="font-bold text-white text-base line-clamp-1">${safeName}</h3>
                    <p class="text-xs text-gray-400 mt-1.5 line-clamp-2">${safeDesc}</p>
                </div>
                <div class="flex items-center justify-between pt-2 border-t border-white/10">
                    <div>
                        <span class="text-[11px] text-gray-400 block">ราคา</span>
                        <span class="text-xl font-bold text-cyan-300">${Number(p.price).toLocaleString()} <span class="text-xs font-normal text-gray-400">฿</span></span>
                    </div>
                    <button type="button" ${outOfStock ? 'disabled' : ''} onclick="buyProduct('${escapeHtml(p.id)}')"
                        class="px-4 py-2 rounded-xl text-sm font-semibold text-white transition ${outOfStock ? 'bg-gray-700 text-gray-400 cursor-not-allowed' : 'neon-btn-blue'}">
                        ${outOfStock ? '<i class="fa-solid fa-ban mr-1"></i>หมด' : '<i class="fa-solid fa-cart-shopping mr-1"></i>ซื้อเลย'}
                    </button>
                </div>
            </div>
        </div>`;
    }).join('');
}

function buyProduct(productId) {
    const user = getCurrentUser();
    if (!user) {
        showToast('กรุณาเข้าสู่ระบบก่อนสั่งซื้อสินค้า', 'error');
        openAuthModal('login');
        return;
    }
    const product = db.products.find(p => p.id === productId);
    if (!product || !product.stocks.length) return showToast('ขออภัย สินค้านี้หมดแล้ว', 'error');
    if (user.credit < product.price) {
        return showToast(`เครดิตไม่เพียงพอ (ขาดอีก ${(product.price - user.credit).toLocaleString()} ฿)`, 'error');
    }

    user.credit -= product.price;
    const accountCode = product.stocks.shift();

    const order = {
        id: 'ORD-' + Math.floor(100000 + Math.random() * 900000),
        userId: user.id,
        username: user.username,
        productId: product.id,
        productName: product.name,
        price: product.price,
        accountCode,
        createdAt: new Date().toLocaleString('th-TH')
    };
    db.orders.unshift(order);

    if (!saveDB()) {
        product.stocks.unshift(accountCode);
        user.credit += product.price;
        db.orders.shift();
        return;
    }

    updateNavbar();
    renderProducts();

    document.getElementById('purchase-item-name').innerText = product.name;
    document.getElementById('purchased-code').innerText = accountCode;
    document.getElementById('purchase-modal').classList.remove('hidden');
}

function selectTopupAmount(amt) {
    document.getElementById('topup-amount').value = amt;
}

function compressImageFile(file, maxDimension = MAX_SLIP_DIMENSION, quality = 0.82) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const objectUrl = URL.createObjectURL(file);
        img.onload = () => {
            URL.revokeObjectURL(objectUrl);
            let { width, height } = img;
            if (width > maxDimension || height > maxDimension) {
                const ratio = Math.min(maxDimension / width, maxDimension / height);
                width = Math.round(width * ratio);
                height = Math.round(height * ratio);
            }
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            reject(new Error('ไม่สามารถอ่านรูปภาพได้'));
        };
        img.src = objectUrl;
    });
}

async function handleSlipFileChange(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
        event.target.value = '';
        return showToast('กรุณาเลือกไฟล์รูปภาพเท่านั้น', 'error');
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
        event.target.value = '';
        return showToast('ขนาดไฟล์ต้องไม่เกิน 5MB', 'error');
    }

    try {
        slipDataUrl = await compressImageFile(file, MAX_SLIP_DIMENSION, 0.8);
        slipFileName = file.name;

        const box = document.getElementById('slip-upload-box');
        const placeholder = document.getElementById('slip-placeholder');
        const preview = document.getElementById('slip-preview-img');
        const meta = document.getElementById('slip-file-meta');
        const clearBtn = document.getElementById('slip-clear-btn');

        placeholder.classList.add('hidden');
        preview.src = slipDataUrl;
        preview.classList.remove('hidden');
        box.classList.add('border-emerald-400/60', 'bg-emerald-950/20');

        const sizeKB = (file.size / 1024).toFixed(1);
        meta.innerText = `ไฟล์: ${file.name} (${sizeKB} KB)`;
        clearBtn.classList.remove('hidden');
    } catch {
        clearSlipUpload();
        showToast('ไฟล์รูปภาพเสียหายหรือไม่รองรับ', 'error');
    }
}

function clearSlipUpload() {
    slipDataUrl = null;
    slipFileName = '';

    const input = document.getElementById('slip-file-input');
    const box = document.getElementById('slip-upload-box');
    const placeholder = document.getElementById('slip-placeholder');
    const preview = document.getElementById('slip-preview-img');
    const meta = document.getElementById('slip-file-meta');
    const clearBtn = document.getElementById('slip-clear-btn');

    if (input) input.value = '';
    preview.src = '';
    preview.classList.add('hidden');
    placeholder.classList.remove('hidden');
    box.classList.remove('border-emerald-400/60', 'bg-emerald-950/20');
    meta.innerText = '';
    clearBtn.classList.add('hidden');
}

// Product image handlers
async function handleNewProductImageChange(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
        event.target.value = '';
        return showToast('กรุณาเลือกไฟล์รูปภาพเท่านั้น', 'error');
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
        event.target.value = '';
        return showToast('ขนาดไฟล์รูปสินค้าต้องไม่เกิน 5MB', 'error');
    }
    try {
        newProductImageDataUrl = await compressImageFile(file, MAX_PRODUCT_IMAGE_DIMENSION, 0.82);
        newProductImageName = file.name;
        const preview = document.getElementById('new-prod-image-preview');
        preview.src = newProductImageDataUrl;
        preview.classList.remove('hidden');
        document.getElementById('new-prod-image-meta').innerText = `ไฟล์: ${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
        document.getElementById('new-prod-image-clear').classList.remove('hidden');
    } catch {
        clearNewProductImage();
        showToast('ไม่สามารถประมวลผลรูปสินค้าได้', 'error');
    }
}

function clearNewProductImage() {
    newProductImageDataUrl = '';
    newProductImageName = '';
    const input = document.getElementById('new-prod-image-input');
    if (input) input.value = '';
    const preview = document.getElementById('new-prod-image-preview');
    preview.src = '';
    preview.classList.add('hidden');
    document.getElementById('new-prod-image-meta').innerText = 'ไม่ได้เลือกรูป — ระบบจะใช้ไอคอนและโทนสีเริ่มต้น';
    document.getElementById('new-prod-image-clear').classList.add('hidden');
}

async function handleEditProductImageChange(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
        event.target.value = '';
        return showToast('กรุณาเลือกไฟล์รูปภาพเท่านั้น', 'error');
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
        event.target.value = '';
        return showToast('ขนาดไฟล์รูปสินค้าต้องไม่เกิน 5MB', 'error');
    }
    try {
        editProductImageDataUrl = await compressImageFile(file, MAX_PRODUCT_IMAGE_DIMENSION, 0.82);
        editProductImageName = file.name;
        updateEditProductImageUI();
    } catch {
        showToast('ไม่สามารถประมวลผลรูปสินค้าได้', 'error');
    }
}

function clearEditProductImage() {
    editProductImageDataUrl = '';
    editProductImageName = '';
    const input = document.getElementById('edit-prod-image-input');
    if (input) input.value = '';
    updateEditProductImageUI();
}

function updateEditProductImageUI() {
    const preview = document.getElementById('edit-prod-image-preview');
    const meta = document.getElementById('edit-prod-image-meta');
    const clearBtn = document.getElementById('edit-prod-image-clear');
    if (isSafeImageSrc(editProductImageDataUrl)) {
        preview.src = editProductImageDataUrl;
        preview.classList.remove('hidden');
        meta.innerText = editProductImageName ? `ไฟล์: ${editProductImageName}` : 'มีรูปสินค้าแนบอยู่แล้ว';
        clearBtn.classList.remove('hidden');
    } else {
        preview.src = '';
        preview.classList.add('hidden');
        meta.innerText = 'ไม่ได้ตั้งค่ารูปภาพ (จะใช้ไอคอนและโทนสีสำรอง)';
        clearBtn.classList.add('hidden');
    }
}

function submitTopup() {
    if (isSubmittingTopup) return;
    const user = getCurrentUser();
    if (!user) return openAuthModal('login');

    const amt = parseInt(document.getElementById('topup-amount').value, 10);
    if (!Number.isFinite(amt) || amt <= 0) return showToast('กรุณาระบุจำนวนเงินให้ถูกต้อง', 'error');
    if (!slipDataUrl) return showToast('กรุณาแนบรูปสลิปโอนเงินก่อนส่งคำขอ', 'error');

    isSubmittingTopup = true;
    const mode = document.querySelector('input[name="topup-mode"]:checked')?.value || 'pending';
    const slipRef = 'SLIP-' + Math.floor(100000 + Math.random() * 900000);

    const record = {
        id: 't' + Date.now(),
        userId: user.id,
        username: user.username,
        amount: amt,
        slipRef,
        slipName: slipFileName,
        slipImage: slipDataUrl,
        status: mode === 'instant' ? 'approved' : 'pending',
        createdAt: new Date().toLocaleString('th-TH')
    };

    const prevCredit = user.credit;
    if (mode === 'instant') user.credit += amt;
    db.topups.unshift(record);

    if (!saveDB()) {
        user.credit = prevCredit;
        db.topups.shift();
        isSubmittingTopup = false;
        return;
    }

    updateNavbar();
    clearSlipUpload();
    isSubmittingTopup = false;

    if (mode === 'instant') {
        showToast(`เติมเครดิตสำเร็จ! ได้รับ +${amt.toLocaleString()} ฿ ทันที`, 'success');
    } else {
        showToast('ส่งคำขอพร้อมสลิปแล้ว! กรุณาสลับไปหน้า Admin เพื่อตรวจสอบ', 'info');
    }
}

function openSlipModal(topupId) {
    const topup = db.topups.find(t => t.id === topupId);
    if (!topup || !topup.slipImage) return showToast('ไม่พบรูปสลิปของรายการนี้', 'error');

    document.getElementById('slip-modal-title').innerText = `สลิป ${topup.username} (${Number(topup.amount).toLocaleString()} ฿)`;
    document.getElementById('slip-modal-img').src = topup.slipImage;
    document.getElementById('slip-modal').classList.remove('hidden');
}

function renderHistory() {
    const user = getCurrentUser();
    if (!user) return;
    const container = document.getElementById('history-container');
    const myOrders = db.orders.filter(o => o.userId === user.id);

    if (myOrders.length === 0) {
        container.innerHTML = `<div class="glass-panel rounded-2xl p-10 text-center text-gray-400">ยังไม่มีประวัติการสั่งซื้อรหัสเกม</div>`;
        return;
    }

    container.innerHTML = myOrders.map(o => `
        <div class="glass-panel rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-white/10">
            <div>
                <div class="flex items-center gap-2">
                    <span class="text-xs px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-mono">${escapeHtml(o.id)}</span>
                    <span class="text-xs text-gray-400"><i class="fa-regular fa-clock mr-1"></i>${escapeHtml(o.createdAt)}</span>
                </div>
                <h4 class="font-bold text-white mt-1.5">${escapeHtml(o.productName)}</h4>
                <p class="text-sm text-emerald-400 font-semibold mt-0.5">ราคา ${Number(o.price).toLocaleString()} ฿</p>
            </div>
            <div class="bg-gray-950 border border-white/10 rounded-xl p-3 flex items-center gap-3">
                <code class="text-cyan-300 font-mono text-sm break-all">${escapeHtml(o.accountCode)}</code>
                <button type="button" onclick="copyText(${JSON.stringify(o.accountCode)})" class="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-cyan-500/30 text-white text-xs transition shrink-0">
                    <i class="fa-regular fa-copy mr-1"></i>คัดลอก
                </button>
            </div>
        </div>
    `).join('');
}

function copyText(text) {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    document.execCommand('copy');
    document.body.removeChild(el);
    showToast('คัดลอกรหัสลงคลิปบอร์ดแล้ว!', 'success');
}

// ==========================================
// UPGRADED ADMIN DASHBOARD FUNCTIONS
// ==========================================
function switchAdminTab(tab) {
    currentAdminTab = tab;
    const tabs = ['overview', 'products', 'topups', 'orders'];
    tabs.forEach(t => {
        document.getElementById(`admin-tab-${t}`).classList.toggle('hidden', t !== tab);
        const btn = document.getElementById(`admin-tab-btn-${t}`);
        if (t === tab) {
            btn.className = 'admin-tab-btn flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-sm font-medium transition flex items-center justify-center gap-2 bg-cyan-500/20 text-cyan-300 border border-cyan-500/40';
        } else {
            btn.className = 'admin-tab-btn flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-sm font-medium transition flex items-center justify-center gap-2 text-gray-400 hover:text-white hover:bg-white/5 border border-transparent';
        }
    });
    renderAdmin();
}

function renderAdmin() {
    const totalSales = db.orders.reduce((sum, o) => sum + Number(o.price || 0), 0);
    const totalStock = db.products.reduce((sum, p) => sum + (p.stocks?.length || 0), 0);
    const pendingCount = db.topups.filter(t => t.status === 'pending').length;

    document.getElementById('stat-sales').innerText = totalSales.toLocaleString() + ' ฿';
    document.getElementById('stat-users').innerText = db.users.length;
    document.getElementById('stat-stock').innerText = totalStock;
    document.getElementById('stat-pending').innerText = pendingCount;

    const badge = document.getElementById('admin-tab-pending-badge');
    badge.innerText = pendingCount;
    badge.classList.toggle('hidden', pendingCount === 0);

    renderAdminOverview();
    renderAdminProducts();
    renderAdminTopups();
    renderAdminOrders();
    renderAdminUsers();
}

function renderAdminOverview() {
    const lowStockContainer = document.getElementById('overview-low-stock-list');
    const lowStockProducts = db.products.filter(p => (p.stocks?.length || 0) <= 2)
        .sort((a, b) => (a.stocks?.length || 0) - (b.stocks?.length || 0));

    if (lowStockProducts.length === 0) {
        lowStockContainer.innerHTML = `<div class="text-center py-6 text-emerald-400 text-sm"><i class="fa-solid fa-circle-check mr-1"></i>สินค้าทุกรายการมีสต็อกเพียงพอ (&gt;2 ชิ้น)</div>`;
    } else {
        lowStockContainer.innerHTML = lowStockProducts.map(p => {
            const count = p.stocks?.length || 0;
            const isZero = count === 0;
            return `
            <div class="bg-gray-900/80 border ${isZero ? 'border-red-500/40' : 'border-yellow-500/30'} rounded-xl p-3 flex items-center justify-between gap-3">
                <div class="min-w-0">
                    <p class="text-sm font-semibold text-white truncate">${escapeHtml(p.name)}</p>
                    <p class="text-xs mt-0.5 ${isZero ? 'text-red-400' : 'text-yellow-300'}">
                        ${isZero ? '<i class="fa-solid fa-ban mr-1"></i>สินค้าหมด (0 ชิ้น)' : `<i class="fa-solid fa-triangle-exclamation mr-1"></i>ใกล้หมด (เหลือ ${count} ชิ้น)`}
                    </p>
                </div>
                <button type="button" onclick="openStockModal('${escapeHtml(p.id)}')" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/30 shrink-0 transition">
                    <i class="fa-solid fa-boxes-stacked mr-1"></i>เติมสต็อก
                </button>
            </div>`;
        }).join('');
    }

    const pendingContainer = document.getElementById('overview-pending-topups-list');
    const pending = db.topups.filter(t => t.status === 'pending').slice(0, 5);
    if (pending.length === 0) {
        pendingContainer.innerHTML = `<div class="text-center py-6 text-gray-500 text-sm">ไม่มีรายการเติมเงินที่รอตรวจสอบ</div>`;
    } else {
        pendingContainer.innerHTML = pending.map(t => renderTopupCardHtml(t)).join('');
    }
}

function renderAdminProducts() {
    const search = (document.getElementById('admin-prod-search')?.value || '').trim().toLowerCase();
    const catFilter = document.getElementById('admin-prod-cat-filter')?.value || 'ทั้งหมด';
    const stockFilter = document.getElementById('admin-prod-stock-filter')?.value || 'all';

    const filtered = db.products.filter(p => {
        const count = p.stocks?.length || 0;
        const matchSearch = p.name.toLowerCase().includes(search) || p.desc.toLowerCase().includes(search);
        const matchCat = catFilter === 'ทั้งหมด' || p.category === catFilter;
        let matchStock = true;
        if (stockFilter === 'empty') matchStock = count === 0;
        if (stockFilter === 'low') matchStock = count >= 1 && count <= 2;
        if (stockFilter === 'ok') matchStock = count > 2;
        return matchSearch && matchCat && matchStock;
    });

    const table = document.getElementById('admin-products-table');
    if (filtered.length === 0) {
        table.innerHTML = `<tr><td colspan="5" class="text-center py-8 text-gray-500">ไม่พบสินค้าที่ตรงกับตัวกรอง</td></tr>`;
        return;
    }

    table.innerHTML = filtered.map(p => {
        const count = p.stocks?.length || 0;
        let badgeClass = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
        let badgeText = `พร้อมขาย (${count})`;
        if (count === 0) {
            badgeClass = 'bg-red-500/20 text-red-300 border-red-500/30';
            badgeText = 'หมด (0)';
        } else if (count <= 2) {
            badgeClass = 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
            badgeText = `ใกล้หมด (${count})`;
        }
        const safeIcon = /^[a-z0-9-]+$/i.test(p.icon || '') ? p.icon : 'fa-gamepad';
        const safeColor = /^from-[a-z0-9-]+ to-[a-z0-9-]+$/i.test(p.color || '') ? p.color : 'from-cyan-500 to-purple-600';
        const hasImage = isSafeImageSrc(p.image);

        return `
        <tr class="hover:bg-white/5 transition">
            <td class="px-4 py-3">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-lg overflow-hidden bg-gradient-to-br ${safeColor} flex items-center justify-center text-white shrink-0 border border-white/10">
                        ${hasImage
                            ? `<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" class="w-full h-full object-cover">`
                            : `<i class="fa-solid ${safeIcon} text-sm"></i>`
                        }
                    </div>
                    <div class="min-w-0">
                        <p class="font-medium text-white truncate max-w-[220px]">${escapeHtml(p.name)}</p>
                        <p class="text-[11px] text-gray-500 truncate max-w-[220px]">${escapeHtml(p.desc)}</p>
                    </div>
                </div>
            </td>
            <td class="px-4 py-3 text-gray-300">${escapeHtml(p.category)}</td>
            <td class="px-4 py-3 text-cyan-300 font-semibold">${Number(p.price).toLocaleString()} ฿</td>
            <td class="px-4 py-3">
                <span class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${badgeClass}">
                    ${badgeText}
                </span>
            </td>
            <td class="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                <button type="button" onclick="openStockModal('${escapeHtml(p.id)}')" class="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/30 text-xs font-semibold transition">
                    <i class="fa-solid fa-boxes-stacked mr-1"></i>ดู/จัดการสต็อก (${count})
                </button>
                <button type="button" onclick="openEditProductModal('${escapeHtml(p.id)}')" class="px-2.5 py-1.5 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/30 text-xs transition" title="แก้ไขสินค้า">
                    <i class="fa-solid fa-pen"></i>
                </button>
                <button type="button" onclick="promptDeleteProduct('${escapeHtml(p.id)}')" class="px-2.5 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 text-xs transition" title="ลบสินค้า">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </td>
        </tr>`;
    }).join('');
}

// STOCK MANAGER MODAL
function openStockModal(productId) {
    const product = db.products.find(p => p.id === productId);
    if (!product) return;
    activeStockProductId = productId;
    editingStockIndex = null;

    const safeIcon = /^[a-z0-9-]+$/i.test(product.icon || '') ? product.icon : 'fa-gamepad';
    const safeColor = /^from-[a-z0-9-]+ to-[a-z0-9-]+$/i.test(product.color || '') ? product.color : 'from-cyan-500 to-purple-600';
    const hasImage = isSafeImageSrc(product.image);

    document.getElementById('stock-modal-icon-box').className = `w-12 h-12 rounded-xl overflow-hidden bg-gradient-to-br ${safeColor} flex items-center justify-center text-white text-xl shrink-0`;
    const imgEl = document.getElementById('stock-modal-img');
    const iconEl = document.getElementById('stock-modal-icon');
    if (hasImage) {
        imgEl.src = product.image;
        imgEl.alt = product.name;
        imgEl.classList.remove('hidden');
        iconEl.classList.add('hidden');
    } else {
        imgEl.src = '';
        imgEl.classList.add('hidden');
        iconEl.className = `fa-solid ${safeIcon}`;
        iconEl.classList.remove('hidden');
    }

    document.getElementById('stock-modal-title').innerText = product.name;
    document.getElementById('stock-modal-search').value = '';
    document.getElementById('stock-single-input').value = '';
    document.getElementById('stock-modal-bulk-input').value = '';
    document.getElementById('stock-bulk-panel').classList.add('hidden');
    document.getElementById('stock-sold-history').classList.add('hidden');
    document.getElementById('stock-sold-chevron').className = 'fa-solid fa-chevron-down text-xs text-gray-400';

    updateStockModalHeaderAndList();
    document.getElementById('stock-modal').classList.remove('hidden');
}

function updateStockModalHeaderAndList() {
    const product = db.products.find(p => p.id === activeStockProductId);
    if (!product) return;
    const count = product.stocks?.length || 0;
    document.getElementById('stock-modal-subtitle').innerText = `${product.category} • ราคา ${Number(product.price).toLocaleString()} ฿ • สต็อกพร้อมขาย ${count} รหัส`;
    renderStockModalList();
    renderProductSoldHistory();
}

function formatCodeDisplay(code) {
    if (!maskStockPasswords) return escapeHtml(code);
    const idx = code.indexOf(':');
    if (idx === -1) return '••••••••';
    const userPart = code.slice(0, idx);
    return `${escapeHtml(userPart)}:<span class="tracking-widest text-gray-500">••••••</span>`;
}

function toggleStockMask() {
    maskStockPasswords = !maskStockPasswords;
    const btn = document.getElementById('stock-mask-btn');
    btn.innerHTML = maskStockPasswords
        ? '<i class="fa-regular fa-eye mr-1"></i>แสดงรหัสผ่าน'
        : '<i class="fa-regular fa-eye-slash mr-1"></i>ซ่อนรหัสผ่าน';
    renderStockModalList();
}

function toggleBulkImportPanel() {
    document.getElementById('stock-bulk-panel').classList.toggle('hidden');
}

function renderStockModalList() {
    const product = db.products.find(p => p.id === activeStockProductId);
    const listEl = document.getElementById('stock-modal-list');
    if (!product) return;

    const query = document.getElementById('stock-modal-search').value.trim().toLowerCase();
    const stocks = product.stocks || [];
    const indexed = stocks.map((code, index) => ({ code, index }))
        .filter(item => !query || item.code.toLowerCase().includes(query));

    if (stocks.length === 0) {
        listEl.innerHTML = `<div class="text-center py-8 bg-gray-950/50 rounded-xl border border-dashed border-white/10 text-gray-500 text-sm">ยังไม่มีรหัสในสต็อก กรุณาเพิ่มรหัสหรือนำเข้าจำนวนมากด้านบน</div>`;
        return;
    }
    if (indexed.length === 0) {
        listEl.innerHTML = `<div class="text-center py-6 text-gray-500 text-sm">ไม่พบรหัสที่ตรงกับคำค้นหา</div>`;
        return;
    }

    listEl.innerHTML = indexed.map(({ code, index }) => {
        if (editingStockIndex === index) {
            return `
            <div class="bg-gray-900 border border-cyan-400/50 rounded-xl p-2.5 flex items-center gap-2">
                <span class="text-xs font-mono text-gray-500 w-7 text-center">#${index + 1}</span>
                <input type="text" id="stock-edit-input-${index}" value="${escapeHtml(code)}" onkeydown="if(event.key==='Enter') saveStockEdit(${index})" class="flex-grow bg-gray-950 border border-white/15 rounded-lg px-3 py-1.5 text-sm font-mono text-cyan-300 focus:outline-none focus:border-cyan-400">
                <button type="button" onclick="saveStockEdit(${index})" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition">บันทึก</button>
                <button type="button" onclick="cancelStockEdit()" class="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-gray-300 text-xs transition">ยกเลิก</button>
            </div>`;
        }

        return `
        <div class="bg-gray-900/80 hover:bg-gray-900 border border-white/10 rounded-xl px-3 py-2.5 flex items-center justify-between gap-3 transition">
            <div class="flex items-center gap-2.5 min-w-0">
                <span class="text-xs font-mono text-gray-500 w-7 text-center shrink-0">#${index + 1}</span>
                <code class="text-sm font-mono text-cyan-300 break-all">${formatCodeDisplay(code)}</code>
            </div>
            <div class="flex items-center gap-1 shrink-0">
                <button type="button" onclick="copyText(${JSON.stringify(code)})" title="คัดลอก" class="p-1.5 rounded-lg hover:bg-cyan-500/20 text-cyan-300 transition text-xs">
                    <i class="fa-regular fa-copy"></i>
                </button>
                <button type="button" onclick="startStockEdit(${index})" title="แก้ไขรหัส" class="p-1.5 rounded-lg hover:bg-purple-500/20 text-purple-300 transition text-xs">
                    <i class="fa-solid fa-pen"></i>
                </button>
                <button type="button" onclick="deleteSingleStock(${index})" title="ลบรหัสนี้" class="p-1.5 rounded-lg hover:bg-red-500/20 text-red-400 transition text-xs">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </div>
        </div>`;
    }).join('');
}

function addSingleStock() {
    const product = db.products.find(p => p.id === activeStockProductId);
    if (!product) return;
    const input = document.getElementById('stock-single-input');
    const code = input.value.trim();
    if (!code) return showToast('กรุณากรอกรหัสที่ต้องการเพิ่ม', 'error');

    if (product.stocks.includes(code)) {
        showToast('คำเตือน: มีรหัสนี้อยู่ในสต็อกแล้ว', 'info');
    }
    product.stocks.push(code);
    if (!saveDB()) return;
    input.value = '';
    updateStockModalHeaderAndList();
    renderAdmin();
    renderProducts();
    showToast('เพิ่มรหัสเข้าสต็อกสำเร็จ', 'success');
}

function importBulkStockInModal() {
    const product = db.products.find(p => p.id === activeStockProductId);
    if (!product) return;
    const raw = document.getElementById('stock-modal-bulk-input').value.trim();
    if (!raw) return showToast('กรุณากรอกข้อมูลรหัสที่ต้องการนำเข้า', 'error');

    const skipDup = document.getElementById('stock-skip-duplicates').checked;
    const lines = raw.split('\n').map(l => l.trim()).filter(Boolean);
    const existingSet = new Set(product.stocks);
    const toAdd = [];
    let skipped = 0;

    lines.forEach(line => {
        if (skipDup && existingSet.has(line)) {
            skipped++;
        } else {
            toAdd.push(line);
            existingSet.add(line);
        }
    });

    if (toAdd.length === 0) {
        return showToast(`ไม่มีรหัสใหม่ให้เพิ่ม (ข้ามรหัสซ้ำ ${skipped} รายการ)`, 'info');
    }

    product.stocks.push(...toAdd);
    if (!saveDB()) return;
    document.getElementById('stock-modal-bulk-input').value = '';
    document.getElementById('stock-bulk-panel').classList.add('hidden');
    updateStockModalHeaderAndList();
    renderAdmin();
    renderProducts();
    showToast(`นำเข้าสต็อก ${toAdd.length} รหัสสำเร็จ${skipped ? ` (ข้ามซ้ำ ${skipped})` : ''}`, 'success');
}

function startStockEdit(index) {
    editingStockIndex = index;
    renderStockModalList();
    const inp = document.getElementById(`stock-edit-input-${index}`);
    if (inp) { inp.focus(); inp.select(); }
}

function cancelStockEdit() {
    editingStockIndex = null;
    renderStockModalList();
}

function saveStockEdit(index) {
    const product = db.products.find(p => p.id === activeStockProductId);
    if (!product) return;
    const inp = document.getElementById(`stock-edit-input-${index}`);
    const newVal = inp ? inp.value.trim() : '';
    if (!newVal) return showToast('รหัสต้องไม่เป็นค่าว่าง', 'error');

    product.stocks[index] = newVal;
    if (!saveDB()) return;
    editingStockIndex = null;
    renderStockModalList();
    showToast('แก้ไขรหัสเรียบร้อยแล้ว', 'success');
}

function deleteSingleStock(index) {
    const product = db.products.find(p => p.id === activeStockProductId);
    if (!product) return;
    product.stocks.splice(index, 1);
    if (!saveDB()) return;
    editingStockIndex = null;
    updateStockModalHeaderAndList();
    renderAdmin();
    renderProducts();
    showToast('ลบรหัสออกจากสต็อกแล้ว');
}

function copyAllStock() {
    const product = db.products.find(p => p.id === activeStockProductId);
    if (!product || !product.stocks.length) return showToast('ไม่มีรหัสในสต็อกให้คัดลอก', 'error');
    copyText(product.stocks.join('\n'));
}

function promptClearAllStock() {
    const product = db.products.find(p => p.id === activeStockProductId);
    if (!product || !product.stocks.length) return showToast('สต็อกว่างอยู่แล้ว', 'info');
    openConfirmModal(
        'ล้างสต็อกทั้งหมด?',
        `ยืนยันการลบรหัสทั้งหมด ${product.stocks.length} รายการของ "${product.name}" หรือไม่?`,
        () => {
            product.stocks = [];
            if (!saveDB()) return;
            updateStockModalHeaderAndList();
            renderAdmin();
            renderProducts();
            showToast('ล้างสต็อกทั้งหมดเรียบร้อยแล้ว', 'info');
        }
    );
}

function toggleProductSoldHistory() {
    const panel = document.getElementById('stock-sold-history');
    const chevron = document.getElementById('stock-sold-chevron');
    const isHidden = panel.classList.toggle('hidden');
    chevron.className = isHidden ? 'fa-solid fa-chevron-down text-xs text-gray-400' : 'fa-solid fa-chevron-up text-xs text-gray-400';
}

function renderProductSoldHistory() {
    const product = db.products.find(p => p.id === activeStockProductId);
    if (!product) return;
    const soldOrders = db.orders.filter(o => o.productId === product.id || o.productName === product.name);
    document.getElementById('stock-sold-count').innerText = soldOrders.length;

    const container = document.getElementById('stock-sold-history');
    if (soldOrders.length === 0) {
        container.innerHTML = `<p class="text-xs text-gray-500 text-center py-4">ยังไม่มีประวัติการขายสินค้านี้</p>`;
        return;
    }
    container.innerHTML = soldOrders.map(o => `
        <div class="bg-gray-950/80 border border-white/10 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div>
                <span class="font-mono text-cyan-300">${escapeHtml(o.id)}</span>
                <span class="text-gray-400 ml-2">ผู้ซื้อ: <strong class="text-white">${escapeHtml(o.username)}</strong></span>
                <span class="text-gray-500 ml-2">${escapeHtml(o.createdAt)}</span>
            </div>
            <code class="font-mono text-emerald-300 break-all">${formatCodeDisplay(o.accountCode)}</code>
        </div>
    `).join('');
}

// EDIT PRODUCT MODAL
function openEditProductModal(productId) {
    const p = db.products.find(item => item.id === productId);
    if (!p) return;
    document.getElementById('edit-prod-id').value = p.id;
    document.getElementById('edit-prod-name').value = p.name;
    document.getElementById('edit-prod-cat').value = p.category;
    document.getElementById('edit-prod-price').value = p.price;
    document.getElementById('edit-prod-desc').value = p.desc;
    document.getElementById('edit-prod-icon').value = p.icon || 'fa-gamepad';
    document.getElementById('edit-prod-color').value = p.color || 'from-cyan-500 to-purple-600';

    editProductImageDataUrl = isSafeImageSrc(p.image) ? p.image : '';
    editProductImageName = p.imageName || '';
    const fileInput = document.getElementById('edit-prod-image-input');
    if (fileInput) fileInput.value = '';
    updateEditProductImageUI();

    document.getElementById('edit-product-modal').classList.remove('hidden');
}

function saveProductEdit() {
    const id = document.getElementById('edit-prod-id').value;
    const p = db.products.find(item => item.id === id);
    if (!p) return;

    const name = document.getElementById('edit-prod-name').value.trim();
    const cat = document.getElementById('edit-prod-cat').value;
    const price = parseInt(document.getElementById('edit-prod-price').value, 10);
    const desc = document.getElementById('edit-prod-desc').value.trim();
    const icon = document.getElementById('edit-prod-icon').value;
    const color = document.getElementById('edit-prod-color').value;

    if (!name || !Number.isFinite(price) || price <= 0) {
        return showToast('กรุณากรอกชื่อสินค้าและราคาให้ถูกต้อง', 'error');
    }

    p.name = name;
    p.category = cat;
    p.price = price;
    p.desc = desc;
    p.icon = icon;
    p.color = color;
    p.image = editProductImageDataUrl;
    p.imageName = editProductImageName;

    if (!saveDB()) return;
    closeModal('edit-product-modal');
    renderAdmin();
    renderProducts();
    showToast('บันทึกการแก้ไขสินค้าเรียบร้อยแล้ว', 'success');
}

function addProduct() {
    const name = document.getElementById('new-prod-name').value.trim();
    const cat = document.getElementById('new-prod-cat').value;
    const price = parseInt(document.getElementById('new-prod-price').value, 10);
    const desc = document.getElementById('new-prod-desc').value.trim() || 'สินค้าดิจิทัลพร้อมส่งอัตโนมัติ (ข้อมูลจำลอง)';
    if (!name || !Number.isFinite(price) || price <= 0) {
        return showToast('กรุณากรอกชื่อสินค้าและราคาให้ถูกต้อง', 'error');
    }

    db.products.unshift({
        id: 'p' + Date.now(), name, category: cat, price, desc,
        icon: 'fa-gamepad', color: 'from-cyan-500 to-purple-600',
        image: newProductImageDataUrl,
        imageName: newProductImageName,
        stocks: []
    });
    if (!saveDB()) return;
    document.getElementById('new-prod-name').value = '';
    document.getElementById('new-prod-price').value = '';
    document.getElementById('new-prod-desc').value = '';
    clearNewProductImage();
    renderAdmin();
    renderProducts();
    showToast('เพิ่มสินค้าใหม่เรียบร้อยแล้ว', 'success');
}

function promptDeleteProduct(id) {
    const p = db.products.find(item => item.id === id);
    if (!p) return;
    openConfirmModal(
        'ยืนยันการลบสินค้า',
        `คุณต้องการลบสินค้า "${p.name}" พร้อมสต็อกทั้งหมด (${p.stocks.length} ชิ้น) ใช่หรือไม่?`,
        () => {
            db.products = db.products.filter(item => item.id !== id);
            if (!saveDB()) return;
            renderAdmin();
            renderProducts();
            showToast('ลบสินค้าออกจากระบบแล้ว');
        }
    );
}

// TOP-UPS TAB
function setTopupFilter(filter) {
    currentTopupFilter = filter;
    document.querySelectorAll('.topup-filter-btn').forEach(btn => {
        if (btn.dataset.filter === filter) {
            btn.className = 'topup-filter-btn px-3 py-1.5 rounded-lg text-xs font-medium bg-cyan-500 text-gray-950 font-semibold transition';
        } else {
            btn.className = 'topup-filter-btn px-3 py-1.5 rounded-lg text-xs font-medium bg-white/5 text-gray-300 hover:bg-white/10 transition';
        }
    });
    renderAdminTopups();
}

function renderTopupCardHtml(t) {
    const isPending = t.status === 'pending';
    const isApproved = t.status === 'approved';
    const statusBadge = isPending
        ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-yellow-500/20 text-yellow-300 border border-yellow-500/30">รอตรวจสอบ</span>'
        : isApproved
            ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">อนุมัติแล้ว</span>'
            : '<span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-500/20 text-red-300 border border-red-500/30">ปฏิเสธ</span>';

    return `
    <div class="bg-gray-900/80 border ${isPending ? 'border-yellow-500/30' : 'border-white/10'} rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
            ${t.slipImage
                ? `<img src="${t.slipImage}" onclick="openSlipModal('${escapeHtml(t.id)}')" alt="สลิป" class="w-12 h-12 rounded-lg object-cover border border-white/15 cursor-pointer shrink-0 hover:opacity-80">`
                : `<div class="w-12 h-12 rounded-lg bg-white/5 flex items-center justify-center text-gray-500 shrink-0"><i class="fa-regular fa-image"></i></div>`
            }
            <div class="min-w-0">
                <div class="flex items-center gap-2 flex-wrap">
                    <p class="text-sm font-bold text-white truncate">${escapeHtml(t.username)}</p>
                    <span class="text-sm font-bold text-yellow-300">+${Number(t.amount).toLocaleString()} ฿</span>
                    ${statusBadge}
                </div>
                <p class="text-xs text-gray-400 truncate mt-0.5">สลิป: ${escapeHtml(t.slipRef)} • ${escapeHtml(t.createdAt)}</p>
            </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
            ${t.slipImage ? `<button type="button" onclick="openSlipModal('${escapeHtml(t.id)}')" class="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-cyan-300 text-xs transition">ดูรูป</button>` : ''}
            ${isPending ? `
                <button type="button" onclick="approveTopup('${escapeHtml(t.id)}')" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition">
                    <i class="fa-solid fa-check mr-1"></i>อนุมัติ
                </button>
                <button type="button" onclick="rejectTopup('${escapeHtml(t.id)}')" class="px-2.5 py-1.5 rounded-lg bg-red-600/80 hover:bg-red-500 text-white text-xs font-semibold transition">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            ` : ''}
        </div>
    </div>`;
}

function renderAdminTopups() {
    const container = document.getElementById('admin-topups-list');
    const filtered = db.topups.filter(t => currentTopupFilter === 'all' || t.status === currentTopupFilter);
    if (filtered.length === 0) {
        container.innerHTML = `<p class="text-sm text-gray-500 text-center py-8">ไม่มีรายการเติมเงินในหมวดนี้</p>`;
        return;
    }
    container.innerHTML = filtered.map(t => renderTopupCardHtml(t)).join('');
}

function approveTopup(topupId) {
    const topup = db.topups.find(t => t.id === topupId);
    if (!topup || topup.status !== 'pending') return;
    topup.status = 'approved';
    const user = db.users.find(u => u.id === topup.userId);
    if (user) user.credit += Number(topup.amount || 0);
    if (!saveDB()) return;
    updateNavbar();
    renderAdmin();
    showToast(`อนุมัติยอด ${Number(topup.amount).toLocaleString()} ฿ ให้กับ ${topup.username} เรียบร้อย`, 'success');
}

function rejectTopup(topupId) {
    const topup = db.topups.find(t => t.id === topupId);
    if (!topup || topup.status !== 'pending') return;
    topup.status = 'rejected';
    if (!saveDB()) return;
    renderAdmin();
    showToast(`ปฏิเสธสลิป ${topup.slipRef} แล้ว`, 'info');
}

// ORDERS & USERS TAB
function renderAdminOrders() {
    const query = (document.getElementById('admin-orders-search')?.value || '').trim().toLowerCase();
    const tbody = document.getElementById('admin-orders-table');
    const filtered = db.orders.filter(o =>
        !query ||
        (o.id || '').toLowerCase().includes(query) ||
        (o.username || '').toLowerCase().includes(query) ||
        (o.productName || '').toLowerCase().includes(query)
    );

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="text-center py-8 text-gray-500">ยังไม่มีคำสั่งซื้อที่ตรงกับเงื่อนไข</td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.map(o => `
        <tr class="hover:bg-white/5">
            <td class="px-4 py-3 font-mono text-xs text-cyan-300">${escapeHtml(o.id)}</td>
            <td class="px-4 py-3 font-medium text-white">${escapeHtml(o.username)}</td>
            <td class="px-4 py-3 max-w-[200px] truncate">${escapeHtml(o.productName)}</td>
            <td class="px-4 py-3 text-emerald-400 font-semibold">${Number(o.price).toLocaleString()} ฿</td>
            <td class="px-4 py-3">
                <div class="flex items-center gap-2">
                    <code class="text-xs font-mono text-cyan-200 bg-gray-950 px-2 py-1 rounded">${escapeHtml(o.accountCode)}</code>
                    <button type="button" onclick="copyText(${JSON.stringify(o.accountCode)})" class="text-gray-400 hover:text-cyan-300 text-xs" title="คัดลอก">
                        <i class="fa-regular fa-copy"></i>
                    </button>
                </div>
            </td>
            <td class="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">${escapeHtml(o.createdAt)}</td>
        </tr>
    `).join('');
}

function renderAdminUsers() {
    const tbody = document.getElementById('admin-users-table');
    tbody.innerHTML = db.users.map(u => `
        <tr class="hover:bg-white/5">
            <td class="px-4 py-3 font-medium text-white">${escapeHtml(u.username)}</td>
            <td class="px-4 py-3">
                <span class="px-2 py-0.5 rounded-full text-[11px] font-medium ${u.role === 'admin' ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' : 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'}">
                    ${u.role === 'admin' ? 'Admin' : 'สมาชิก'}
                </span>
            </td>
            <td class="px-4 py-3 text-yellow-300 font-bold">${Number(u.credit || 0).toLocaleString()} ฿</td>
            <td class="px-4 py-3 text-right whitespace-nowrap">
                <div class="inline-flex items-center gap-1.5">
                    <button type="button" onclick="adjustUserCredit('${escapeHtml(u.id)}', 100)" class="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-xs font-semibold transition">+100</button>
                    <button type="button" onclick="adjustUserCredit('${escapeHtml(u.id)}', 500)" class="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-xs font-semibold transition">+500</button>
                    <button type="button" onclick="adjustUserCredit('${escapeHtml(u.id)}', -100)" class="px-2.5 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 text-xs font-semibold transition">-100</button>
                </div>
            </td>
        </tr>
    `).join('');
}

function adjustUserCredit(userId, delta) {
    const user = db.users.find(u => u.id === userId);
    if (!user) return;
    user.credit = Math.max(0, Number(user.credit || 0) + delta);
    if (!saveDB()) return;
    updateNavbar();
    renderAdminUsers();
    showToast(`ปรับเครดิตของ ${user.username} (${delta > 0 ? '+' : ''}${delta} ฿) แล้ว`, 'success');
}

function promptResetDemoData() {
    openConfirmModal(
        'รีเซ็ตข้อมูล Demo?',
        'ข้อมูลสินค้า สต็อก คำสั่งซื้อ และเติมเงินทั้งหมดจะกลับเป็นค่าเริ่มต้น ยืนยันหรือไม่?',
        () => {
            db = cloneData(defaultData);
            saveDB();
            updateNavbar();
            renderAdmin();
            renderProducts();
            showToast('รีเซ็ตข้อมูล Demo กลับสู่ค่าเริ่มต้นแล้ว', 'success');
        }
    );
}

document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        ['auth-modal', 'purchase-modal', 'slip-modal', 'stock-modal', 'edit-product-modal', 'confirm-modal'].forEach(closeModal);
    }
});

window.onload = function () {
    updateNavbar();
    renderProducts();
};
