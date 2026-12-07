import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, set, onValue, update, push, get, runTransaction, remove } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyCJc_yUXQ_iISFz3vLrKuMeVHMDlc03qVo",
  authDomain: "mickeyclient-5d783.firebaseapp.com",
  databaseURL: "https://mickeyclient-5d783-default-rtdb.firebaseio.com",
  projectId: "mickeyclient-5d783",
  storageBucket: "mickeyclient-5d783.firebasestorage.app",
  messagingSenderId: "973986429420",
  appId: "1:973986429420:web:2ac0a0b7c2ced2861828c9"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

window.addEventListener('error', (e) => console.error('[Global Error]', e.error || e.message));
window.addEventListener('unhandledrejection', (e) => console.error('[Unhandled Promise]', e.reason));

let currentUser = null, userListener = null, currentProducts = [];
let siteMaintenance = false, selectedProduct = null, selectedPlan = null, selectedQty = 1;
let pendingAvatarBase64 = null, pendingAction = null, isProcessingPayment = false;
let resellerCfg = {}, currentLang = localStorage.getItem('mickey_lang') || 'en';
let cart = [], pollInterval = null, productsFetchSeq = 0, paymentsListener = null;
let storeImagesCache = null;

try { const parsed = JSON.parse(localStorage.getItem('mickey_cart') || '[]'); cart = Array.isArray(parsed) ? parsed : []; } catch(e) { cart = []; }

const dict = {
    en: { home:"Home", deposit:"Deposit", orders:"Orders", support:"Support", profile:"Profile", hero_title:"Mickey Store", hero_desc:"We have been operating in the market for years, offering mobile mods and emulators with high performance.", our_products:"Our Products", search_ph:"Search premium products...", buy:"Buy", verified:"Verified", from:"From", digital_store:"Digital Product Store", secure:"Secure checkout", help_faq:"Help & FAQ", faq_desc:"Quick answers about buying, keys, setup and your orders.", msg_admin:"Message @MickeyNvrdie", buying_payment:"Buying and payment", keys_setup:"Keys and Setup", faq_q1:"How do I buy?", faq_a1:"Select the product you want, choose a plan, and click Buy.", faq_q2:"Which payment methods do you accept?", faq_a2:"We accept UPI QR Pay through our automated payment gateway.", faq_q3:"What is a Key and how to use it?", faq_a3:"A Key is your license code to activate the mod.", faq_q4:"My Key is not working.", faq_a4:"Contact our support on Telegram with a screenshot of the error.", my_orders:"My Orders", orders_desc:"All your orders and payment history.", login_to_view:"Please login to view your orders.", login_now:"Login Now", sign_out:"Sign out", guest_mode:"Guest Mode", login_to_manage:"Login to manage your profile and wallet.", login_register:"Login / Register", display_name:"Display Name", change_pass:"Change Password", old_pass:"Old Password", new_pass:"New Password", confirm_pass:"Confirm New Password", save_changes:"Save Changes", logout:"Logout", select_duration:"Select Duration", quantity:"Quantity", how_many:"How many?", choose:"-- Choose --", continue:"Continue", login_required:"Login Required", login_prompt_msg:"Please login to proceed with your secure purchase.", payment_method:"Payment Method", wallet_balance:"Wallet Balance", pay_wallet:"Pay from wallet", total_amount:"Total Amount", pay_now:"Pay Now", login:"Login", register:"Register", user_email:"Username or Email", password:"Password", new_here:"New here?", create_account:"Create Account", full_name:"Full Name", email:"Email Address", username:"Username", password_min:"Password (min 6 chars)", already_account:"Already have an account?", add_funds:"Add Funds", available_balance:"Available Balance", amount_inr:"Amount (INR)", proceed_pay:"Proceed to Pay", maint_title:"Under Maintenance", faq:"FAQ", products:"Products", oos:"Out of Stock", in_stock:"in stock", unlimited_stock:"In stock", coupon_label:"Have a Coupon?", coupon_ph:"Enter coupon code", apply:"Apply", remove:"Remove", discount:"Discount", copy_all_keys:"Copy All Keys", notifications:"Notifications", language:"Language", choose_lang:"Choose your language", no_notifs:"No notifications yet", notif_marked:"All marked as read", notif_cleared:"Notifications cleared" },
    hi: { home:"होम", deposit:"डिपॉजिट", orders:"ऑर्डर्स", support:"सपोर्ट", profile:"प्रोफाइल", hero_title:"मिकी स्टोर", hero_desc:"हम वर्षों से बाजार में काम कर रहे हैं।", our_products:"हमारे प्रोडक्ट्स", search_ph:"प्रीमियम प्रोडक्ट्स खोजें...", buy:"खरीदें", verified:"सत्यापित", from:"शुरुआत", digital_store:"डिजिटल प्रोडक्ट स्टोर", secure:"सुरक्षित चेकआउट", help_faq:"मदद और सामान्य प्रश्न", faq_desc:"खरीदने, चाबियों, सेटअप और अपने ऑर्डर के बारे में त्वरित उत्तर।", msg_admin:"मैसेज @MickeyNvrdie", buying_payment:"खरीदना और भुगतान", keys_setup:"चाबियाँ और सेटअप", faq_q1:"मैं कैसे खरीदूं?", faq_a1:"अपनी पसंद का प्रोडक्ट चुनें।", faq_q2:"आप कौन से भुगतान तरीके स्वीकार करते हैं?", faq_a2:"हम UPI QR पे स्वीकार करते हैं।", faq_q3:"Key क्या है और इसका उपयोग कैसे करें?", faq_a3:"Key आपका लाइसेंस कोड है।", faq_q4:"मेरी Key काम नहीं कर रही है।", faq_a4:"त्रुटि के स्क्रीनशॉट के साथ टेलीग्राम पर संपर्क करें।", my_orders:"मेरे ऑर्डर्स", orders_desc:"आपके सभी ऑर्डर और भुगतान इतिहास।", login_to_view:"अपने ऑर्डर देखने के लिए कृपया लॉग इन करें।", login_now:"अभी लॉगिन करें", sign_out:"साइन आउट", guest_mode:"गेस्ट मोड", login_to_manage:"अपनी प्रोफ़ाइल और वॉलेट प्रबंधित करने के लिए लॉगिन करें।", login_register:"लॉगिन / रजिस्टर", display_name:"डिस्प्ले नाम", change_pass:"पासवर्ड बदलें", old_pass:"पुराना पासवर्ड", new_pass:"नया पासवर्ड", confirm_pass:"नए पासवर्ड की पुष्टि करें", save_changes:"बदलाव सहेजें", logout:"लॉगआउट", select_duration:"अवधि चुनें", quantity:"मात्रा", how_many:"कितने?", choose:"-- चुनें --", continue:"जारी रखें", login_required:"लॉगिन आवश्यक है", login_prompt_msg:"कृपया लॉगिन करें।", payment_method:"भुगतान का तरीका", wallet_balance:"वॉलेट बैलेंस", pay_wallet:"वॉलेट से भुगतान करें", total_amount:"कुल रकम", pay_now:"अभी भुगतान करें", login:"लॉगिन", register:"रजिस्टर", user_email:"यूजरनेम या ईमेल", password:"पासवर्ड", new_here:"नए हैं?", create_account:"खाता बनाएं", full_name:"पूरा नाम", email:"ईमेल पता", username:"यूजरनेम", password_min:"पासवर्ड (न्यूनतम 6 अक्षर)", already_account:"क्या आपके पास पहले से खाता है?", add_funds:"फंड जोड़ें", available_balance:"उपलब्ध बैलेंस", amount_inr:"रकम (INR)", proceed_pay:"भुगतान के लिए आगे बढ़ें", maint_title:"रखरखाव के अधीन", faq:"सामान्य प्रश्न", products:"प्रोडक्ट्स", oos:"स्टॉक में नहीं", in_stock:"स्टॉक में", unlimited_stock:"स्टॉक में", coupon_label:"कूपन है?", coupon_ph:"कूपन कोड दर्ज करें", apply:"लागू करें", remove:"हटाएं", discount:"छूट", copy_all_keys:"सभी कीज़ कॉपी करें", notifications:"सूचनाएं", language:"भाषा", choose_lang:"अपनी भाषा चुनें", no_notifs:"अभी कोई सूचना नहीं", notif_marked:"सभी पढ़ी गई", notif_cleared:"सूचनाएं साफ़ की गईं" }
};

if (!dict[currentLang]) { currentLang = 'en'; try { localStorage.setItem('mickey_lang', 'en'); } catch(e){} }

const CRYPTO_SALT = 'mickey_v1_salt';

// 🔥 FIREBASE SAFE KEY FIX
function sanitizeEmailKey(email) {
    if (!email) return '';
    return email.trim().toLowerCase().replace(/\./g, '_');
}

