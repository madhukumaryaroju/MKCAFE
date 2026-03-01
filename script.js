// Core Data & State
const CONFIG = {
    AUTH_KEY: 'restaurant_auth',
    CART_KEY: 'restaurant_cart',
    ORDERS_KEY: 'restaurant_orders',
    FOOD_KEY: 'restaurant_food',
    REVIEWS_KEY: 'restaurant_reviews',
    GAS_URL: 'https://script.google.com/macros/s/AKfycbwSUCcvgfX3H3L3urE98ocB4FbK0rk0GcXNc-bj4pVDnq6SYnfV2f2GU-nlTAt4-QQb/exec', // USER NEEDS TO PASTE THEIR GOOGLE APPS SCRIPT WEB APP URL HERE
    USERS: [
        { email: 'madhu@gmail.com', password: 'madhu1234', role: 'admin', name: 'Madhu Admin' },
        { email: 'tikki@gmail.com', password: 'tikki1234', role: 'user', name: 'Tikki User' }
    ],
    DEFAULT_FOOD: [
        { id: 1, name: 'Truffle Burger', price: 12.99, rating: 4.8, category: 'Burgers', image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500', desc: 'Premium beef with truffle Mayo' },
        { id: 2, name: 'Margherita Pizza', price: 14.50, rating: 4.5, category: 'Pizza', image: 'https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?w=500', desc: 'Classic italian wood-fired pizza' },
        { id: 3, name: 'Avocado Toast', price: 9.00, rating: 4.7, category: 'Healthy', image: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=500', desc: 'Sourdough with fresh avocado' },
        { id: 4, name: 'Sushi Platter', price: 24.00, rating: 4.9, category: 'Japanese', image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=500', desc: 'Chef specialty Nigiri and Rolls' },
        { id: 5, name: 'Pasta Carbonara', price: 15.00, rating: 4.6, category: 'Italian', image: 'https://images.unsplash.com/photo-1612874742237-6526221588e3?w=500', desc: 'Creamy pasta with pancetta' },
        { id: 6, name: 'Greek Salad', price: 10.50, rating: 4.4, category: 'Healthy', image: 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=500', desc: 'Fresh cucumber, feta, and olives' },
        { id: 7, name: 'BBQ Wings', price: 11.00, rating: 4.7, category: 'Snacks', image: 'https://images.unsplash.com/photo-1527477396000-e27163b481c2?w=500', desc: 'Spicy and smoky chicken wings' },
        { id: 8, name: 'Ice Cream Sundae', price: 7.99, rating: 4.9, category: 'Dessert', image: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=500', desc: 'Vanilla with chocolate fudge' },
        { id: 9, name: 'Ramen Bowl', price: 18.00, rating: 4.8, category: 'Japanese', image: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=500', desc: 'Rich pork broth and soy eggs' },
        { id: 10, name: 'Steak Frites', price: 28.00, rating: 4.9, category: 'Mains', image: 'https://images.unsplash.com/photo-1600891964599-f61ba0e24092?w=500', desc: 'Juicy ribeye with crispy fries' },
        { id: 11, name: 'Tacos Al Pastor', price: 12.00, rating: 4.7, category: 'Mexican', image: 'https://images.unsplash.com/photo-1565299585323-38d6b0865efd?w=500', desc: 'Pineapple and marinated pork' },
        { id: 12, name: 'Chicken Biryani', price: 16.50, rating: 4.8, category: 'Indian', image: 'https://images.unsplash.com/photo-1563379091339-03b21ef4a4f8?w=500', desc: 'Aromatic basmati rice and spices' }
    ]
};

// Utils
const DB = {
    get: (key) => {
        try {
            return JSON.parse(localStorage.getItem(key)) || [];
        } catch (e) { return []; }
    },
    save: (key, data) => localStorage.setItem(key, JSON.stringify(data)),
    init: async () => {
        // Fetch food from Sheets if available
        const foodRes = await API.call('getFood', {});
        if (Array.isArray(foodRes) && foodRes.length > 0) {
            DB.save(CONFIG.FOOD_KEY, foodRes);
            console.log("Food loaded from cloud:", foodRes.length);
        } else {
            if (!localStorage.getItem(CONFIG.FOOD_KEY)) DB.save(CONFIG.FOOD_KEY, CONFIG.DEFAULT_FOOD);
            console.warn("Could not fetch food from cloud, using defaults only.");
        }

        if (!localStorage.getItem(CONFIG.ORDERS_KEY)) DB.save(CONFIG.ORDERS_KEY, []);
        if (!localStorage.getItem(CONFIG.REVIEWS_KEY)) DB.save(CONFIG.REVIEWS_KEY, []);
    }
};

const UI = {
    toast: (msg) => {
        const toast = document.createElement('div');
        toast.className = 'toast show';
        toast.innerText = msg;
        document.body.appendChild(toast);
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    },
    toggleTheme: () => {
        const theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);

        // Change icon in header
        const icons = document.querySelectorAll('.fa-moon, .fa-sun');
        icons.forEach(i => {
            if (theme === 'dark') {
                i.classList.remove('fa-moon');
                i.classList.add('fa-sun');
            } else {
                i.classList.remove('fa-sun');
                i.classList.add('fa-moon');
            }
        });

        // Sync settings checkbox
        const darkCheck = document.getElementById('setting-dark-mode');
        if (darkCheck) darkCheck.checked = (theme === 'dark');
    }
};

// Auth Logic
const Auth = {
    login: async (email, password) => {
        UI.toast('Validating credentials... 🛡️');

        // Fetch users from Sheets if available
        let users = [...CONFIG.USERS];
        const res = await API.call('getUsers', {});
        if (Array.isArray(res)) {
            // Merge with hardcoded to keep the Admin access
            users = [...CONFIG.USERS, ...res];
            console.log("Users loaded from cloud:", res.length);
        } else {
            console.warn("Could not fetch users from cloud, using defaults only.");
        }

        const loginEmail = email.toLowerCase().trim();
        const loginPass = String(password).trim();

        const user = users.find(u => {
            const uEmail = String(u.email || '').toLowerCase().trim();
            const uPass = String(u.password || '').trim();
            return uEmail === loginEmail && uPass === loginPass;
        });

        if (user) {
            localStorage.setItem(CONFIG.AUTH_KEY, JSON.stringify(user));
            UI.toast(`Welcome back, ${user.name}!`);
            setTimeout(() => {
                window.location.href = user.role === 'admin' ? 'admin.html' : 'user.html';
            }, 1000);
            return true;
        }

        console.error("Login failed for:", loginEmail);
        UI.toast('Invalid credentials! Please check your email/password.');
        return false;
    },
    signup: async (userData) => {
        UI.toast('Creating account... 🚀');
        // Normalize data before sending
        const normalizedData = {
            ...userData,
            email: userData.email.toLowerCase().trim(),
            name: userData.name.trim()
        };
        const res = await API.call('signup', normalizedData);
        if (res.success) {
            UI.toast('Signup successful! Please login.');
            if (typeof toggleAuthMode === 'function') toggleAuthMode(); // Switch back to login
        } else {
            UI.toast(res.message || 'Signup failed!');
        }
    },
    logout: () => {
        localStorage.removeItem(CONFIG.AUTH_KEY);
        window.location.href = 'index.html';
    },
    getUser: () => {
        const data = localStorage.getItem(CONFIG.AUTH_KEY);
        return data ? JSON.parse(data) : null;
    },
    updateProfile: async (newData) => {
        const user = Auth.getUser();
        const res = await API.call('updateProfile', { email: user.email, ...newData });
        if (res.success) {
            const updatedUser = { ...user, ...newData };
            localStorage.setItem(CONFIG.AUTH_KEY, JSON.stringify(updatedUser));
            UI.toast('Profile updated in Cloud! ☁️');
            return true;
        }
        return false;
    }
};

// Ratings & Reviews Helper
const Ratings = {
    submit: async (orderId, rating, review) => {
        UI.toast('Submitting your review... ⭐');
        const res = await API.call('addReview', { orderId, rating, review });
        if (res.success) {
            UI.toast('Thank you for your feedback! ❤️');
            if (document.getElementById('rating-popup')) {
                document.getElementById('rating-popup').style.display = 'none';
            }
            if (typeof renderTracking === 'function') renderTracking();
        }
    }
};

// Admin Menu Management
const MenuManager = {
    add: async (foodData) => {
        UI.toast('Adding food to cloud... 🧪');
        // Auto-image logic
        const cat = foodData.category.toLowerCase();
        let img = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400'; // Default
        if (cat.includes('burger')) img = 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400';
        else if (cat.includes('pizza')) img = 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=400';
        else if (cat.includes('drink')) img = 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=400';
        else if (cat.includes('dessert')) img = 'https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?w=400';
        else if (cat.includes('pasta')) img = 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=400';

        foodData.image = img;
        const res = await API.call('addFood', foodData);
        if (res.success) {
            UI.toast('Food added successfully! ✅');
            return true;
        }
        return false;
    },
    delete: async (id) => {
        if (!confirm('Are you sure you want to delete this item?')) return;
        const res = await API.call('deleteFood', { id });
        if (res.success) {
            UI.toast('Item removed from cloud 🗑️');
            await API.getFood(); // Refresh local cache
            if (typeof renderAdminFood === 'function') renderAdminFood();
        }
    },
    seed: async () => {
        UI.toast('Seeding 75 items... Please wait ⏳');
        const res = await API.call('seedFood', {});
        if (res.success) {
            UI.toast(`Seeded ${res.count} items! 🚀`);
            await API.getFood();
            if (typeof renderAdminFood === 'function') renderAdminFood();
        }
    }
};

// Cart Logic
let cart = DB.get(CONFIG.CART_KEY);

const Cart = {
    add: (foodId) => {
        const foods = DB.get(CONFIG.FOOD_KEY);
        const food = foods.find(f => f.id == foodId);
        const item = cart.find(i => i.id == foodId);
        if (item) {
            item.qty++;
        } else {
            cart.push({ ...food, qty: 1 });
        }
        Cart.sync();
        UI.toast(`${food.name} added to cart!`);
    },
    remove: (foodId) => {
        cart = cart.filter(i => i.id != foodId);
        Cart.sync();
    },
    updateQty: (foodId, delta) => {
        const item = cart.find(i => i.id == foodId);
        if (item) {
            item.qty += delta;
            if (item.qty <= 0) Cart.remove(foodId);
            else Cart.sync();
        }
    },
    sync: () => {
        DB.save(CONFIG.CART_KEY, cart);
        updateCartUI();
    },
    total: () => cart.reduce((sum, i) => sum + (i.price * i.qty), 0)
};

// UI Rendering (User)
function renderFood() {
    const list = document.getElementById('food-list');
    if (!list) return;
    const foods = DB.get(CONFIG.FOOD_KEY);
    const query = document.getElementById('foodSearch')?.value.toLowerCase() || '';

    list.innerHTML = foods.filter(f => f.name.toLowerCase().includes(query)).map(f => `
        <div class="food-card animate-fade" style="overflow: hidden; border-radius: 20px;">
            <div style="position: relative;">
                <img src="${f.image}" alt="${f.name}" style="width: 100%; height: 180px; object-fit: cover;">
                <div class="discount-badge" style="position: absolute; top: 12px; left: 12px;">-15%</div>
            </div>
            <div class="food-content" style="padding: 20px;">
                <h3 style="font-size: 1.1rem; margin-bottom: 8px; font-weight: 700;">${f.name}</h3>
                <p style="font-size: 0.8rem; color: var(--g-muted); margin-bottom: 15px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; line-height: 1.5;">${f.desc || 'Experience gourmet dining delivered with ultra-speed and style.'}</p>
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <span style="font-weight: 800; color: var(--g-primary); font-size: 1.25rem;">$${parseFloat(f.price).toFixed(2)}</span>
                    </div>
                    <button onclick="Cart.add(${f.id})" class="btn-add" style="width: 38px; height: 38px; border-radius: 10px; border: none; color: white; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: 0.3s; background: var(--g-primary-grad);"><i class="fas fa-shopping-cart" style="font-size: 0.9rem;"></i></button>
                </div>
            </div>
        </div>
    `).join('');
}

function updateCartUI() {
    const list = document.getElementById('cart-items');
    if (!list) return;

    list.innerHTML = cart.length ? cart.map(i => `
        <div style="display: flex; gap: 15px; margin-bottom: 15px; align-items: center;">
            <img src="${i.image}" style="width: 60px; height: 60px; border-radius: 12px; object-fit: cover;">
            <div style="flex: 1;">
                <p style="font-weight: 600; font-size: 0.9rem;">${i.name}</p>
                <p style="color: var(--g-primary); font-size: 0.8rem;">$${i.price.toFixed(2)}</p>
            </div>
            <div style="display: flex; align-items: center; gap: 10px;">
                <button onclick="Cart.updateQty(${i.id}, -1)" style="border:none; background:rgba(255,255,255,0.05); color: white; width:25px; height:25px; border-radius:5px;">-</button>
                <span>${i.qty}</span>
                <button onclick="Cart.updateQty(${i.id}, 1)" style="border:none; background:rgba(255,255,255,0.05); color: white; width:25px; height:25px; border-radius:5px;">+</button>
            </div>
        </div>
    `).join('') : '<p style="text-align:center; color:#a4b0be; padding: 20px;">Your cart is empty</p>';

    const subtotal = Cart.total();
    const subElement = document.getElementById('subtotal-val');
    const totalElement = document.getElementById('total-val');
    if (subElement) subElement.innerText = `$${subtotal.toFixed(2)}`;
    if (totalElement) totalElement.innerText = `$${subtotal.toFixed(2)}`;

    const count = cart.reduce((sum, i) => sum + i.qty, 0);

    // Sidebar Badge
    const sidebarBadge = document.getElementById('cart-count-badge');
    if (sidebarBadge) {
        sidebarBadge.innerText = count;
        sidebarBadge.style.display = count > 0 ? 'inline-block' : 'none';
    }

    // Bottom Nav Badge
    const badge = document.getElementById('cart-badge');
    if (badge) {
        badge.innerText = count;
        badge.style.display = count > 0 ? 'flex' : 'none';
    }

    // FAB Badge
    const fabBadge = document.getElementById('cart-badge-fab');
    if (fabBadge) {
        fabBadge.innerText = count;
        fabBadge.style.display = count > 0 ? 'flex' : 'none';
    }
}

// Google Sheets API Integration
const API = {
    async call(action, payload) {
        const url = CONFIG.GAS_URL.trim();
        if (!url) {
            console.warn("GAS_URL not set. Falling back to LocalStorage.");
            return { success: false, fallback: true };
        }
        try {
            // Using POST with text/plain to avoid CORS preflight issues on file://
            const response = await fetch(url, {
                method: 'POST',
                mode: 'cors',
                redirect: 'follow',
                body: JSON.stringify({ action, ...payload }),
                headers: {
                    'Content-Type': 'text/plain;charset=utf-8'
                }
            });

            if (!response.ok) throw new Error('Network response was not ok');

            const data = await response.json();
            return data;
        } catch (e) {
            console.error("API Error (POST):", e);
            // Fallback to GET for simple actions if POST is blocked (rare)
            try {
                const params = new URLSearchParams({ action, ...payload });
                const getUrl = `${url}?${params.toString()}`;
                const res = await fetch(getUrl);
                return await res.json();
            } catch (err) {
                UI.toast('Connection Error. Please ensure your GAS URL is deployed as "Anyone".');
                return { success: false };
            }
        }
    },
    async getFood() {
        const res = await this.call('getFood', {});
        if (Array.isArray(res) && res.length > 0) {
            DB.save(CONFIG.FOOD_KEY, res);
            return res;
        }
        return DB.get(CONFIG.FOOD_KEY);
    },
    async getOrders() {
        return this.call('getOrders', {});
    }
};

function placeOrder() {
    const user = Auth.getUser();
    const name = document.getElementById('checkout-name')?.value;
    const mobile = document.getElementById('checkout-mobile')?.value;
    const address = document.getElementById('checkout-address')?.value;

    if (!name || !mobile || !address) return UI.toast('Please fill all checkout details!');
    if (!cart.length) return UI.toast('Cart is empty!');

    const orderId = 'ORD' + Math.floor(Math.random() * 100000);
    const newOrder = {
        action: 'addOrder',
        orderId: orderId,
        userName: name,
        email: user.email,
        mobile: mobile,
        address: address,
        products: cart.map(i => i.name).join(', '),
        qty: cart.reduce((s, i) => s + i.qty, 0),
        price: Cart.total(),
        total: Cart.total(),
        status: 'PLACED',
        date: new Date().toLocaleString(),
        user: user.email
    };

    // Save to Google Sheets
    API.call('addOrder', newOrder).then(res => {
        if (res.success) UI.toast('Order synced to Google Sheets! 📈');
    });

    // Local Fallback
    const orders = DB.get(CONFIG.ORDERS_KEY);
    orders.unshift({ ...newOrder, status: 'PLACED' });
    DB.save(CONFIG.ORDERS_KEY, orders);

    cart = [];
    Cart.sync();
    UI.toast('Order placed successfully! 🎉');
    if (typeof toggleCart === 'function') toggleCart();
    if (typeof switchTab === 'function') switchTab('tracking');
}

function renderTracking() {
    const list = document.getElementById('orders-list');
    if (!list) return;
    const user = Auth.getUser();
    if (!user) return;

    // Attempt to fetch fresh data from Sheets if URL exists
    API.getOrders().then(ordersFromSheets => {
        // Handle both LocalStorage (lowercase keys) and Google Sheets (Capitalized keys)
        const orders = ordersFromSheets.filter(o => (o.user || o.Email) === user.email);
        list.innerHTML = orders.length ? orders.map(o => {
            const status = o.Status || o.status || 'PLACED';
            const currentOrderId = o["Order ID"] || o.id || o.orderId;
            const total = o["Total Amount"] || o.total || 0;
            const date = o.Date || o.date || '';
            const products = o.Products || o.products || "Items";
            const rating = o.Rating || '';
            const review = o.Review || '';

            return `
                <div class="order-card animate-fade" style="border-left-color: ${status === 'ARRIVED' ? '#2ecc71' : 'var(--primary)'}; border-left-width: 5px;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                        <span style="font-weight: 800; color:var(--secondary);">${currentOrderId}</span>
                        <span class="status-badge" style="background: ${status === 'ARRIVED' ? '#e8f5e9' : '#f1f2f6'}; color: ${status === 'ARRIVED' ? '#2ecc71' : '#747d8c'}">${status}</span>
                    </div>
                    <div style="font-size: 0.85rem; color: #747d8c; margin-bottom: 10px;">${products}</div>
                    ${rating ? `
                        <div style="background: #fff9f0; padding: 10px; border-radius: 10px; margin-bottom: 15px; border: 1px dashed var(--accent);">
                            <div style="display: flex; gap: 4px; color: var(--accent); margin-bottom: 5px;">
                                ${'★'.repeat(rating)}${'☆'.repeat(5 - rating)}
                            </div>
                            <p style="font-size: 0.8rem; font-style: italic; color: var(--secondary);">"${review}"</p>
                        </div>
                    ` : ''}
                    <div style="display: flex; justify-content: space-between; align-items: flex-end;">
                        <span style="font-weight: 800; font-size: 1rem;">$${parseFloat(total).toFixed(2)}</span>
                        <span style="font-size: 0.7rem; color: #a4b0be;">${date}</span>
                    </div>
                    ${(status === 'ARRIVED' && !rating) ? `<button onclick="showRatingPopup('${currentOrderId}')" class="btn btn-primary" style="width:100%; margin-top:12px; padding: 12px; border-radius:15px; font-size: 0.9rem;">Rate Experience ⭐</button>` : ''}
                </div>
            `;
        }).join('') : '<p style="text-align:center; color:#a4b0be; padding: 40px;">No order history found.</p>';
    });
}

function showRatingPopup(orderId) {
    const popup = document.getElementById('rating-popup');
    if (popup) {
        popup.style.display = 'flex';
        popup.dataset.orderId = orderId;
        // Reset stars
        const stars = document.querySelectorAll('input[name="star"]');
        stars.forEach(s => s.checked = false);
        const review = document.getElementById('review-comment');
        if (review) review.value = '';
    }
}

function setStars(n) {
    // Just a placeholder to prevent "not defined" error since used in HTML
    // The CSS row-reverse handles the selection UI.
    console.log("User selected stars:", n);
}

// Admin Logic
let lastOrderCount = 0;

function toggleProfileMenu() {
    const d = document.getElementById('profile-dropdown');
    if (d) d.style.display = d.style.display === 'none' ? 'block' : 'none';
}

function saveAdminSettings() {
    const settings = {
        resName: document.getElementById('setting-res-name').value,
        resEmail: document.getElementById('setting-res-email').value,
        resPhone: document.getElementById('setting-res-phone').value,
        darkMode: document.getElementById('setting-dark-mode').checked,
        notifications: document.getElementById('setting-notifications').checked,
        alertSound: document.getElementById('setting-alert-sound').checked
    };
    localStorage.setItem('admin_settings', JSON.stringify(settings));

    // Apply immediately where relevant
    const brandLabel = document.querySelectorAll('.brand');
    brandLabel.forEach(b => {
        if (!b.closest('.mobile-header')) {
            b.innerHTML = `${settings.resName.split(' ')[0]}<span style="color: var(--sage);">${settings.resName.split(' ')[1] || ''}</span>`;
        }
    });

    UI.toast('Settings saved successfully! 🌿✨');
}

function loadAdminSettings() {
    let saved = localStorage.getItem('admin_settings');
    if (!saved) {
        // Default Settings for MK Cafe
        const defaultSettings = {
            resName: 'MK Cafe',
            resEmail: 'admin@mkcafe.com',
            resPhone: '+1 234 567 8900',
            darkMode: false,
            notifications: true,
            alertSound: true
        };
        localStorage.setItem('admin_settings', JSON.stringify(defaultSettings));
        saved = JSON.stringify(defaultSettings);
    }

    if (saved) {
        const s = JSON.parse(saved);
        if (document.getElementById('setting-res-name')) {
            document.getElementById('setting-res-name').value = s.resName;
            document.getElementById('setting-res-email').value = s.resEmail;
            document.getElementById('setting-res-phone').value = s.resPhone;
            document.getElementById('setting-dark-mode').checked = s.darkMode;
            document.getElementById('setting-notifications').checked = s.notifications;
            document.getElementById('setting-alert-sound').checked = s.alertSound;
        }
    }
}

function renderAdminOrders() {
    const dashList = document.getElementById('admin-orders-list');
    const fullList = document.getElementById('full-orders-list');
    if (!dashList && !fullList) return;

    API.getOrders().then(orders => {
        // Notification Logic
        if (lastOrderCount > 0 && orders.length > lastOrderCount) {
            const newCount = orders.length - lastOrderCount;
            UI.toast(`🔔 ${newCount} New Order(s) Received!`);
            // Highlight the bell
            const bell = document.querySelector('.fa-bell');
            if (bell) {
                bell.parentElement.style.color = 'var(--sage)';
                bell.parentElement.classList.add('animate-bounce');
                setTimeout(() => {
                    bell.parentElement.style.color = '';
                    bell.parentElement.classList.remove('animate-bounce');
                }, 5000);
            }
        }
        lastOrderCount = orders.length;

        // Update stats
        const revenue = orders.reduce((s, o) => s + parseFloat(o["Total Amount"] || o.total || 0), 0);
        const pending = orders.filter(o => (o.Status || o.status) !== 'ARRIVED').length;

        const totalOrdersEl = document.getElementById('total-orders');
        const totalRevEl = document.getElementById('total-rev');
        const pendingOrdersEl = document.getElementById('pending-orders');

        if (totalOrdersEl) totalOrdersEl.innerText = orders.length;
        if (totalRevEl) totalRevEl.innerText = `$${revenue.toFixed(2)}`;
        if (pendingOrdersEl) pendingOrdersEl.innerText = pending;

        // Create Organic Table for Desktop / Card for Mobile
        if (!orders.length) {
            const emptyHtml = '<p style="text-align:center; color:#a4b0be; padding: 40px;">No active orders</p>';
            if (dashList) dashList.innerHTML = emptyHtml;
            if (fullList) fullList.innerHTML = emptyHtml;
            return;
        }

        const reversedOrders = [...orders].reverse();

        // desktop table html
        let tableHtml = `
            <table class="organic-table desktop-only">
                <thead>
                    <tr>
                        <th>Order ID</th>
                        <th>Customer</th>
                        <th>Products</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
        `;

        // mobile card html
        let mobileHtml = '<div class="mobile-only" style="display: flex; flex-direction: column; gap: 15px;">';

        reversedOrders.forEach(o => {
            const status = o.Status || o.status || 'PLACED';
            const id = o["Order ID"] || o.id || o.orderId;
            const user = o["User Name"] || o.userName || 'Customer';
            const amount = parseFloat(o["Total Amount"] || o.total || 0).toFixed(2);
            const products = o.Products || o.products || '';
            const email = o.Email || o.user || '';

            // Map status to organic classes
            let statusClass = 'badge-pending';
            if (status === 'DISPATCHED') statusClass = 'badge-preparing';
            if (status === 'ARRIVED') statusClass = 'badge-delivered';
            if (status === 'CANCELLED') statusClass = 'badge-cancelled';

            tableHtml += `
                <tr>
                    <td style="font-weight: 700; color: var(--warm-brown);">${id}</td>
                    <td>
                        <div style="font-weight: 600;">${user}</div>
                        <div style="font-size: 0.75rem; color: #999;">${email}</div>
                    </td>
                    <td style="max-width: 250px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 0.85rem; color: #666;">${products}</td>
                    <td style="font-weight: 700; color: var(--sage);">$${amount}</td>
                    <td><span class="status-badge ${statusClass}" style="padding: 6px 12px; border-radius: 50px; font-size: 0.75rem; font-weight: 600;">${status}</span></td>
                    <td>
                        <div style="display: flex; gap: 8px;">
                            ${status === 'PLACED' ? `<button onclick="updateStatus('${id}', 'DISPATCHED', '${email}')" class="btn-ghost">Dispatch</button>` : ''}
                            ${status === 'DISPATCHED' ? `<button onclick="updateStatus('${id}', 'ARRIVED', '${email}')" class="btn-sage" style="padding: 6px 12px !important; font-size: 0.8rem; margin: 0;">Arrive</button>` : ''}
                            <button class="btn-ghost" title="View Details"><i class="fas fa-eye"></i></button>
                        </div>
                    </td>
                </tr>
            `;

            mobileHtml += `
                <div class="stat-card" style="padding: 20px; border-bottom: none; border-left: 4px solid var(--sage);">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                        <span style="font-weight: 700; color: var(--warm-brown);">${id}</span>
                        <span class="status-badge ${statusClass}" style="padding: 4px 10px; border-radius: 50px; font-size: 0.7rem; font-weight: 600;">${status}</span>
                    </div>
                    <p style="font-weight: 600; margin-bottom: 5px;">${user}</p>
                    <p style="font-size: 0.8rem; color: #888; margin-bottom: 15px;">$${amount} • ${products.substring(0, 30)}...</p>
                    <div style="display: flex; gap: 10px;">
                        ${status === 'PLACED' ? `<button onclick="updateStatus('${id}', 'DISPATCHED', '${email}')" class="btn-ghost" style="flex:1;">Dispatch</button>` : ''}
                        ${status === 'DISPATCHED' ? `<button onclick="updateStatus('${id}', 'ARRIVED', '${email}')" class="btn-sage" style="flex:1; padding: 10px !important; margin: 0;">Arrive</button>` : ''}
                        <button class="btn-ghost" style="padding: 10px;">View</button>
                    </div>
                </div>
            `;
        });

        tableHtml += '</tbody></table>';
        mobileHtml += '</div>';

        const finalHtml = tableHtml + mobileHtml;

        if (dashList) dashList.innerHTML = finalHtml;
        if (fullList) fullList.innerHTML = finalHtml;
    });
}

function updateStatus(orderId, newStatus, email) {
    // Sync to Google Sheets
    API.call('updateStatus', { orderId, status: newStatus, email }).then(res => {
        if (res.success) {
            UI.toast(`Order marked as ${newStatus} ! 📈`);
            renderAdminOrders();
        }
    });

    // Update LocalStorage for immediate UI feedback if needed
    const orders = DB.get(CONFIG.ORDERS_KEY);
    const order = orders.find(o => o.id === orderId || o.orderId === orderId);
    if (order) {
        order.status = newStatus;
        DB.save(CONFIG.ORDERS_KEY, orders);
    }
}

function submitRating(orderId) {
    const ratingEl = document.querySelector('input[name="star"]:checked');
    const reviewEl = document.getElementById('review-comment');

    if (!ratingEl) return UI.toast('Please select a star rating!');

    const rating = ratingEl.value;
    const review = reviewEl ? reviewEl.value : '';

    API.call('addReview', { orderId, rating, review }).then(res => {
        if (res.success) {
            UI.toast('Thank you for your rating! ⭐');
            document.getElementById('rating-popup').style.display = 'none';
            renderTracking();
        }
    });
}


function handleAddFood() {
    // Already in script.js as MenuManager.add
}

// Global functions for admin.html
window.switchAdminTab = function (tab) {
    document.querySelectorAll('.view').forEach(v => v.style.display = 'none');
    const target = document.getElementById(`${tab}-view`);
    if (target) {
        target.style.display = 'block';
        if (window.innerWidth <= 1024) {
            const sidebar = document.getElementById('sidebar');
            const overlay = document.getElementById('sidebar-overlay');
            if (sidebar && sidebar.classList.contains('active')) {
                sidebar.classList.remove('active');
                overlay.classList.remove('active');
            }
        }
    }

    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    const activeNavs = document.querySelectorAll(`[onclick="switchAdminTab('${tab}')"]`);
    activeNavs.forEach(n => n.classList.add('active'));

    if (tab === 'dash' || tab === 'orders') renderAdminOrders();
    if (tab === 'menu') renderAdminFood();
    if (tab === 'customers') renderAdminCustomers();
}

async function renderAdminCustomers() {
    const list = document.getElementById('admin-customers-list');
    if (!list) return;

    UI.toast('Fetching customer insights... 🌿');

    try {
        const [users, orders] = await Promise.all([
            API.call('getUsers', {}),
            API.getOrders()
        ]);

        const userList = Array.isArray(users) ? users : [];
        const orderList = Array.isArray(orders) ? orders : [];

        // Correlate
        const customerData = userList.map(user => {
            const userOrders = orderList.filter(o => (o.user || o.Email) === user.email);
            const totalSpend = userOrders.reduce((sum, o) => sum + parseFloat(o["Total Amount"] || o.total || 0), 0);
            return {
                ...user,
                orderCount: userOrders.length,
                totalSpend: totalSpend,
                latestOrder: userOrders.length > 0 ? (userOrders[userOrders.length - 1].Date || userOrders[userOrders.length - 1].date) : 'No orders yet'
            };
        });

        if (!customerData.length) {
            list.innerHTML = '<p style="text-align:center; color:#a4b0be; padding: 40px;">No customers registered yet.</p>';
            return;
        }

        let html = `
            <table class="organic-table desktop-only">
                <thead>
                    <tr>
                        <th>Customer</th>
                        <th>Email</th>
                        <th>Orders</th>
                        <th>Total Spend</th>
                        <th>Latest Activity</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
        `;

        customerData.forEach(c => {
            html += `
                <tr>
                    <td>
                        <div style="display: flex; align-items:center; gap: 10px;">
                            <div style="width: 35px; height: 35px; border-radius: 50%; background: var(--beige); color: var(--sage); display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.8rem;">
                                ${(c.name || 'U').charAt(0).toUpperCase()}
                            </div>
                            <span style="font-weight: 600;">${c.name || 'Customer'}</span>
                        </div>
                    </td>
                    <td style="color: #666; font-size: 0.85rem;">${c.email}</td>
                    <td style="font-weight: 700;">${c.orderCount}</td>
                    <td style="font-weight: 700; color: var(--sage);">$${c.totalSpend.toFixed(2)}</td>
                    <td style="font-size: 0.75rem; color: #999;">${c.latestOrder}</td>
                    <td>
                        <button class="btn-ghost" title="View History"><i class="fas fa-history"></i></button>
                    </td>
                </tr>
            `;
        });
        html += '</tbody></table>';

        html += '<div class="mobile-only" style="display: flex; flex-direction: column; gap: 15px;">';
        customerData.forEach(c => {
            html += `
                <div class="stat-card" style="padding: 20px;">
                    <div style="display: flex; gap: 12px; align-items: center; margin-bottom: 15px;">
                        <div style="width: 45px; height: 45px; border-radius: 50%; background: var(--sage); color: white; display: flex; align-items: center; justify-content: center; font-weight: 700;">
                            ${(c.name || 'U').charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <p style="font-weight: 700; color: var(--warm-brown);">${c.name || 'Customer'}</p>
                            <p style="font-size: 0.8rem; color: #888;">${c.email}</p>
                        </div>
                    </div>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; background: var(--off-white); padding: 10px; border-radius: 12px;">
                        <div>
                            <span style="font-size: 0.65rem; color: #aaa; text-transform: uppercase; display: block;">Orders</span>
                            <span style="font-weight: 700;">${c.orderCount}</span>
                        </div>
                        <div>
                            <span style="font-size: 0.65rem; color: #aaa; text-transform: uppercase; display: block;">Spend</span>
                            <span style="font-weight: 700; color: var(--sage);">$${c.totalSpend.toFixed(2)}</span>
                        </div>
                    </div>
                </div>
            `;
        });
        html += '</div>';

        list.innerHTML = html;
    } catch (e) {
        console.error("Error rendering customers:", e);
        list.innerHTML = '<p style="text-align:center; color:#ff4757; padding: 40px;">Error loading customer data.</p>';
    }
}

// App Logic Init
document.addEventListener('DOMContentLoaded', async () => {
    await DB.init();
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);

    // Set Profile Info
    const user = Auth.getUser();
    if (user) {
        const nameEl = document.getElementById('user-name');
        const emailEl = document.getElementById('user-email');
        if (nameEl) nameEl.innerText = user.name;
        if (emailEl) emailEl.innerText = user.email;
    }

    if (document.getElementById('foodSearch')) {
        document.getElementById('foodSearch').addEventListener('input', renderFood);
        renderFood();
    }

    updateCartUI();
    if (typeof renderAdminOrders === 'function') renderAdminOrders();
    if (typeof renderAdminFood === 'function') renderAdminFood();
    if (typeof loadAdminSettings === 'function') loadAdminSettings();
});