// 🔥 PURE JS SHA-256 FALLBACK (For HTTP / Local IP testing)
function sha256(ascii) {
    function rightRotate(value, amount) { return (value>>>amount) | (value<<(32-amount)); };
    var mathPow = Math.pow; var maxWord = mathPow(2, 32); var lengthProperty = 'length';
    var i, j; var result = ''; var words = []; var asciiBitLength = ascii[lengthProperty]*8;
    var hash = sha256.h = sha256.h || []; var k = sha256.k = sha256.k || [];
    var primeCounter = k[lengthProperty]; var isComposite = {};
    for (var candidate = 2; primeCounter < 64; candidate++) {
        if (!isComposite[candidate]) {
            for (i = 0; i < 313; i += candidate) { isComposite[i] = candidate; }
            hash[primeCounter] = (mathPow(candidate, .5)*maxWord)|0;
            k[primeCounter++] = (mathPow(candidate, 1/3)*maxWord)|0;
        }
    }
    ascii += '\x80';
    while (ascii[lengthProperty]%64 - 56) ascii += '\x00';
    for (i = 0; i < ascii[lengthProperty]; i++) {
        j = ascii.charCodeAt(i); if (j>>8) return;
        words[i>>2] |= j << ((3 - i)%4)*8;
    }
    words[words[lengthProperty]] = ((asciiBitLength/maxWord)|0);
    words[words[lengthProperty]] = (asciiBitLength);
    for (j = 0; j < words[lengthProperty];) {
        var w = words.slice(j, j += 16); var oldHash = hash; hash = hash.slice(0, 8);
        for (i = 0; i < 64; i++) {
            var w15 = w[i - 15], w2 = w[i - 2]; var a = hash[0], e = hash[4];
            var temp1 = hash[7] + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) + ((e&hash[5])^((~e)&hash[6])) + k[i] + (w[i] = (i < 16) ? w[i] : (w[i - 16] + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15>>>3)) + w[i - 7] + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2>>>10)))|0);
            var temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) + ((a&hash[1])^(a&hash[2])^(hash[1]&hash[2]));
            hash = [(temp1 + temp2)|0].concat(hash); hash[4] = (hash[4] + temp1)|0;
        }
        for (i = 0; i < 8; i++) { hash[i] = (hash[i] + oldHash[i])|0; }
    }
    for (i = 0; i < 8; i++) {
        for (j = 3; j + 1; j--) {
            var b = (hash[i]>>(j*8))&255; result += ((b < 16) ? 0 : '') + b.toString(16);
        }
    }
    return result;
}
function utf8Encode(str) { return unescape(encodeURIComponent(str)); }

async function hashPassword(password) {
    const text = password + '|' + CRYPTO_SALT;
    if (window.crypto && window.crypto.subtle) {
        try {
            const data = new TextEncoder().encode(text);
            const buf = await crypto.subtle.digest('SHA-256', data);
            return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
        } catch(e) { console.warn('[Crypto] Native failed, using JS fallback'); }
    }
    return sha256(utf8Encode(text));
}

async function verifyPassword(stored, input) {
    if (!stored) return false;
    if (/^[a-f0-9]{64}$/i.test(stored)) return stored === await hashPassword(input);
    return stored === input;
}
function isLegacyPassword(stored) { return stored && !/^[a-f0-9]{64}$/i.test(stored); }

function generateSession() {
    if (!window.crypto || !window.crypto.getRandomValues) {
        return "SES-" + Date.now() + "-" + Math.random().toString(36).slice(2);
    }
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    return "SES-" + Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
}

window.setLanguage = (lang) => {
    if (!dict[lang]) lang = 'en';
    currentLang = lang;
    try { localStorage.setItem('mickey_lang', lang); } catch(e){}
    translatePage(); renderProducts(); renderOrders();
    const sel = document.getElementById('lang-select'); if (sel) sel.value = lang;
};

function translatePage() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (!dict[currentLang] || !dict[currentLang][key]) return;
        const newText = dict[currentLang][key];
        if (Array.from(el.children).length === 0) el.textContent = newText;
        else {
            let replaced = false;
            el.childNodes.forEach(node => {
                if (!replaced && node.nodeType === Node.TEXT_NODE && node.textContent.trim()) { node.textContent = newText; replaced = true; }
            });
            if (!replaced) el.insertBefore(document.createTextNode(newText), el.firstChild);
        }
    });
    document.querySelectorAll('[data-i18n-ph]').forEach(el => {
        const key = el.getAttribute('data-i18n-ph');
        if (dict[currentLang] && dict[currentLang][key]) el.placeholder = dict[currentLang][key];
    });
    const sel = document.getElementById('lang-select'); if (sel) sel.value = currentLang;
    document.documentElement.lang = currentLang;
}

function escapeHTML(str) { return str == null ? '' : String(str).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function safeCopy(text, msg) {
    if (!text) return;
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(() => showToast(msg || 'Copied!')).catch(() => fallbackCopy(text, msg || 'Copied!'));
    else fallbackCopy(text, msg || 'Copied!');
}
function fallbackCopy(text, msg) {
    try {
        const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); showToast(msg);
    } catch(e) { showToast('Copy failed', 'error'); }
}

window.toggleTheme = (isDark) => {
    if (isDark) document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    try { localStorage.setItem('mickey_theme', isDark ? 'dark' : 'light'); } catch(e){}
    updateThemeIcon(isDark);
    showToast(isDark ? '🌙 Dark mode on' : '☀️ Light mode on');
};
function updateThemeIcon(isDark) {
    const icon = document.getElementById('theme-icon'), sub = document.getElementById('theme-subtitle');
    if (icon) icon.className = isDark ? 'fas fa-sun' : 'fas fa-moon';
    if (sub) sub.textContent = isDark ? 'Currently dark' : 'Currently light';
}

const BUILTIN_COUPONS = { 'MICKEY10': { type: 'percent', value: 10, min: 0 }, 'WELCOME20': { type: 'percent', value: 20, min: 100 }, 'SAVE50': { type: 'fixed', value: 50, min: 200 }, 'FIRST100': { type: 'fixed', value: 100, min: 500 } };
let dynamicCoupons = {}, appliedCoupon = null;
function getCouponObj(code) {
    if (!code) return null; const clean = code.trim().toUpperCase();
    if (dynamicCoupons[clean]) return dynamicCoupons[clean];
    if (BUILTIN_COUPONS[clean]) return BUILTIN_COUPONS[clean];
    return null;
}

let rawNotifications = [], filteredNotifications = [], notifPanelOpen = false;
function notifKey() { return 'notif_' + (currentUser ? currentUser.uid : 'guest'); }
function getReadNotifs() { try { return JSON.parse(localStorage.getItem('mickey_' + notifKey() + '_read') || '[]'); } catch(e){ return []; } }
function setReadNotifs(a) { try { localStorage.setItem('mickey_' + notifKey() + '_read', JSON.stringify(a)); } catch(e){} }
function getHiddenNotifs() { try { return JSON.parse(localStorage.getItem('mickey_' + notifKey() + '_hidden') || '[]'); } catch(e){ return []; } }
function setHiddenNotifs(a) { try { localStorage.setItem('mickey_' + notifKey() + '_hidden', JSON.stringify(a)); } catch(e){} }
function timeAgo(ts) {
    if (!ts) return ''; const diff = Date.now() - ts;
    if (diff < 60000) return 'Just now'; const m = Math.floor(diff / 60000);
    if (m < 60) return m + 'm ago'; const h = Math.floor(m / 60);
    if (h < 24) return h + 'h ago'; return Math.floor(h / 24) + 'd ago';
}
function syncNotifications() {
    onValue(ref(db, 'notifications'), (snap) => { rawNotifications = snap.exists() ? Object.keys(snap.val()).map(id => ({ id, ...snap.val()[id] })) : []; refilterNotifications(); });
}
function refilterNotifications() {
    const hidden = getHiddenNotifs();
    filteredNotifications = rawNotifications.filter(n => {
        if (!n.target || n.target === 'all') return true; if (currentUser && n.target === currentUser.uid) return true; return false;
    }).filter(n => !hidden.includes(n.id)).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    renderNotifBadge(); if (notifPanelOpen) renderNotifPanel();
}
function renderNotifBadge() {
    const unread = filteredNotifications.filter(n => !getReadNotifs().includes(n.id)).length;
    const badge = document.getElementById('notif-badge'), btn = document.getElementById('notif-btn');
    if (badge) { if (unread > 0) { badge.innerText = unread > 9 ? '9+' : unread; badge.classList.remove('hidden'); } else badge.classList.add('hidden'); }
    if (btn) { if (unread > 0) btn.classList.add('has-unread'); else btn.classList.remove('has-unread'); }
}
function renderNotifPanel() {
    const list = document.getElementById('notif-list'); if (!list) return;
    const read = getReadNotifs();
    if (filteredNotifications.length === 0) { list.innerHTML = `<div class="notif-empty"><i class="fas fa-bell-slash"></i><p>${dict[currentLang].no_notifs}</p></div>`; return; }
    const iconMap = { promo: 'fa-gift', order: 'fa-box', warning: 'fa-exclamation-triangle', success: 'fa-check-circle', info: 'fa-info-circle' };
    list.innerHTML = filteredNotifications.map(n => {
        const isUnread = !read.includes(n.id), type = n.type || 'info';
        return `<div class="notif-item ${isUnread ? 'unread' : ''}" data-notif-id="${escapeHTML(n.id)}"><div class="notif-item-icon ${type}"><i class="fas ${iconMap[type] || 'fa-bell'}"></i></div><div class="notif-item-content"><div class="notif-item-title">${escapeHTML(n.title)}</div><div class="notif-item-msg">${escapeHTML(n.message)}</div><div class="notif-item-time">${timeAgo(n.timestamp)}</div></div>${isUnread ? '<div class="notif-dot"></div>' : ''}</div>`;
    }).join('');
    if (!list._delegated) {
        list.addEventListener('click', (e) => {
            const item = e.target.closest('.notif-item'); if (!item) return;
            const r = getReadNotifs();
            if (!r.includes(item.dataset.notifId)) { r.push(item.dataset.notifId); setReadNotifs(r); renderNotifBadge(); renderNotifPanel(); }
        });
        list._delegated = true;
    }
}
window.toggleNotifPanel = () => {
    const panel = document.getElementById('notif-panel'); if (!panel) return;
    notifPanelOpen = !notifPanelOpen;
    if (notifPanelOpen) { renderNotifPanel(); panel.classList.remove('hidden'); } else panel.classList.add('hidden');
};
window.markAllNotifsRead = () => { setReadNotifs(filteredNotifications.map(n => n.id)); renderNotifBadge(); renderNotifPanel(); showToast(dict[currentLang].notif_marked); };
window.clearAllNotifs = () => { const hidden = getHiddenNotifs(); filteredNotifications.forEach(n => { if (!hidden.includes(n.id)) hidden.push(n.id); }); setHiddenNotifs(hidden); refilterNotifications(); showToast(dict[currentLang].notif_cleared); };
document.addEventListener('click', (e) => {
    const panel = document.getElementById('notif-panel'), btn = document.getElementById('notif-btn');
    if (panel && !panel.classList.contains('hidden') && btn && !panel.contains(e.target) && !btn.contains(e.target)) { panel.classList.add('hidden'); notifPanelOpen = false; }
});

window.addEventListener('load', async () => {
    try {
        translatePage(); updateCartBadge();
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        if (document.getElementById('theme-toggle-input')) document.getElementById('theme-toggle-input').checked = isDark;
        updateThemeIcon(isDark); if (document.getElementById('lang-select')) document.getElementById('lang-select').value = currentLang;

        const cached = localStorage.getItem('cached_products');
        if (cached) { try { currentProducts = JSON.parse(cached); renderProducts(); setupPOTD(); } catch(e){} }

        const uid = localStorage.getItem('mickey_uid'), token = localStorage.getItem('mickey_token');
        if (uid && token) {
            try {
                const snap = await get(ref(db, `users/${uid}`));
                if (snap.exists() && snap.val().sessionToken === token) await fetchUserData(uid);
                else { localStorage.removeItem('mickey_uid'); localStorage.removeItem('mickey_token'); cart = []; localStorage.removeItem('mickey_cart'); updateCartBadge(); }
            } catch(e) { console.warn('[Session restore failed]', e); }
        }

        fetchProducts(); syncMaintenance(); syncAutoPaymentSettings(); syncNotifications(); syncResellerAPI();
        onValue(ref(db, 'coupons'), (snap) => { dynamicCoupons = snap.exists() ? snap.val() : {}; });

        const avatarInput = document.getElementById('avatar-upload');
        if (avatarInput) {
            avatarInput.addEventListener('change', function(e) {
                const file = e.target.files && e.target.files[0]; if (!file) return;
                if (file.size > 800 * 1024) return showToast("Image must be < 800KB", "error");
                const reader = new FileReader();
                reader.onload = (ev) => { pendingAvatarBase64 = ev.target.result; document.getElementById('prof-avatar-img').src = pendingAvatarBase64; };
                reader.readAsDataURL(file);
            });
        }
        document.querySelectorAll('.modal-overlay').forEach(overlay => overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                if (overlay.id === 'auth-modal') closeAuthModal();
                else overlay.classList.remove('active');
            }
        }));

        maybeAutoClaimPending();
        setTimeout(recoverPendingPayments, 3000);
    } catch(e) { console.error('Init error:', e); }
});

window.showToast = (msg, type = 'success') => {
    try {
        const container = document.getElementById('toast-container'); if (!container) return;
        const toast = document.createElement('div'); toast.className = `toast ${type}`;
        toast.innerHTML = `<i class="fas ${type === 'error' ? 'fa-circle-exclamation' : 'fa-circle-check'}"></i> ${escapeHTML(msg)}`;
        container.appendChild(toast); setTimeout(() => { toast.style.opacity = '0'; setTimeout(() => toast.remove(), 300); }, 3000);
    } catch(e) {}
};
function showConfetti() {
    try {
        const colors = ['#10b981', '#059669', '#fbbf24', '#ef4444', '#3b82f6', '#8b5cf6'];
        for (let i = 0; i < 25; i++) {
            const c = document.createElement('div'); c.className = 'confetti-piece'; c.style.left = (Math.random() * 100) + 'vw';
            c.style.background = colors[Math.floor(Math.random() * colors.length)]; c.style.animationDuration = (1.2 + Math.random() * 1.2) + 's';
            if (Math.random() > 0.5) c.style.borderRadius = '50%'; document.body.appendChild(c); setTimeout(() => c.remove(), 3000);
        }
    } catch(e) {}
}

window.switchTab = (tab) => {
    document.querySelectorAll('.dock-item').forEach(el => el.classList.remove('active'));
    if (document.getElementById(`dock-${tab}`)) document.getElementById(`dock-${tab}`).classList.add('active');
    document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
    if (document.getElementById(`view-${tab}`)) document.getElementById(`view-${tab}`).classList.add('active');
    window.scrollTo(0, 0);
    requestAnimationFrame(() => { if (tab === 'orders') renderOrders(); if (tab === 'profile') updateUIForUser(); });
};

function syncMaintenance() {
    onValue(ref(db, 'site_settings/maintenance'), (snap) => {
        const d = snap.val(); siteMaintenance = !!(d && d.enabled);
        const overlay = document.getElementById('site-maint-overlay'); if (!overlay) return;
        if (siteMaintenance) { document.getElementById('site-maint-text').innerText = d.message || "We are upgrading..."; overlay.classList.remove('hidden'); }
        else overlay.classList.add('hidden');
    });
}
function syncResellerAPI() { onValue(ref(db, 'reseller_api'), (snap) => { resellerCfg = snap.exists() ? snap.val() : {}; }); }

let potdProductId = null;
function setupPOTD() {
    if (currentProducts.length === 0) return;
    const potd = currentProducts.find(p => !p.maintenance) || currentProducts[0]; if (!potd) return;
    potdProductId = potd.id;
    document.getElementById('potd-img').src = potd.image; document.getElementById('potd-name').innerText = potd.name;
    if (potd.plans.length > 0) document.getElementById('potd-price').innerText = 'From ₹' + Math.min(...potd.plans.map(pl => pl.price)).toFixed(2);
}
window.openPOTD = () => { if (potdProductId) window.openBuyModal(potdProductId); };

function fetchProducts() {
    if (storeImagesCache === null) {
        get(ref(db, 'store_products')).then(s => {
            storeImagesCache = s.exists() ? s.val() : {};
            if (currentProducts.length > 0) renderProducts();
        }).catch(() => { storeImagesCache = {}; });
    }
    onValue(ref(db, 'store_management'), (snap) => {
        const seq = ++productsFetchSeq;
        try {
            const data = snap.exists() ? snap.val() : {};
            const imgData = storeImagesCache || {};
            currentProducts = Object.keys(data).map(key => {
                const pObj = data[key] || {}, meta = pObj._meta || {};
                const planKeys = Object.keys(pObj).filter(k => k !== '_meta');
                const plans = planKeys.map(pk => {
                    const p = pObj[pk] || {}, parsedStock = p.stock !== undefined && p.stock !== null ? parseInt(p.stock) : null;
                    return { id: pk, days: p.daysPlan || pk, price: parseFloat(p.priceRate || 0), stock: Number.isFinite(parsedStock) ? parsedStock : null };
                }).filter(pl => Number.isFinite(pl.price));
                const firstPlan = pObj[planKeys[0]] || {};
                return { id: key, name: meta.name || firstPlan.productName || key, plans, maintenance: meta.maintenance === true, tags: (meta.tags || 'Android').replace(/,/g, ', '), image: meta.image || (imgData[key] && imgData[key].image) || `https://ui-avatars.com/api/?name=${encodeURIComponent(meta.name || key)}&background=1c1c1e&color=10b981&size=150&font-size=0.3` };
            }).filter(p => p.plans.length > 0);
            try { localStorage.setItem('cached_products', JSON.stringify(currentProducts)); } catch(e){}
            if (seq === productsFetchSeq) { renderProducts(); setupPOTD(); }
        } catch(e) { console.error('[fetchProducts]', e); }
    });
}

window.debouncedRender = () => { clearTimeout(window.renderTimeout); window.renderTimeout = setTimeout(renderProducts, 200); };

function renderProducts() {
    try {
        const grid = document.getElementById('products-grid'); if (!grid) return;
        const searchInput = document.getElementById('search-input');
        const search = (searchInput ? searchInput.value : '').toLowerCase();
        if (currentProducts.length === 0) { grid.innerHTML = `<div class="empty-state"><i class="fas fa-box-open"></i>No products available right now.</div>`; return; }
        const filtered = currentProducts.filter(p => p.name.toLowerCase().includes(search));
        if (filtered.length === 0) { grid.innerHTML = `<div class="empty-state"><i class="fas fa-search"></i>No products match your search.</div>`; return; }
        grid.innerHTML = filtered.map(p => {
            const minPrice = p.plans.length > 0 ? Math.min(...p.plans.map(pl => pl.price)) : 0;
            return `<div class="product-card">
                <div class="product-header">
                    <div class="ph-title-row"><i class="fab fa-android ph-android-icon"></i><div class="ph-title">${escapeHTML(p.name)}</div></div>
                    ${p.maintenance ? `<div style="font-size:10px; font-weight:700; color:#f59e0b;"><i class="fas fa-tools"></i> Under Maintenance</div>` : `<div class="verified-badge"><i class="fas fa-check-circle"></i> ${dict[currentLang].verified}</div>`}
                    <div class="stars"><i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star"></i> 5.0</div>
                </div>
                <div class="product-image-area">
                    <img src="${escapeHTML(p.image)}" loading="lazy" onload="this.classList.add('loaded')" onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(p.name)}&background=1c1c1e&color=10b981'">
                    ${p.maintenance ? `<div class="maint-overlay"><div class="maint-icon"><i class="fas fa-wrench"></i></div><span>Maintenance</span></div>` : ''}
                </div>
                <div class="product-tag-wrapper"><div class="product-tag"><i class="fab fa-android"></i> ${escapeHTML(p.tags)}</div></div>
                <div class="product-price-row"><i class="fas fa-tag"></i> <span>${dict[currentLang].from} ₹${minPrice.toFixed(2)}</span></div>
                <div class="product-actions"><button class="btn-buy" data-product-id="${escapeHTML(p.id)}" ${p.maintenance ? 'disabled' : ''}>${p.maintenance ? 'Unavailable' : `<i class="fas fa-shopping-cart"></i> ${dict[currentLang].buy}`}</button></div>
            </div>`;
        }).join('');
        grid.querySelectorAll('.btn-buy[data-product-id]').forEach(btn => btn.addEventListener('click', () => window.openBuyModal(btn.dataset.productId)));
    } catch(e) {}
}

function updateStepIndicator(step) {
    for (let i = 1; i <= 3; i++) {
        const dot = document.getElementById('si-' + i), line = document.getElementById('sl-' + i);
        if (dot) { dot.classList.remove('active', 'done'); if (i < step) dot.classList.add('done'); if (i === step) dot.classList.add('active'); }
        if (line) { line.classList.remove('active'); if (i < step) line.classList.add('active'); }
    }
}

window.openBuyModal = (productId) => {
    try {
        if (siteMaintenance) return showToast("Site is under maintenance", "error");
        selectedProduct = currentProducts.find(p => p.id === productId);
        if (!selectedProduct || selectedProduct.maintenance) return showToast("Product unavailable", "error");
        selectedPlan = null; selectedQty = 1; appliedCoupon = null;
        document.getElementById('bm-title').innerText = selectedProduct.name;
        document.getElementById('bm-plan-select').innerHTML = `<option value="" disabled selected>${dict[currentLang].choose || '-- Choose --'}</option>` + selectedProduct.plans.map((pl, idx) => `<option value="${idx}">${escapeHTML(pl.days)} - ₹${pl.price.toFixed(2)}</option>`).join('');
        document.getElementById('bm-qty').innerText = selectedQty; document.getElementById('bm-price-box').classList.add('hidden');
        document.getElementById('bm-continue-1').disabled = true; document.getElementById('bm-add-cart').disabled = true;
        resetCouponUI(); goToModalStep(1); document.getElementById('buy-modal').classList.add('active');
    } catch(e) {}
};
window.closeBuyModal = () => { document.getElementById('buy-modal').classList.remove('active'); resetCouponUI(); };
function resetCouponUI() {
    appliedCoupon = null; if (document.getElementById('bm-coupon-input')) document.getElementById('bm-coupon-input').value = '';
    if (document.getElementById('coupon-applied')) document.getElementById('coupon-applied').classList.add('hidden');
    if (document.getElementById('coupon-form')) document.getElementById('coupon-form').classList.remove('hidden');
    if (document.getElementById('bm-discount-row')) document.getElementById('bm-discount-row').classList.add('hidden');
}

window.updateQty = (d) => {
    if (!selectedPlan) return;
    selectedQty = Math.max(1, Math.min(selectedPlan.stock !== null ? selectedPlan.stock : 999, selectedQty + d));
    document.getElementById('bm-qty').innerText = selectedQty; document.getElementById('bm-price-label').innerText = (selectedPlan.price * selectedQty).toFixed(2);
    if (appliedCoupon) updateBuyTotal();
};

window.updateModalPrice = () => {
    try {
        const idx = document.getElementById('bm-plan-select').value, box = document.getElementById('bm-price-box'), btn = document.getElementById('bm-continue-1'), cartBtn = document.getElementById('bm-add-cart'), stockLabel = document.getElementById('bm-stock-label');
        if (idx === "") { selectedPlan = null; box.classList.add('hidden'); btn.disabled = true; cartBtn.disabled = true; return; }
        selectedPlan = selectedProduct.plans[parseInt(idx)];
        if (selectedPlan.stock !== null && selectedQty > selectedPlan.stock) { selectedQty = Math.max(1, selectedPlan.stock); document.getElementById('bm-qty').innerText = selectedQty; }
        document.getElementById('bm-days-label').innerText = selectedPlan.days; document.getElementById('bm-price-label').innerText = (selectedPlan.price * selectedQty).toFixed(2);
        const stock = selectedPlan.stock;
        if (stock === null) { stockLabel.innerText = dict[currentLang].unlimited_stock; stockLabel.style.color = 'var(--primary)'; btn.disabled = false; cartBtn.disabled = false; }
        else if (stock > 0) { stockLabel.innerText = `${stock} ${dict[currentLang].in_stock}`; stockLabel.style.color = 'var(--primary)'; btn.disabled = false; cartBtn.disabled = false; }
        else { stockLabel.innerText = dict[currentLang].oos; stockLabel.style.color = 'var(--red-glow)'; btn.disabled = true; cartBtn.disabled = true; }
        box.classList.remove('hidden'); if (appliedCoupon) updateBuyTotal();
    } catch(e) {}
};

window.goToModalStep = (step) => {
    try {
        ['bm-step-1','bm-step-2','bm-step-3'].forEach(id => document.getElementById(id).classList.add('hidden'));
        updateStepIndicator(step);
        if (step === 1) document.getElementById('bm-step-1').classList.remove('hidden');
        else if (step === 2) {
            if (!selectedPlan) return showToast("Select a duration first", "error");
            document.getElementById('bm-step-2').classList.remove('hidden');
            const btn = document.getElementById('btn-step2-action');
            if (currentUser) {
                document.getElementById('bm-user-details').classList.remove('hidden'); document.getElementById('bm-login-prompt').classList.add('hidden');
                document.getElementById('bm-user-name').innerText = currentUser.username || 'User'; document.getElementById('bm-user-email').innerText = currentUser.email || 'No email';
                document.getElementById('bm-user-balance').innerHTML = '<i class="fas fa-wallet"></i> Wallet: ₹' + parseFloat(currentUser.balance || 0).toFixed(2);
                if (currentUser.avatarUrl) { document.getElementById('bm-user-avatar').src = currentUser.avatarUrl; document.getElementById('bm-user-avatar').classList.remove('hidden'); document.getElementById('bm-user-icon-fallback').classList.add('hidden'); }
                else { document.getElementById('bm-user-avatar').classList.add('hidden'); document.getElementById('bm-user-icon-fallback').classList.remove('hidden'); }
                btn.innerHTML = `${dict[currentLang].continue || 'Continue'} <i class="fas fa-arrow-right"></i>`; btn.onclick = () => goToModalStep(3);
            } else {
                document.getElementById('bm-user-details').classList.add('hidden'); document.getElementById('bm-login-prompt').classList.remove('hidden');
                btn.innerHTML = dict[currentLang].login || 'Login'; btn.onclick = () => openAuthModal();
            }
        } else if (step === 3) {
            if (!currentUser) return openAuthModal();
            document.getElementById('bm-step-3').classList.remove('hidden'); updateBuyTotal();
        }
    } catch(e) {}
};

function recalcTotals() {
    const baseTotal = selectedPlan ? selectedPlan.price * selectedQty : 0; let discount = 0;
    if (appliedCoupon) {
        const coupon = getCouponObj(appliedCoupon.code);
        if (coupon && baseTotal >= (coupon.min || 0)) { discount = coupon.type === 'percent' ? baseTotal * coupon.value / 100 : coupon.value; discount = Math.min(discount, baseTotal); appliedCoupon.discount = discount; }
        else { appliedCoupon = null; resetCouponUI(); }
    }
    return { baseTotal, discount, finalTotal: Math.max(0, baseTotal - discount) };
}
function updateBuyTotal() {
    const { discount, finalTotal } = recalcTotals();
    document.getElementById('bm-total').innerText = finalTotal.toFixed(2);
    if (appliedCoupon && discount > 0) { document.getElementById('bm-discount-row').classList.remove('hidden'); document.getElementById('bm-discount-amount').innerText = discount.toFixed(2); }
    else document.getElementById('bm-discount-row').classList.add('hidden');
}

window.applyCoupon = () => {
    try {
        const code = (document.getElementById('bm-coupon-input').value || '').trim().toUpperCase();
        if (!code) return showToast('Enter coupon', 'error');
        const coupon = getCouponObj(code); if (!coupon) return showToast('Invalid coupon', 'error');
        if (selectedPlan.price * selectedQty < (coupon.min || 0)) return showToast(`Min ₹${coupon.min} required`, 'error');
        appliedCoupon = { code, discount: 0 };
        document.getElementById('coupon-code-text').innerText = code; document.getElementById('coupon-form').classList.add('hidden');
        document.getElementById('coupon-applied').classList.remove('hidden'); updateBuyTotal(); showToast(`Coupon applied! 🎉`);
    } catch(e) {}
};
window.removeCoupon = () => { appliedCoupon = null; resetCouponUI(); updateBuyTotal(); showToast('Coupon removed'); };

async function decrementStock(productId, planId, qty) {
    const result = await runTransaction(ref(db, `store_management/${productId}/${planId}/stock`), (stock) => {
        if (stock === null || stock === undefined) return; if (stock < qty) return; return stock - qty;
    });
    return { ok: result.committed || result.snapshot.val() === null || result.snapshot.val() === undefined };
}
async function restoreStock(productId, planId, qty) { await runTransaction(ref(db, `store_management/${productId}/${planId}/stock`), (stock) => { if (stock !== null && stock !== undefined) return stock + qty; return stock; }); }
async function refundBalance(uid, amount) { await runTransaction(ref(db, `users/${uid}`), (user) => { if (user) user.balance = parseFloat(user.balance || 0) + amount; return user; }); }

window.addToCartFromModal = () => {
    if (!selectedPlan) return;
    const existingIdx = cart.findIndex(item => item.productId === selectedProduct.id && item.planId === selectedPlan.id);
    const maxQty = selectedPlan.stock ?? 999;
    if (existingIdx > -1) cart[existingIdx].qty = Math.min(maxQty, cart[existingIdx].qty + selectedQty);
    else cart.push({ productId: selectedProduct.id, name: selectedProduct.name, planId: selectedPlan.id, days: selectedPlan.days, price: selectedPlan.price, qty: selectedQty, stock: selectedPlan.stock });
    localStorage.setItem('mickey_cart', JSON.stringify(cart)); updateCartBadge(); showToast("Added to cart!"); closeBuyModal();
};
function updateCartBadge() {
    const badge = document.getElementById('cart-badge'); if (!badge) return;
    const count = cart.reduce((sum, item) => sum + (item.qty || 0), 0);
    if (count > 0) { badge.innerText = count; badge.classList.remove('hidden'); } else badge.classList.add('hidden');
}
window.openCart = () => {
    if (cart.length === 0) return showToast("Cart empty", "error");
    const container = document.getElementById('cart-items-container'); let total = 0;
    container.innerHTML = cart.map((item, idx) => {
        const itemTotal = item.price * item.qty; total += itemTotal;
        return `<div class="cart-item"><div class="cart-item-info"><h4>${escapeHTML(item.name)}</h4><p>${escapeHTML(item.days)} × ${item.qty}</p></div><div style="display:flex; align-items:center; gap:12px;"><div class="cart-item-price">₹${itemTotal.toFixed(2)}</div><button class="cart-remove-btn" onclick="removeFromCart(${idx})"><i class="fas fa-trash-alt"></i></button></div></div>`;
    }).join('');
    document.getElementById('cart-total-price').innerText = total.toFixed(2); document.getElementById('cart-modal').classList.add('active');
};
window.closeCartModal = () => document.getElementById('cart-modal').classList.remove('active');
window.removeFromCart = (idx) => { cart.splice(idx, 1); localStorage.setItem('mickey_cart', JSON.stringify(cart)); updateCartBadge(); if (cart.length === 0) closeCartModal(); else openCart(); };

async function fetchResellerKey(productId, planId, qty, deviceId = "web_default") {
    if (!resellerCfg || !resellerCfg.enabled) return { success: false, error: "Reseller API disabled by admin" };
    const mapping = Object.values(resellerCfg.mappings || {}).find(m => m.localProduct === productId && m.localPlan === planId);
    if (!mapping) return { success: false, error: "Product mapping missing in Admin Panel" };
    const formData = new URLSearchParams();
    formData.append('api_key', resellerCfg.apiKey);
    formData.append('action', 'buy');
    formData.append('product_id', mapping.externalId);
    formData.append('duration', mapping.duration);
    formData.append('quantity', qty);
    if (mapping.deviceBound) formData.append('device_id', deviceId);
    const headers = { 'Content-Type': 'application/x-www-form-urlencoded' };
    if (resellerCfg.masterKey) headers['X-master-key'] = resellerCfg.masterKey;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);
    try {
        const res = await fetch(resellerCfg.apiUrl, { method: 'POST', headers, body: formData.toString(), signal: controller.signal });
        clearTimeout(timeoutId);
        const text = await res.text();
        let data = null;
        try { data = JSON.parse(text); } catch(e) {
            if (text.length > 5 && text.length < 100 && !text.includes('<') && !text.includes('{')) return { success: true, key: text.trim() };
            return { success: false, error: "Invalid response format from API" };
        }
        let key = data.key || data.keys || data.keyCode || data.api_key || data.license || data.token;
        if (!key && data.data) key = data.data.key || data.data.keys || data.data.keyCode || data.data.license;
        if (!key && data.result) key = data.result.key || data.result;
        if (key) return { success: true, key: String(key) };
        const errorMsg = data.message || data.error || data.msg || JSON.stringify(data);
        return { success: false, error: errorMsg };
    } catch (e) {
        clearTimeout(timeoutId);
        if (e.name === 'AbortError') return { success: false, error: "API timeout (20s)" };
        return { success: false, error: "Network/CORS Error. Check API URL." };
    }
}

window.processCartPayment = async () => {
    if (isProcessingPayment) return;
    if (!currentUser) { pendingAction = 'cart_checkout'; closeCartModal(); return openAuthModal(); }
    if (cart.length === 0 || siteMaintenance) return;
    isProcessingPayment = true;
    const btn = document.querySelector('#cart-modal .btn-action'), btnOriginal = btn ? btn.innerHTML : '';
    if (btn) { btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...'; btn.disabled = true; }

    let total = 0, decrementedItems = [], balanceDeducted = false;
    try {
        for (const item of cart) {
            const fresh = await get(ref(db, `store_management/${item.productId}/${item.planId}`));
            if (!fresh.exists()) throw new Error(`${item.name} no longer available`);
            const live = fresh.val(), liveStock = live.stock !== undefined && live.stock !== null ? parseInt(live.stock) : null;
            if (liveStock !== null && liveStock < item.qty) throw new Error(`${item.name} insufficient stock`);
            if (Math.abs(parseFloat(live.priceRate || 0) - item.price) > 0.01) throw new Error(`${item.name} price changed. Re-open cart.`);
        }
        total = cart.reduce((s, i) => s + i.price * i.qty, 0);

        const result = await runTransaction(ref(db, `users/${currentUser.uid}`), (user) => {
            if (user) { if (parseFloat(user.balance) < total) return; user.balance = parseFloat(user.balance) - total; }
            return user;
        });
        if (!result.committed) throw new Error('INSUFFICIENT_BALANCE');
        balanceDeducted = true;

        for (const item of cart) {
            const dec = await decrementStock(item.productId, item.planId, item.qty);
            if (!dec.ok) throw new Error('STOCK_CONFLICT');
            decrementedItems.push(item);
        }

        const generatedKeysBatch = [];
        for (const item of cart) {
            let keyCode = "";
            if (resellerCfg && resellerCfg.enabled) {
                const apiRes = await fetchResellerKey(item.productId, item.planId, item.qty);
                if (!apiRes.success) throw new Error(`API Error: ${apiRes.error} (Contact Admin)`);
                keyCode = apiRes.key;
            } else {
                keyCode = "KEY-" + Math.random().toString(36).substring(2, 10).toUpperCase();
            }
            generatedKeysBatch.push({ item, keyCode });
        }
        for (const { item, keyCode } of generatedKeysBatch) {
            await push(ref(db, `users/${currentUser.uid}/generatedKeys`), {
                product: item.name, duration: item.days, qty: item.qty, keyCode, timestamp: new Date().toISOString()
            });
        }

        cart = []; localStorage.removeItem('mickey_cart'); updateCartBadge();
        showToast("Cart purchase successful!"); showConfetti(); closeCartModal(); switchTab('orders');
    } catch (e) {
        if (balanceDeducted && total > 0) { try { await refundBalance(currentUser.uid, total); } catch(_){} }
        for (const d of decrementedItems) { try { await restoreStock(d.productId, d.planId, d.qty); } catch(_){} }
        let msg = e.message;
        if (msg === 'INSUFFICIENT_BALANCE') msg = 'Insufficient balance!';
        else if (msg === 'STOCK_CONFLICT') msg = 'Stock issue, refunded';
        showToast(msg, "error");
    } finally {
        isProcessingPayment = false;
        if (btn) { btn.innerHTML = btnOriginal; btn.disabled = false; }
    }
};

window.processPayment = async () => {
    if (isProcessingPayment) return;
    if (!currentUser) return openAuthModal();
    if (!selectedPlan || !selectedProduct || siteMaintenance) return;
    isProcessingPayment = true;
    const btn = document.getElementById('btn-pay'), btnOriginal = btn ? btn.innerHTML : '';
    if (btn) { btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...'; btn.disabled = true; }
    let balanceDeducted = false, stockDecremented = false, finalTotal = 0;
    try {
        const freshSnap = await get(ref(db, `store_management/${selectedProduct.id}/${selectedPlan.id}`));
        if (!freshSnap.exists()) throw new Error('Product no longer available');
        const freshPlan = freshSnap.val(), freshPrice = parseFloat(freshPlan.priceRate || 0);
        const freshStock = freshPlan.stock !== undefined && freshPlan.stock !== null ? parseInt(freshPlan.stock) : null;
        if (Math.abs(freshPrice - selectedPlan.price) > 0.01) throw new Error(`Price changed to ₹${freshPrice}. Reopen modal.`);
        if (freshStock !== null && freshStock < selectedQty) throw new Error("Insufficient stock now");

        const calc = recalcTotals(); finalTotal = calc.finalTotal;

        const result = await runTransaction(ref(db, `users/${currentUser.uid}`), (user) => {
            if (user) { if (parseFloat(user.balance) < finalTotal) return; user.balance = parseFloat(user.balance) - finalTotal; }
            return user;
        });
        if (!result.committed) throw new Error('INSUFFICIENT_BALANCE');
        balanceDeducted = true;

        if (freshStock !== null) {
            const dec = await decrementStock(selectedProduct.id, selectedPlan.id, selectedQty);
            if (!dec.ok) throw new Error('STOCK_CONFLICT');
            stockDecremented = true;
        }

        let keyCode = "";
        if (resellerCfg && resellerCfg.enabled) {
            const apiRes = await fetchResellerKey(selectedProduct.id, selectedPlan.id, selectedQty);
            if (!apiRes.success) throw new Error(`API Error: ${apiRes.error} (Contact Admin)`);
            keyCode = apiRes.key;
        } else {
            keyCode = "KEY-" + Math.random().toString(36).substring(2, 10).toUpperCase();
        }

        const orderData = { product: selectedProduct.name, duration: selectedPlan.days, qty: selectedQty, keyCode, timestamp: new Date().toISOString() };
        if (appliedCoupon && calc.discount > 0) {
            orderData.couponCode = appliedCoupon.code; orderData.discount = calc.discount.toFixed(2);
            orderData.baseTotal = (selectedPlan.price * selectedQty).toFixed(2); orderData.finalTotal = finalTotal.toFixed(2);
        }
        await push(ref(db, `users/${currentUser.uid}/generatedKeys`), orderData);
        showToast("Purchase successful! 🎉"); showConfetti(); closeBuyModal(); switchTab('orders');
    } catch (e) {
        if (balanceDeducted && finalTotal > 0) { try { await refundBalance(currentUser.uid, finalTotal); } catch(_){} }
        if (stockDecremented) { try { await restoreStock(selectedProduct.id, selectedPlan.id, selectedQty); } catch(_){} }
        let msg = e.message;
        if (msg === 'INSUFFICIENT_BALANCE') msg = 'Insufficient balance!';
        else if (msg === 'STOCK_CONFLICT') msg = 'Stock unavailable, refunded';
        showToast(msg, "error");
    } finally {
        isProcessingPayment = false;
        if (btn) { btn.innerHTML = btnOriginal; btn.disabled = false; }
    }
};

window.openAuthModal = () => document.getElementById('auth-modal').classList.add('active');
window.closeAuthModal = () => {
    document.getElementById('auth-modal').classList.remove('active');
    document.getElementById('login-password').value = ''; document.getElementById('reg-password').value = '';
    pendingAction = null;
};
window.toggleAuthForm = () => {
    document.getElementById('login-form').classList.toggle('hidden'); document.getElementById('register-form').classList.toggle('hidden');
    document.getElementById('auth-title').innerText = document.getElementById('login-form').classList.contains('hidden') ? dict[currentLang].register : dict[currentLang].login;
};

async function findUserByLogin(u) {
    try {
        const idx = await get(ref(db, `username_index/${u}`));
        if (idx.exists()) {
            const userSnap = await get(ref(db, `users/${idx.val()}`));
            if (userSnap.exists()) return { uid: idx.val(), userData: userSnap.val() };
        }
    } catch(e) { console.warn('[findUser] username_index:', e.message); }

    if (u.includes('@')) {
        const safeEmail = sanitizeEmailKey(u);
        try {
            const idx = await get(ref(db, `email_index/${safeEmail}`));
            if (idx.exists()) {
                const userSnap = await get(ref(db, `users/${idx.val()}`));
                if (userSnap.exists()) return { uid: idx.val(), userData: userSnap.val() };
            }
        } catch(e) { console.warn('[findUser] email_index:', e.message); }
    }

    try {
        const snap = await Promise.race([
            get(ref(db, 'users')),
            new Promise((_, rej) => setTimeout(() => rej(new Error('TIMEOUT')), 6000))
        ]);
        if (!snap.exists()) return null;
        let matchedUid = null, userData = null;
        snap.forEach(child => {
            if (matchedUid) return;
            const d = child.val();
            if ((d.username && d.username.toLowerCase() === u) || (d.email && d.email.toLowerCase() === u)) { matchedUid = child.key; userData = d; }
        });
        if (matchedUid && userData) {
            try {
                if (userData.username) await set(ref(db, `username_index/${userData.username.toLowerCase()}`), matchedUid);
                if (userData.email) await set(ref(db, `email_index/${sanitizeEmailKey(userData.email)}`), matchedUid);
            } catch(_) {}
            return { uid: matchedUid, userData };
        }
    } catch(e) {
        console.warn('[findUser] full scan unavailable:', e.message);
        throw new Error('LOGIN_NO_INDEX');
    }
    return null;
}

window.handleLogin = async () => {
    const btn = document.querySelector('#login-form .btn-action');
    if (btn && btn.disabled) return;
    const btnOriginal = btn ? btn.innerHTML : '';
    if (btn) { btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Logging in...'; btn.disabled = true; }

    try {
        const u = document.getElementById('login-username').value.trim().toLowerCase();
        const p = document.getElementById('login-password').value;
        if (!u || !p) { showToast("Fill all fields", "error"); return; }

        let found;
        try { found = await findUserByLogin(u); }
        catch (findErr) {
            if (findErr.message === 'LOGIN_NO_INDEX') {
                showToast("Account lookup failed — index missing & scan blocked. Contact support.", "error");
            } else {
                showToast("Lookup error: " + findErr.message, "error");
            }
            return;
        }
        if (!found) { showToast("User not found. Try registering first.", "error"); return; }
        const { uid: matchedUid, userData } = found;

        if (!userData.password) { showToast("Account data corrupted. Contact support.", "error"); return; }
        if (!(await verifyPassword(userData.password, p))) { showToast("Invalid password", "error"); return; }

        const statusL = String(userData.status || '').toLowerCase();
        if (['banned', 'suspended', 'blocked'].includes(statusL)) { showToast("Account suspended", "error"); return; }

        if (isLegacyPassword(userData.password)) {
            try { await update(ref(db, `users/${matchedUid}`), { password: await hashPassword(p) }); }
            catch(e) { console.warn('[Login] legacy pw upgrade skipped:', e.message); }
        }

        const token = generateSession();
        try { await update(ref(db, `users/${matchedUid}`), { sessionToken: token }); }
        catch(e) {
            console.error('[Login] session write failed:', e);
            showToast("Permission denied — check Firebase rules (users write).", "error");
            return;
        }
        localStorage.setItem('mickey_uid', matchedUid); localStorage.setItem('mickey_token', token);
        await fetchUserData(matchedUid);

        const action = pendingAction; const pendingPay = apGetPending();
        closeAuthModal(); showToast("Logged in!");

        if (document.getElementById('buy-modal').classList.contains('active')) goToModalStep(2);
        else if (action === 'cart_checkout') setTimeout(() => openCart(), 300);

        if (pendingPay && pendingPay.uid === matchedUid) {
            setTimeout(() => {
                document.getElementById('payment-waiting-overlay').classList.add('active');
                if (!pollInterval) checkPaymentStatus(pendingPay);
            }, 800);
        }
        setTimeout(recoverPendingPayments, 2500);
    } catch (e) {
        console.error('[Login] Error:', e.message || e);
        showToast("Login failed: " + (e.message || 'unknown'), "error");
    } finally {
        if (btn) { btn.innerHTML = btnOriginal; btn.disabled = false; }
    }
};

window.handleRegister = async () => {
    const btn = document.querySelector('#register-form .btn-action');
    if (btn && btn.disabled) return;
    const btnOriginal = btn ? btn.innerHTML : '';
    if (btn) { btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating...'; btn.disabled = true; }

    try {
        const n = document.getElementById('reg-name').value.trim();
        const e = document.getElementById('reg-email').value.trim().toLowerCase();
        const u = document.getElementById('reg-username').value.trim().toLowerCase();
        const p = document.getElementById('reg-password').value;
        
        if (!n || !e || !u || !p) { showToast("Fill all fields", "error"); return; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) { showToast("Invalid email", "error"); return; }
        if (p.length < 6) { showToast("Password min 6 chars", "error"); return; }
        if (!/^[a-z0-9_]{3,24}$/.test(u)) { showToast("Username: 3–24 letters/digits/underscore", "error"); return; }

        const safeEmailKey = sanitizeEmailKey(e);
        
        const uIdx = await get(ref(db, `username_index/${u}`));
        if (uIdx.exists()) { showToast("Username taken", "error"); return; }
        
        const eIdx = await get(ref(db, `email_index/${safeEmailKey}`));
        if (eIdx.exists()) { showToast("Email registered", "error"); return; }

        const uid = "UID-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7);
        const token = generateSession();
        const hashed = await hashPassword(p);

        await set(ref(db, `users/${uid}`), { name: n, email: e, username: u, password: hashed, balance: 0, role: "User", status: "Active", sessionToken: token });

        try {
            await set(ref(db, `username_index/${u}`), uid);
            await set(ref(db, `email_index/${safeEmailKey}`), uid);
        } catch (idxErr) {
            console.error('[Register] index write failed:', idxErr.message || idxErr);
            try { await remove(ref(db, `users/${uid}`)); } catch(_) {}
            showToast("Registration failed: index permission denied (Firebase rules).", "error");
            return;
        }

        localStorage.setItem('mickey_uid', uid); localStorage.setItem('mickey_token', token);
        await fetchUserData(uid);
        const action = pendingAction; closeAuthModal(); showToast("Account created!");
        if (document.getElementById('buy-modal').classList.contains('active')) goToModalStep(2);
        else if (action === 'cart_checkout') setTimeout(() => openCart(), 300);
    } catch (e) {
        console.error('[Register] Error:', e.message || e);
        showToast("Registration failed: " + (e.message || 'unknown'), "error");
    } finally {
        if (btn) { btn.innerHTML = btnOriginal; btn.disabled = false; }
    }
};

window.logoutUser = async () => {
    if (currentUser && currentUser.uid) {
        try { await update(ref(db, `users/${currentUser.uid}`), { sessionToken: null }); } catch(e){}
    }
    if (userListener) { userListener(); userListener = null; }
    if (pollInterval) { clearInterval(pollInterval); pollInterval = null; }
    if (paymentsListener) { paymentsListener(); paymentsListener = null; }
    currentUser = null; pendingAvatarBase64 = null; pendingAction = null; cart = [];
    localStorage.removeItem('mickey_uid'); localStorage.removeItem('mickey_token'); localStorage.removeItem('mickey_cart');
    updateCartBadge(); updateUIForUser(); refilterNotifications(); switchTab('home'); showToast("Logged out securely");
};

function fetchUserData(uid) {
    return new Promise((resolve) => {
        if (userListener) { userListener(); userListener = null; }
        let done = false;
        const timer = setTimeout(() => {
            if (!done) { done = true; console.warn('[fetchUserData] timeout'); resolve(null); }
        }, 8000);
        userListener = onValue(ref(db, `users/${uid}`), (snap) => {
            if (done) return;
            currentUser = snap.exists() ? { uid, ...snap.val() } : null;
            updateUIForUser(); refilterNotifications();
            if (currentUser) setupPaymentsListener();
            done = true; clearTimeout(timer);
            resolve(currentUser);
        }, (err) => {
            if (done) return;
            console.error('[fetchUserData] error:', err);
            done = true; clearTimeout(timer);
            resolve(null);
        });
    });
}

function updateUIForUser() {
    try {
        const guestEls = ['profile-guest', 'orders-guest'], userEls = ['profile-user', 'orders-user'];
        if (currentUser) {
            guestEls.forEach(id => document.getElementById(id)?.classList.add('hidden'));
            userEls.forEach(id => document.getElementById(id)?.classList.remove('hidden'));
            document.getElementById('prof-username').innerText = currentUser.username || "User";
            document.getElementById('prof-email').innerText = currentUser.email || "No email";
            if (!pendingAvatarBase64) document.getElementById('prof-avatar-img').src = currentUser.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.username || 'U')}&background=10b981&color=fff&size=200`;
            const bal = parseFloat(currentUser.balance || 0).toFixed(2);
            document.getElementById('prof-balance').innerText = bal; document.getElementById('wallet-balance').innerText = bal;
            const orderCount = currentUser.generatedKeys ? Object.keys(currentUser.generatedKeys).length : 0;
            document.getElementById('prof-orders-count').innerText = orderCount; document.getElementById('prof-status').innerText = currentUser.status || 'Active';
            const nameInput = document.getElementById('edit-name');
            if (nameInput && document.activeElement !== nameInput) nameInput.value = currentUser.username || "";
            document.getElementById('ord-avatar').innerText = (currentUser.username || "S").charAt(0).toUpperCase();
            document.getElementById('ord-email').innerText = currentUser.email || "No email";
            if (document.getElementById('bm-user-name')) document.getElementById('bm-user-name').innerText = currentUser.username || "User";
            if (document.getElementById('bm-user-email')) document.getElementById('bm-user-email').innerText = currentUser.email || "No email";
            if (document.getElementById('bm-user-balance')) document.getElementById('bm-user-balance').innerHTML = '<i class="fas fa-wallet"></i> Wallet: ₹' + bal;
            const badge = document.getElementById('orders-badge');
            if (badge) { if (orderCount > 0) { badge.innerText = orderCount > 9 ? '9+' : orderCount; badge.classList.remove('hidden'); } else badge.classList.add('hidden'); }
            if (document.getElementById('view-orders').classList.contains('active')) renderOrders();
        } else {
            guestEls.forEach(id => document.getElementById(id)?.classList.remove('hidden'));
            userEls.forEach(id => document.getElementById(id)?.classList.add('hidden'));
            document.getElementById('orders-badge')?.classList.add('hidden');
        }
    } catch(e) {}
}

window.copyUid = () => { if (currentUser) safeCopy(currentUser.uid, 'User ID copied!'); };

window.saveProfile = async () => {
    if (!currentUser) return;
    try {
        const newName = document.getElementById('edit-name').value.trim();
        const oldPass = document.getElementById('old-password').value, newPass = document.getElementById('new-password').value, confPass = document.getElementById('confirm-password').value;
        if (!newName) return showToast("Name cannot be empty", "error");
        const updates = {};
        if (pendingAvatarBase64) updates.avatarUrl = pendingAvatarBase64;

        const oldName = (currentUser.username || '').toLowerCase(), newNameL = newName.toLowerCase();
        if (newNameL !== oldName) {
            const conflict = await get(ref(db, `username_index/${newNameL}`));
            if (conflict.exists() && conflict.val() !== currentUser.uid) return showToast("Username taken", "error");
            updates.username = newName;
            try {
                if (currentUser.username) await remove(ref(db, `username_index/${currentUser.username.toLowerCase()}`));
                await set(ref(db, `username_index/${newNameL}`), currentUser.uid);
            } catch(e){}
        }

        if (oldPass || newPass || confPass) {
            if (!oldPass) return showToast("Enter old password", "error");
            if (!(await verifyPassword(currentUser.password, oldPass))) return showToast("Old password incorrect", "error");
            if (newPass.length < 6) return showToast("New password needs 6+ chars", "error");
            if (newPass !== confPass) return showToast("Passwords don't match", "error");
            updates.password = await hashPassword(newPass);
        }
        if (Object.keys(updates).length === 0) return showToast("Nothing to save", "error");
        await update(ref(db, `users/${currentUser.uid}`), updates);
        showToast("Profile updated!"); document.getElementById('old-password').value = ''; document.getElementById('new-password').value = ''; document.getElementById('confirm-password').value = ''; pendingAvatarBase64 = null;
    } catch(e) { showToast("Update failed", "error"); }
};

let currentPayments = [];
function setupPaymentsListener() {
    if (!currentUser) return;
    if (paymentsListener) { paymentsListener(); paymentsListener = null; }
    paymentsListener = onValue(ref(db, `users/${currentUser.uid}/paymentHistory`), (snap) => {
        const raw = snap.exists() ? snap.val() : {};
        currentPayments = Object.keys(raw).map(id => ({ id, ...raw[id] }));
        renderOrders();
    });
}

function renderOrders() {
    try { if (!currentUser) return; renderPurchases(); renderPaymentHistory(); } catch(e) {}
}

function renderPurchases() {
    const list = document.getElementById('orders-list-container'); if (!list) return;
    const copyAllBtn = document.getElementById('copy-all-keys-btn');
    const countBadge = document.getElementById('purchases-count');
    const keys = currentUser.generatedKeys ? Object.values(currentUser.generatedKeys).reverse() : [];
    if (countBadge) countBadge.innerText = keys.length;

    if (keys.length === 0) {
        list.innerHTML = `<div class="empty-state" style="padding:30px 20px;"><i class="fas fa-box-open"></i>No purchases yet.</div>`;
        copyAllBtn?.classList.add('hidden'); return;
    }
    if (copyAllBtn) { if (keys.length > 1) copyAllBtn.classList.remove('hidden'); else copyAllBtn.classList.add('hidden'); }

    list.innerHTML = keys.map(k => {
        const ts = k.timestamp ? new Date(k.timestamp) : new Date();
        const dateStr = !isNaN(ts.getTime()) ? ts.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'N/A';
        return `<div class="order-card">
            <div class="order-top"><div class="order-name">${escapeHTML(k.product)}</div><div class="order-status">Active</div></div>
            <div class="order-meta"><span><i class="far fa-clock"></i> ${dateStr}</span><span><i class="fas fa-tag"></i> ${escapeHTML(k.duration)}</span><span><i class="fas fa-cubes"></i> Qty: ${k.qty}</span>${k.couponCode ? `<span style="color:var(--primary);"><i class="fas fa-gift"></i> ${escapeHTML(k.couponCode)}</span>` : ''}</div>
            <div class="order-key-box" onclick="copyOrderKey(this)"><span class="order-key-text">${escapeHTML(k.keyCode)}</span><i class="far fa-copy"></i></div>
        </div>`;
    }).join('');
}
window.copyOrderKey = (el) => { const keyEl = el.querySelector('.order-key-text'); if (keyEl) safeCopy(keyEl.textContent, 'Copied!'); };
window.copyAllKeys = () => { if (!currentUser || !currentUser.generatedKeys) return; safeCopy(Object.values(currentUser.generatedKeys).map(k => `${k.product} (${k.duration}): ${k.keyCode}`).join('\n'), 'All keys copied!'); };

function renderPaymentHistory() {
    const list = document.getElementById('payments-list-container'); if (!list) return;
    const countBadge = document.getElementById('payments-count');
    const payments = [...currentPayments].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    if (countBadge) countBadge.innerText = payments.length;

    if (payments.length === 0) {
        list.innerHTML = `<div class="empty-state" style="padding:30px 20px;"><i class="fas fa-receipt"></i>No payments yet.</div>`;
        return;
    }
    const statusInfo = { pending:{label:'Pending',icon:'fa-clock'}, paid:{label:'Paid',icon:'fa-check-circle'}, cancelled:{label:'Cancelled',icon:'fa-ban'}, expired:{label:'Expired',icon:'fa-hourglass-end'}, failed:{label:'Failed',icon:'fa-times-circle'} };
    list.innerHTML = payments.map(p => {
        const st = (p.status || 'pending').toLowerCase();
        const info = statusInfo[st] || statusInfo.pending;
        const date = p.createdAt ? new Date(p.createdAt) : new Date();
        const dateStr = !isNaN(date.getTime()) ? date.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'N/A';
        return `<div class="payment-card ${st}">
            <div class="payment-top">
                <div class="payment-amount">₹${parseFloat(p.amount || 0).toFixed(2)}<small>${st === 'paid' ? 'Credited' : st === 'pending' ? 'Awaiting' : info.label}</small></div>
                <div class="payment-status-badge ${st}"><i class="fas ${info.icon}" style="margin-right:4px;"></i>${info.label}</div>
            </div>
            <div class="payment-meta"><span><i class="far fa-clock"></i> ${dateStr}</span><span><i class="fas fa-hashtag"></i> ${escapeHTML(String(p.id || p.gwId || '').slice(-8))}</span></div>
        </div>`;
    }).join('');
}

const AP_LS = 'ap_pending_order';
let apCfg = { enabled:false, apiUrl:'', apiKey:'', min:1, max:50000 };
const apGetPending = () => { try { return JSON.parse(localStorage.getItem(AP_LS) || 'null'); } catch(e) { return null; } };
const apSavePending = (p) => localStorage.setItem(AP_LS, JSON.stringify(p));
const apClearPending = () => localStorage.removeItem(AP_LS);

window.openDepositModal = () => {
    if (!currentUser) return openAuthModal();
    if (siteMaintenance) return showToast("Site is under maintenance", "error");
    document.getElementById('wallet-balance').innerText = parseFloat(currentUser.balance || 0).toFixed(2);
    document.getElementById('ap-amount').value = ''; document.getElementById('deposit-modal').classList.add('active');
};
window.closeDepositModal = () => document.getElementById('deposit-modal').classList.remove('active');
window.apSetAmount = (v) => document.getElementById('ap-amount').value = v;

function syncAutoPaymentSettings() {
    onValue(ref(db, 'auto_payment_settings'), (snap) => {
        const d = snap.exists() ? snap.val() : {};
        apCfg = { enabled: !!d.enabled && !!d.apiKey && !!d.apiUrl, apiUrl: d.apiUrl || '', apiKey: d.apiKey || '', min: Math.max(0.01, Number(d.minAmount) || 1), max: Number(d.maxAmount) || 50000 };
    });
}

window.apStartPayment = async () => {
    if (!currentUser) return;
    if (siteMaintenance) return showToast("Site is under maintenance", "error");
    if (pollInterval) return;
    try {
        if (!apCfg || !apCfg.apiUrl) return showToast("Gateway loading... retry in 2s", "error");
        const amt = parseFloat(document.getElementById('ap-amount').value);
        if (!amt || amt < apCfg.min) return showToast(`Minimum ₹${apCfg.min}`, "error");
        if (amt > apCfg.max) return showToast(`Maximum ₹${apCfg.max}`, "error");
        if (!apCfg.enabled) return showToast("Payment gateway disabled", "error");

        const btn = document.querySelector('#deposit-modal .btn-action');
        const originalText = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Connecting...';
        btn.disabled = true;

        let back = 'https://mickeyclient-5d783.firebaseapp.com';
        if (location.protocol === 'http:' || location.protocol === 'https:') back = location.origin + location.pathname + '?ap=return';
        let endpoint = apCfg.apiUrl.trim();
        if (!endpoint.endsWith('create-link.php')) endpoint = endpoint.replace(/\/$/, '') + '/create-link.php';

        const body = new URLSearchParams({ api_key: apCfg.apiKey, amount: amt.toFixed(2), minutes: "5", redirect_url: back, note: 'Wallet Deposit' });

        let res;
        try { res = await fetch(endpoint, { method: 'POST', body }); } catch (netErr) {
            showToast("Network/CORS Error. Check Proxy.", "error");
            btn.innerHTML = originalText; btn.disabled = false; return;
        }
        const text = await res.text();
        let data;
        try { data = JSON.parse(text); } catch (e) {
            showToast("Invalid JSON from Gateway.", "error");
            btn.innerHTML = originalText; btn.disabled = false; return;
        }
        if (!data.ok) { showToast(data.error || "Gateway error", "error"); btn.innerHTML = originalText; btn.disabled = false; return; }
        const gwOrderId = data.order_id;
        const payUrl = data.pay_url || data.qr_url;
        if (!gwOrderId || !payUrl) { showToast("Missing order_id/pay_url", "error"); btn.innerHTML = originalText; btn.disabled = false; return; }

        await set(ref(db, `auto_payments/${gwOrderId}`), { uid: currentUser.uid, amount: amt, status: 'pending', credited: false, createdAt: Date.now() });
        await set(ref(db, `users/${currentUser.uid}/paymentHistory/${gwOrderId}`), { gwId: gwOrderId, amount: amt, status: 'pending', createdAt: Date.now(), updatedAt: Date.now() });

        const pendingData = { gwId: gwOrderId, uid: currentUser.uid, amount: amt };
        apSavePending(pendingData);
        closeDepositModal();
        btn.innerHTML = originalText; btn.disabled = false;
        window.open(payUrl, '_blank');
        document.getElementById('payment-waiting-overlay').classList.add('active');
        checkPaymentStatus(pendingData);
    } catch (e) {
        showToast(`Payment failed: ${e.message}`, 'error');
        const btn = document.querySelector('#deposit-modal .btn-action');
        if(btn) { btn.innerHTML = 'Proceed to Pay'; btn.disabled = false; }
    }
};

async function markPaymentStatus(gwId, uid, status) {
    try {
        if (uid && gwId) await update(ref(db, `users/${uid}/paymentHistory/${gwId}`), { status, updatedAt: Date.now() });
        if (gwId) { try { await update(ref(db, `auto_payments/${gwId}`), { status }); } catch(e){} }
    } catch(e) {}
}

function checkPaymentStatus(pending) {
    if (pollInterval) clearInterval(pollInterval);
    let attempts = 0;
    pollInterval = setInterval(async () => {
        attempts++;
        if (attempts > 100) {
            clearInterval(pollInterval); pollInterval = null;
            document.getElementById('payment-waiting-overlay').classList.remove('active');
            await markPaymentStatus(pending.gwId, pending.uid, 'expired');
            showToast('Payment timeout.', 'error');
            apClearPending();
            return;
        }
        try {
            let baseUrl = apCfg.apiUrl.trim();
            if (baseUrl.includes('create-link.php')) baseUrl = baseUrl.split('create-link.php')[0];
            if (!baseUrl.endsWith('/')) baseUrl += '/';
            const statusUrl = `${baseUrl}order-status.php?api_key=${apCfg.apiKey}&order_id=${pending.gwId}&t=${Date.now()}`;
            const res = await fetch(statusUrl);
            const text = await res.text();
            let data;
            try { data = JSON.parse(text); } catch(e) { return; }

            const statusL = String(data.status || '').toLowerCase();
            if (data.ok && ['paid', 'success', 'completed', 'confirmed'].includes(statusL)) {
                clearInterval(pollInterval); pollInterval = null;
                document.getElementById('payment-waiting-overlay').classList.remove('active');

                const SERVER_AMOUNT = parseFloat(data.amount || 0);
                const EXPECTED = parseFloat(pending.amount || 0);
                if (SERVER_AMOUNT <= 0) { apClearPending(); return; }
                if (SERVER_AMOUNT + 0.01 < EXPECTED) {
                    console.warn('[Payment] Underpaid:', SERVER_AMOUNT, 'vs', EXPECTED);
                    showToast('Amount mismatch detected. Contact support.', 'error');
                    await markPaymentStatus(pending.gwId, pending.uid, 'failed');
                    apClearPending();
                    return;
                }

                let creditedNow = false;
                const result = await runTransaction(ref(db, `users/${pending.uid}`), (user) => {
                    if (!user) return;
                    if (!user.processedPayments) user.processedPayments = {};
                    if (user.processedPayments[pending.gwId]) return user;
                    user.balance = parseFloat(user.balance || 0) + EXPECTED;
                    user.processedPayments[pending.gwId] = true;
                    creditedNow = true;
                    return user;
                });
                if (result.committed) {
                    try { await update(ref(db, `auto_payments/${pending.gwId}`), { status: 'paid', credited: true, creditedAt: Date.now() }); } catch(e){}
                    await markPaymentStatus(pending.gwId, pending.uid, 'paid');
                    apClearPending();
                    if (creditedNow) { showToast(`₹${EXPECTED} added to wallet! 🎉`); showConfetti(); }
                }
            }
            else if (data.ok && ['expired', 'cancelled', 'canceled'].includes(statusL)) {
                clearInterval(pollInterval); pollInterval = null;
                document.getElementById('payment-waiting-overlay').classList.remove('active');
                await markPaymentStatus(pending.gwId, pending.uid, 'expired');
                showToast('Payment expired or cancelled', 'error');
                apClearPending();
            }
        } catch (e) { console.error("Status check error, retrying...", e); }
    }, 3000);
}

window.cancelPaymentWait = async () => {
    if (pollInterval) { clearInterval(pollInterval); pollInterval = null; }
    document.getElementById('payment-waiting-overlay').classList.remove('active');
    const pending = apGetPending();
    if (pending && pending.gwId && pending.uid) {
        await markPaymentStatus(pending.gwId, pending.uid, 'cancelled');
    }
    showToast("Payment check paused. If you paid, wallet will be credited automatically within 24h.", "error");
};

function maybeAutoClaimPending() {
    const pending = apGetPending();
    if (pending && currentUser && pending.uid === currentUser.uid) {
        document.getElementById('payment-waiting-overlay').classList.add('active');
        checkPaymentStatus(pending);
    }
}

async function recoverPendingPayments() {
    if (!currentUser || !apCfg.apiUrl) return;
    try {
        const snap = await get(ref(db, `users/${currentUser.uid}/paymentHistory`));
        if (!snap.exists()) return;
        const now = Date.now();
        const toCheck = Object.entries(snap.val())
            .map(([id, v]) => ({ id, gwId: v.gwId || id, ...v }))
            .filter(p => ['pending', 'cancelled', 'expired'].includes(String(p.status || '').toLowerCase()) && (now - (p.createdAt || 0)) < 7 * 24 * 60 * 60 * 1000);
        if (toCheck.length === 0) return;

        let baseUrl = apCfg.apiUrl.trim();
        if (baseUrl.includes('create-link.php')) baseUrl = baseUrl.split('create-link.php')[0];
        if (!baseUrl.endsWith('/')) baseUrl += '/';

        for (const p of toCheck) {
            try {
                const url = `${baseUrl}order-status.php?api_key=${apCfg.apiKey}&order_id=${p.gwId}&t=${Date.now()}`;
                const res = await fetch(url);
                const data = await res.json();
                const stL = String(data.status || '').toLowerCase();
                if (data.ok && ['paid', 'success', 'completed', 'confirmed'].includes(stL)) {
                    const EXPECTED = parseFloat(p.amount || 0);
                    const SERVER_AMOUNT = parseFloat(data.amount || 0);
                    if (EXPECTED <= 0 || SERVER_AMOUNT + 0.01 < EXPECTED) continue;
                    let creditedNow = false;
                    const result = await runTransaction(ref(db, `users/${currentUser.uid}`), (user) => {
                        if (!user) return;
                        if (!user.processedPayments) user.processedPayments = {};
                        if (user.processedPayments[p.gwId]) return user;
                        user.balance = parseFloat(user.balance || 0) + EXPECTED;
                        user.processedPayments[p.gwId] = true;
                        creditedNow = true;
                        return user;
                    });
                    if (result.committed) {
                        await markPaymentStatus(p.gwId, currentUser.uid, 'paid');
                        if (creditedNow) showToast(`Recovered ₹${EXPECTED} from pending payment! 🎉`);
                    }
                } else if (data.ok && ['expired', 'cancelled', 'canceled'].includes(stL)) {
                    if (String(p.status || '').toLowerCase() === 'pending') {
                        await markPaymentStatus(p.gwId, currentUser.uid, 'cancelled');
                    }
                }
            } catch(e){}
        }
    } catch(e){}
}