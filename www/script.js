// ==========================================
// 1. FIREBASE CONFIGURATION (Vanilla JS Compat Version)
// ==========================================
const firebaseConfig = {
  apiKey: "AIzaSyDLHDr2C5i2MKTDEI1eQaQ-Nzj6Aaz51NQ",
  authDomain: "diu-library-777.firebaseapp.com",
  projectId: "diu-library-777",
  storageBucket: "diu-library-777.firebasestorage.app",
  messagingSenderId: "747862078621",
  appId: "1:747862078621:web:a20e5e9622b80ef153d074"
};

// Initialize Firebase using the globally available 'firebase' variable
firebase.initializeApp(firebaseConfig);

// Create the global access points for your database and login auth
const auth = firebase.auth();
const db = firebase.firestore();


// ==========================================
// TOAST NOTIFICATION SYSTEM
// ==========================================
// ==========================================
// HTML-ESCAPING HELPER (XSS PREVENTION)
// ==========================================
// Any dynamic string that gets inserted via innerHTML must be routed through
// this first. Never interpolate raw user input, search queries, or external
// (DSpace/Firestore) data directly into an innerHTML template literal.
function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', info: 'fa-circle-info', warning: 'fa-triangle-exclamation' };
    const toast = document.createElement('div');
    toast.className = `custom-toast toast-${type}`;
    toast.innerHTML = `<i class="fa-solid ${icons[type] || icons.success}"></i><span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 350); }, 3000);
}

// ==========================================
// GLOBAL CONFIRM DIALOG (non-blocking — prevents Android WebView freeze)
// ==========================================
let _confirmCallback = null;
function showConfirm(message, onConfirm, icon = '🗑️', okLabel = 'Delete', okColor = '#ef4444') {
    const overlay = document.getElementById('customConfirmOverlay');
    const msgEl   = document.getElementById('confirmMessage');
    const iconEl  = document.getElementById('confirmIcon');
    const okBtn   = document.getElementById('confirmOkBtn');
    if (!overlay || !msgEl || !iconEl || !okBtn) { onConfirm(); return; }
    msgEl.textContent  = message;
    iconEl.textContent = icon;
    okBtn.textContent  = okLabel;
    okBtn.style.background = okColor;
    overlay.style.display  = 'flex';
    _confirmCallback = onConfirm;
}

// ==========================================
// 2. ADMIN INTERFACE & LOGIN CONTROLLER (Unified Version)
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
    // UI Elements
    const openAdminLoginBtn = document.getElementById('openAdminLoginBtn');
    const closeAdminLoginBtn = document.getElementById('closeAdminLoginBtn');
    const adminLoginOverlay = document.getElementById('adminLoginOverlay');
    const loginSubmitBtn = document.getElementById('adminLoginSubmitBtn');
    const adminDashboard = document.getElementById('adminDashboard');
    
    // Inputs & Error Message Elements
    const adminEmailInput = document.getElementById('adminEmail');
    const adminPasswordInput = document.getElementById('adminPassword');
    const adminLoginError = document.getElementById('adminLoginError');

    // --- Custom Dropdown Logic ---
    const customTrigger = document.getElementById('customSelectTrigger');
    const customOptionsList = document.getElementById('customSelectOptions');
    const customLabel = document.getElementById('customSelectLabel');
    const hiddenSearchType = document.getElementById('searchType');
    if (customTrigger && customOptionsList) {
        customTrigger.addEventListener('click', (e) => {
            e.stopPropagation();
            customOptionsList.classList.toggle('open');
            customTrigger.classList.toggle('open');
        });
        customOptionsList.querySelectorAll('.custom-option').forEach(opt => {
            opt.addEventListener('click', () => {
                customOptionsList.querySelectorAll('.custom-option').forEach(o => o.classList.remove('selected'));
                opt.classList.add('selected');
                customLabel.textContent = opt.textContent;
                if (hiddenSearchType) hiddenSearchType.value = opt.getAttribute('data-value');
                customOptionsList.classList.remove('open');
                customTrigger.classList.remove('open');
            });
        });
        document.addEventListener('click', () => {
            customOptionsList.classList.remove('open');
            customTrigger.classList.remove('open');
        });
    }

    // --- A. Open Admin Login Popup ---
    if (openAdminLoginBtn && adminLoginOverlay) {
        openAdminLoginBtn.addEventListener('click', () => {
            adminLoginOverlay.style.display = 'flex';
            if(adminLoginError) adminLoginError.style.display = 'none'; // Clear old errors
        });
    }

    // --- B. Close Admin Login Popup ---
    if (closeAdminLoginBtn && adminLoginOverlay) {
        closeAdminLoginBtn.addEventListener('click', () => {
            adminLoginOverlay.style.display = 'none';
        });
    }

    // --- C. Firebase Live Authentication ---
    if (loginSubmitBtn) {
        loginSubmitBtn.addEventListener('click', (e) => {
            e.preventDefault(); // This stops the button from refreshing the page!

            const email = adminEmailInput.value.trim();
            const password = adminPasswordInput.value;

            if (!email || !password) {
                showLoginError("Please fill in all fields.");
                return;
            }

            // Request Firebase to authenticate
            auth.signInWithEmailAndPassword(email, password)
                .then((userCredential) => {
                    adminLoginOverlay.style.display = 'none'; 
                    adminDashboard.style.display = 'flex';   
                    
                    adminEmailInput.value = "";
                    adminPasswordInput.value = "";
                })
                .catch((error) => {
                    // Log full detail for developers, but never show raw Firebase
                    // error text to the user -- codes like "user-not-found" vs
                    // "wrong-password" let an attacker enumerate admin emails.
                    console.error("Admin login failed:", error.code, error.message);
                    showLoginError("Access Denied: incorrect email or password.");
                });
        });
    }

    // Helper function to handle error animations safely
    function showLoginError(message) {
        if (adminLoginError) {
            adminLoginError.innerText = message;
            adminLoginError.style.display = 'block';
        }
    }
});

document.addEventListener('DOMContentLoaded', () => {
// ==========================================
    // 2.1 ADMIN: DYNAMIC UI MANAGER (Firebase Firestore)
    // ==========================================

    // Wire up confirm dialog buttons (DOM must be ready)
    document.getElementById('confirmCancelBtn').addEventListener('click', () => {
        document.getElementById('customConfirmOverlay').style.display = 'none';
        _confirmCallback = null;
    });
    document.getElementById('confirmOkBtn').addEventListener('click', () => {
        document.getElementById('customConfirmOverlay').style.display = 'none';
        if (_confirmCallback) { _confirmCallback(); _confirmCallback = null; }
    });

    // UI Elements for Service Manager
    const adminDashboard   = document.getElementById('adminDashboard');
    const adminLogoutBtn   = document.getElementById('adminLogoutBtn');
    const addServiceBtn    = document.getElementById('addServiceBtn');
    const serviceTitleInput = document.getElementById('serviceTitle');
    const serviceIconInput  = document.getElementById('serviceIcon');
    const serviceLinkInput  = document.getElementById('serviceLink');
    const adminServicesList = document.getElementById('adminServicesList');

    // 1. Secure Admin Logout
    if (adminLogoutBtn) {
        adminLogoutBtn.addEventListener('click', () => {
            auth.signOut().then(() => {
                if (adminDashboard) adminDashboard.style.display = 'none';
                showToast("Admin successfully logged out", "success");
            });
        });
    }

    // 2. Add New Service
    if (addServiceBtn) {
        addServiceBtn.addEventListener('click', () => {
            const title = serviceTitleInput.value.trim();
            const icon  = serviceIconInput.value.trim();
            const link  = serviceLinkInput.value.trim();
            if (!title || !icon) { showToast("Please provide a Service Name and Icon Code", "warning"); return; }
            db.collection('app_services').add({
                title, icon, link,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            }).then(() => {
                showToast(title + " added to app!", "success");
                serviceTitleInput.value = '';
                serviceIconInput.value = '';
                serviceLinkInput.value = '';
            }).catch(() => showToast("Error: Could not add service", "error"));
        });
    }

    // 2.1 Reset Quick Access to Catalog / E-Library / DSpace / Koha / Site Search
    const resetQuickAccessBtn = document.getElementById('resetQuickAccessBtn');
    if (resetQuickAccessBtn) {
        resetQuickAccessBtn.addEventListener('click', () => {
            showConfirm(
                'This removes every current Quick Access tile and replaces them with Catalog, E-Library, DSpace, Koha, Site Search, and EJMS. This cannot be undone. Continue?',
                () => {
                    resetQuickAccessBtn.disabled = true;
                    db.collection('app_services').get().then(snapshot => {
                        const batch = db.batch();
                        snapshot.forEach(doc => batch.delete(doc.ref));

                        const now = firebase.firestore.FieldValue.serverTimestamp();
                        const defaults = [
                            { title: 'Catalog',     icon: 'fa-solid fa-magnifying-glass',   link: '#catalog-search' },
                            { title: 'E-Library',   icon: 'fa-solid fa-laptop-code',         link: '#elibrary-profile' },
                            { title: 'DSpace',      icon: 'fa-solid fa-building-columns',    link: '#repository' },
                            { title: 'Koha',        icon: 'fa-solid fa-book',                link: '#koha-profile' },
                            { title: 'Site Search', icon: 'fa-solid fa-globe',               link: 'https://cse.google.com/cse?cx=d28e9bf085d814b29#gsc.tab=0' },
                            // Opens externally for now -- swap to '#ejms-native' once the native
                            // EJMS view is built from real page content.
                            { title: 'EJMS',        icon: 'fa-solid fa-newspaper',           link: 'https://ejms.daffodilvarsity.edu.bd/' },
                        ];
                        defaults.forEach(d => {
                            const ref = db.collection('app_services').doc();
                            batch.set(ref, { ...d, createdAt: now });
                        });

                        return batch.commit();
                    }).then(() => {
                        showToast('Quick Access reset — live for everyone now', 'success');
                    }).catch(() => {
                        showToast('Error resetting Quick Access — check your Firestore rules allow admin writes', 'error');
                    }).finally(() => { resetQuickAccessBtn.disabled = false; });
                },
                '🔄', 'Reset', '#b45309'
            );
        });
    }

    // 3. Real-time list with Edit + Delete buttons
    if (adminServicesList) {
        db.collection('app_services').orderBy('createdAt', 'asc').onSnapshot(snapshot => {
            adminServicesList.innerHTML = '';
            snapshot.forEach(doc => {
                const data = doc.data();
                const li = document.createElement('li');
                li.style.cssText = 'display:flex; justify-content:space-between; align-items:center; padding:10px 12px; background:#f8f9fa; margin-bottom:8px; border-radius:10px; border-left:4px solid #004d99; gap:10px; list-style:none;';
                li.innerHTML = `
                    <div style="display:flex; align-items:center; gap:12px; flex:1; min-width:0;">
                        <i class="${escapeHtml(data.icon)}" style="color:#004d99; font-size:20px; flex-shrink:0;"></i>
                        <div style="min-width:0;">
                            <strong style="display:block; color:#333; font-size:13px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(data.title)}</strong>
                            <small style="color:#777; font-size:11px;">${escapeHtml(data.link || 'No link')}</small>
                        </div>
                    </div>
                    <div style="display:flex; gap:6px; flex-shrink:0;">
                        <button class="svc-edit-btn" style="background:#e8f0fe; color:#004d99; border:none; padding:7px 10px; border-radius:7px; font-size:12px; cursor:pointer;"><i class="fa-solid fa-pen"></i></button>
                        <button class="svc-del-btn" style="background:#fff1f0; color:#ef4444; border:none; padding:7px 10px; border-radius:7px; font-size:12px; cursor:pointer;"><i class="fa-solid fa-trash-can"></i></button>
                    </div>`;
                li.querySelector('.svc-edit-btn').addEventListener('click', () => openServiceEdit(doc.id, data));
                li.querySelector('.svc-del-btn').addEventListener('click', () => {
                    showConfirm(`Delete "${data.title}" from the app?`, () => {
                        db.collection('app_services').doc(doc.id).delete()
                            .then(() => showToast(`${data.title} deleted`, 'info'))
                            .catch(() => showToast('Error deleting', 'error'));
                    });
                });
                adminServicesList.appendChild(li);
            });
        });
    }

    // 4. Service Edit Modal
    function openServiceEdit(id, data) {
        document.getElementById('editServiceId').value = id;
        document.getElementById('editServiceTitle').value = data.title || '';
        document.getElementById('editServiceIcon').value = data.icon || '';
        document.getElementById('editServiceLink').value = data.link || '';
        document.getElementById('serviceEditModal').style.display = 'flex';
    }
    const closeServiceEdit = () => document.getElementById('serviceEditModal').style.display = 'none';
    document.getElementById('closeServiceEditBtn').addEventListener('click', closeServiceEdit);
    document.getElementById('cancelServiceEditBtn').addEventListener('click', closeServiceEdit);
    document.getElementById('serviceEditModal').addEventListener('click', e => { if (e.target === document.getElementById('serviceEditModal')) closeServiceEdit(); });
    document.getElementById('saveServiceEditBtn').addEventListener('click', () => {
        const id    = document.getElementById('editServiceId').value;
        const title = document.getElementById('editServiceTitle').value.trim();
        const icon  = document.getElementById('editServiceIcon').value.trim();
        const link  = document.getElementById('editServiceLink').value.trim();
        if (!title || !icon) { showToast('Name and icon are required', 'warning'); return; }
        db.collection('app_services').doc(id).update({ title, icon, link })
            .then(() => { closeServiceEdit(); showToast(`${title} updated!`, 'success'); })
            .catch(() => showToast('Error saving changes', 'error'));
    });

});

document.addEventListener('DOMContentLoaded', () => {
    // ==========================================
    // 3. BOTTOM NAVIGATION LOGIC
    // ==========================================
    const navItems = document.querySelectorAll('.nav-item');
   const sections = {
        'home': document.getElementById('homeSection'),
        'services': document.getElementById('servicesSection'), // <-- ADD THIS LINE
        'library': document.getElementById('librarianSection'),
        'profile': document.getElementById('profileSection')
    };

    navItems.forEach(item => {
        item.addEventListener('click', function() {
            const target = this.getAttribute('data-target');
            if (target === 'search') return; 

            // Highlight the tapped icon
            navItems.forEach(i => i.classList.remove('active'));
            this.classList.add('active');

            // Hide all sections, then show the targeted one
            Object.values(sections).forEach(s => { if(s) s.style.display = 'none'; });
            if (sections[target]) {
                sections[target].style.display = 'block';
                sections[target].scrollTop = 0;
                window.scrollTo({ top: 0, behavior: 'instant' });
            }
        });
    });

    // ==========================================
    // 4. SEARCH POPUP MODAL LOGIC
    // ==========================================
    const searchNavBtn = document.querySelector('.nav-item[data-target="search"]');
    const searchOverlay = document.getElementById('searchOverlay');
    const closeSearchBtn = document.getElementById('closeSearch');
    const searchTabs = document.querySelectorAll('.search-tab');

    searchNavBtn.addEventListener('click', () => {
        searchOverlay.classList.add('show');
        navItems.forEach(i => i.classList.remove('active'));
        searchNavBtn.classList.add('active');
    });

    closeSearchBtn.addEventListener('click', () => {
        searchOverlay.classList.remove('show');
        searchNavBtn.classList.remove('active');
        // restore active to home if no section is active
        const activeSection = Object.entries(sections).find(([k,v]) => v && v.style.display !== 'none');
        if (activeSection) {
            const activeNav = document.querySelector(`.nav-item[data-target="${activeSection[0]}"]`);
            if (activeNav) activeNav.classList.add('active');
        }
    });

    searchOverlay.addEventListener('click', (e) => {
        if(e.target === searchOverlay) {
            searchOverlay.classList.remove('show');
            searchNavBtn.classList.remove('active');
        }
    });

    searchTabs.forEach(tab => {
        tab.addEventListener('click', function() {
            searchTabs.forEach(t => t.classList.remove('active'));
            this.classList.add('active');

            const type = this.getAttribute('data-type');
            const bookExtras    = document.getElementById('bookSearchExtras');
            const repoPanel     = document.getElementById('repoSearchPanel');
            const searchTypeWrap= document.getElementById('customSearchTypeWrapper');
            const recentChips   = document.getElementById('recentSearchChips');
            const searchInputEl = document.getElementById('searchInput');

            if (type === 'repository') {
                if (bookExtras)    bookExtras.style.display    = 'none';
                if (searchTypeWrap)searchTypeWrap.style.display = 'none';
                if (recentChips)   recentChips.style.display   = 'none';
                if (repoPanel)     repoPanel.style.display      = 'block';
                if (searchInputEl) searchInputEl.placeholder   = 'Search theses, journals, articles…';
            } else {
                if (bookExtras)    bookExtras.style.display    = 'block';
                if (searchTypeWrap)searchTypeWrap.style.display = 'block';
                if (repoPanel)     repoPanel.style.display      = 'none';
                if (searchInputEl) searchInputEl.placeholder   = 'Search Library Books';
            }
        });
    });

    // ── Inline scope chip selection ──
    const inlineScopeChips = document.querySelectorAll('.inline-scope-chip');
    inlineScopeChips.forEach(chip => {
        chip.addEventListener('click', () => {
            inlineScopeChips.forEach(c => {
                c.classList.remove('active');
                c.style.background  = 'white';
                c.style.color       = '#475569';
                c.style.borderColor = '#e2e8f0';
            });
            chip.classList.add('active');
            chip.style.background  = '#001a3e';
            chip.style.color       = 'white';
            chip.style.borderColor = '#001a3e';
        });
    });

    // ==========================================
    // 5. STABLE LIVE SEARCH (Optimized Request Limits)
    // ==========================================
    const executeSearchBtn = document.getElementById('executeSearch');
    const clearSearchInput = document.getElementById('clearSearchInput');

    if (searchInput && clearSearchInput) {
        // Show/hide X button as the user types
        searchInput.addEventListener('input', () => {
            if (searchInput.value.trim().length > 0) {
                clearSearchInput.style.display = 'block';
            } else {
                clearSearchInput.style.display = 'none';
            }
        });

        // Clear content instantly on tap
        clearSearchInput.addEventListener('click', () => {
            searchInput.value = '';
            clearSearchInput.style.display = 'none';
            searchInput.focus(); // Keep keyboard open
            
            // If you have a render function to reset the visual list, call it here
            // Example: renderResources(''); 
        });
    }
    const searchResultsOverlay = document.getElementById('searchResultsOverlay');
    const closeSearchResultsBtn = document.getElementById('closeSearchResultsBtn');

    // 1. Close Modal Event
    if (closeSearchResultsBtn && searchResultsOverlay) {
        closeSearchResultsBtn.addEventListener('click', () => {
            searchResultsOverlay.style.display = 'none';
        });
    }

    // 2. Listen for "Enter" key on the keyboard
    if (searchInput) {
        searchInput.addEventListener('keydown', (event) => {
            if (event.key === 'Enter') {
                event.preventDefault();
                searchInput.blur(); 
                if (executeSearchBtn) executeSearchBtn.click();
            }
        });
    }

    // 3. Main Search Execution
    if (executeSearchBtn) {
        executeSearchBtn.addEventListener('click', async () => {
            const inputVal = searchInput ? searchInput.value.trim() : '';

            // ── Repository tab: run DSpace inline search ──
            const activeTab = document.querySelector('.search-tab.active');
            if (activeTab && activeTab.dataset.type === 'repository') {
                if (!inputVal) { showToast('Enter a keyword to search the repository', 'warning'); return; }
                const scope = document.querySelector('.inline-scope-chip.active')?.dataset.scope ?? '';
                runInlineRepoSearch(inputVal, scope);
                return;
            }

            // ── Books tab: existing search logic ──
            const typeVal = document.getElementById('searchType') ? document.getElementById('searchType').value : 'kw';
            const resultsContainer = document.getElementById('popupSearchResultsBox');

            if (!inputVal) {
                showToast("Please enter a book title or keyword first", "warning");
                return;
            }

            if (!resultsContainer) return;

            // Open the overlay modal immediately
            if (searchResultsOverlay) {
                searchResultsOverlay.style.display = 'flex';
            }

            // Show clean loading screen
            resultsContainer.innerHTML = `
                <div class="search-loading">
                    <i class="fa-solid fa-circle-notch fa-spin"></i>
                    <p>Searching DIU Library...</p>
                    <small>Querying Koha OPAC · please wait</small>
                </div>`;

            const indexMap = {
                'title': 'ti',
                'author': 'au',
                'subject': 'su',
                'isbn': 'nb',
                'call_number': 'callnum'
            };
            
            const kohaIndex = indexMap[typeVal] || 'kw';
            
            // REDUCED TO count=50: This stops the DIU server from crashing/timing out
            const targetUrl = `https://opac.daffodilvarsity.edu.bd/cgi-bin/koha/opac-search.pl?idx=${kohaIndex}&q=${encodeURIComponent(inputVal)}&count=50&format=rss2`;
            
            const proxyServers = [
                `https://api.allorigins.win/raw?url=`,
                `https://api.codetabs.com/v1/proxy?quest=`,
                `https://corsproxy.io/?url=`
            ];

            let xmlText = null;
            let lastError = "";

            for (let proxy of proxyServers) {
                try {
                    const response = await fetch(proxy + encodeURIComponent(targetUrl));
                    if (!response.ok) throw new Error(`HTTP ${response.status}`);
                    
                    const text = await response.text();
                    
                    // If proxy returns an HTML error instead of raw RSS XML data
                    if (text.includes("<html") && !text.includes("<rss")) {
                        throw new Error("Proxy returned invalid data layout.");
                    }
                    
                    xmlText = text; 
                    break; 
                } catch (error) {
                    console.warn(`Proxy failover notice:`, error);
                    lastError = error.message;
                }
            }

            if (!xmlText) {
                resultsContainer.innerHTML = `
                    <div style="text-align:center; padding-top:50px;">
                        <i class="fa-solid fa-triangle-exclamation" style="font-size:50px; color:#f57c00; margin-bottom:15px;"></i>
                        <p style="color:#333; font-weight:bold; font-size:16px;">Connection Timeout</p>
                        <p style="color:#777; font-size:13px; padding: 0 20px;">The library server is responding too slowly right now.</p>
                        <p style="color:#ff3b30; font-size:11px; margin-top:15px; font-family: monospace;">Detail: ${lastError || "Failed to fetch"}</p>
                    </div>`;
                return;
            }

            try {
                const parser = new DOMParser();
                const xmlDoc = parser.parseFromString(xmlText, "text/xml");
                const books = xmlDoc.querySelectorAll("item");

                if (books.length === 0) {
                    resultsContainer.innerHTML = `
                        <div style="text-align:center; padding-top:50px;">
                            <i class="fa-solid fa-book-circle-xmark" style="font-size:50px; color:#c62828; margin-bottom:15px;"></i>
                            <p style="color:#333; font-weight:bold; font-size:16px;">No books found!</p>
                            <p style="color:#777; font-size:14px;">No match found for your search type selection.</p>
                        </div>`;
                    return;
                }

                const countLabel = document.getElementById('resultsCountLabel');
                if (countLabel) countLabel.textContent = `${books.length} result${books.length !== 1 ? 's' : ''} found`;

                resultsContainer.innerHTML = '';

                // ── Parse description fields ──
                function parseBookFields(rawDesc) {
                    const tmp = document.createElement('div');
                    tmp.innerHTML = rawDesc;
                    tmp.querySelectorAll('a').forEach(l => l.remove());
                    const text = tmp.textContent.trim();
                    const f = {};
                    const byMatch = text.match(/^By\s+([^;\/\n]{3,60})/);
                    if (byMatch) f.author = byMatch[1].replace(/\s+/g,' ').trim();
                    const pubMatch = text.match(/(?:^|;)\s*([A-Z][^:]{0,30}?)\s*:\s*([^,;]{3,40}),\s*(\d{4})/);
                    if (pubMatch) { f.place = pubMatch[1].trim(); f.publisher = pubMatch[2].trim(); f.year = pubMatch[3]; }
                    const isbnMatch = text.match(/\b(97[89]\d{10}|\d{9}[\dX])\b/);
                    if (isbnMatch) f.isbn = isbnMatch[1];
                    const callMatch = text.match(/(?:Call(?:\s+No\.?|\s+Number|\s+#)|CN)\s*[:.]\s*([\w.\/ -]+?)(?:\s*;|\s*\n|$)/i);
                    if (callMatch) f.callNo = callMatch[1].trim();
                    const ppMatch = text.match(/(\d+)\s*p\b/i);
                    if (ppMatch) f.pages = ppMatch[1] + ' pages';
                    return f;
                }

                // ── Cover image: OpenLibrary by ISBN (plain <img>, no fetch/CORS needed) ──
                function coverImgHtml(isbn) {
                    if (!isbn) return '';
                    return `<img src="https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg?default=false"
                                  class="rbc-cover-img" loading="lazy">`;
                }

                // ── Live Holdings (Availability / Call No / Barcode) from Koha opac-detail.pl ──
                function extractBiblio(link) {
                    const m = (link || '').match(/biblionumber=(\d+)/);
                    return m ? m[1] : null;
                }

                async function fetchHoldingsHtml(biblio) {
                    const target = `https://opac.daffodilvarsity.edu.bd/cgi-bin/koha/opac-detail.pl?biblionumber=${biblio}`;
                    for (let proxy of proxyServers) {
                        try {
                            const res = await fetch(proxy + encodeURIComponent(target));
                            if (!res.ok) continue;
                            const text = await res.text();
                            if (text && text.length > 500) return text;
                        } catch (e) { /* try next proxy */ }
                    }
                    return null;
                }

                function parseHoldings(html) {
                    const doc = new DOMParser().parseFromString(html, 'text/html');
                    const table = doc.querySelector('#holdingst');
                    if (!table) return [];
                    const headers = Array.from(table.querySelectorAll('thead th')).map(th => th.textContent.trim().toLowerCase());
                    const rows = Array.from(table.querySelectorAll('tbody tr'));
                    const getCell = (cells, ...names) => {
                        for (const n of names) {
                            const i = headers.findIndex(h => h.includes(n));
                            if (i > -1 && cells[i]) return cells[i].textContent.replace(/\s+/g, ' ').trim();
                        }
                        return '';
                    };
                    return rows.map(tr => {
                        const cells = Array.from(tr.querySelectorAll('td'));
                        return {
                            callNumber: getCell(cells, 'call number', 'call no'),
                            barcode:    getCell(cells, 'barcode'),
                            status:     getCell(cells, 'status') || getCell(cells, 'availability'),
                            location:   getCell(cells, 'home library', 'current location', 'library', 'location'),
                            dueDate:    getCell(cells, 'date due', 'due date'),
                            itemType:   getCell(cells, 'item type', 'type'),
                        };
                    }).filter(it => it.callNumber || it.barcode || it.status);
                }

                function statusBadge(statusText) {
                    const t = (statusText || '').toLowerCase();
                    if (t.includes('checked out') || t.includes('due'))      return { cls:'avail-out',  icon:'fa-clock',         label: statusText || 'Checked out' };
                    if (t.includes('hold') || t.includes('transit'))         return { cls:'avail-hold', icon:'fa-bookmark',      label: statusText || 'On hold' };
                    if (t.includes('lost') || t.includes('damaged') || t.includes('withdrawn') || t.includes('not for loan'))
                                                                              return { cls:'avail-na',   icon:'fa-ban',           label: statusText };
                    if (!t || t.includes('available'))                       return { cls:'avail-ok',   icon:'fa-circle-check',  label: statusText || 'Available' };
                    return { cls:'avail-out', icon:'fa-circle-info', label: statusText };
                }

                function renderHoldingsPanel(items) {
                    if (!items.length) {
                        return `<div class="rbc-avail-empty"><i class="fa-solid fa-circle-info"></i> No physical copy / holdings information found for this title.</div>`;
                    }
                    return items.map(it => {
                        const b = statusBadge(it.status);
                        return `<div class="rbc-avail-row">
                            <div class="rbc-avail-main">
                                <span class="rbc-avail-badge ${b.cls}"><i class="fa-solid ${b.icon}"></i> ${escapeHtml(b.label)}</span>
                                ${it.dueDate ? `<span class="rbc-avail-due">Due ${escapeHtml(it.dueDate)}</span>` : ''}
                            </div>
                            <div class="rbc-avail-sub">
                                ${it.callNumber ? `<span><i class="fa-solid fa-bookmark"></i> ${escapeHtml(it.callNumber)}</span>` : ''}
                                ${it.barcode    ? `<span><i class="fa-solid fa-barcode"></i> ${escapeHtml(it.barcode)}</span>` : ''}
                                ${it.location   ? `<span><i class="fa-solid fa-location-dot"></i> ${escapeHtml(it.location)}</span>` : ''}
                            </div>
                        </div>`;
                    }).join('');
                }

                books.forEach((book, idx) => {
                    const title   = book.querySelector('title')?.textContent?.trim() || 'Unknown Title';
                    const bookLink= book.querySelector('link')?.textContent?.trim()  || '#';
                    const rawDesc = book.querySelector('description')?.textContent   || '';
                    const f = parseBookFields(rawDesc);
                    const biblio  = extractBiblio(bookLink);

                    const card = document.createElement('div');
                    card.className = 'rbc-card';
                    card.innerHTML = `
                        <div class="rbc-cover-wrap">
                            ${coverImgHtml(f.isbn)}
                            <div class="rbc-cover-ph"><i class="fa-solid fa-book"></i></div>
                        </div>
                        <div class="rbc-body">
                            <div class="rbc-title">${escapeHtml(title)}</div>
                            ${f.author    ? `<div class="rbc-meta"><i class="fa-solid fa-user-pen"></i><span>${escapeHtml(f.author)}</span></div>` : ''}
                            ${f.publisher ? `<div class="rbc-meta"><i class="fa-solid fa-building"></i><span>${escapeHtml(f.publisher)}${f.year?', '+escapeHtml(f.year):''}</span></div>` : ''}
                            ${f.isbn      ? `<div class="rbc-meta"><i class="fa-solid fa-barcode"></i><span>ISBN: ${escapeHtml(f.isbn)}</span></div>` : ''}
                            ${f.callNo    ? `<div class="rbc-meta"><i class="fa-solid fa-bookmark"></i><span>${escapeHtml(f.callNo)}</span></div>` : ''}
                            ${f.pages     ? `<div class="rbc-meta"><i class="fa-solid fa-file-lines"></i><span>${escapeHtml(f.pages)}</span></div>` : ''}
                            <div class="rbc-actions">
                                <button class="rbc-btn-d"><i class="fa-solid fa-circle-info"></i> Details</button>
                                <button class="rbc-btn-c"><i class="fa-solid fa-cart-plus"></i> Add to Cart</button>
                            </div>
                            ${biblio ? `
                            <div class="rbc-avail-toggle">
                                <i class="fa-solid fa-tower-broadcast"></i>
                                <span>Check Live Availability</span>
                                <i class="fa-solid fa-chevron-down rbc-avail-chev"></i>
                            </div>
                            <div class="rbc-avail-panel" id="avail_${idx}" style="display:none;"></div>` : ''}
                        </div>`;

                    card.querySelector('.rbc-btn-d').addEventListener('click', () => openExternalUrl(bookLink));
                    card.querySelector('.rbc-btn-c').addEventListener('click', () => window.addToCart(title, bookLink));
                    const coverImg = card.querySelector('.rbc-cover-img');
                    if (coverImg) {
                        coverImg.onload = function() { this.classList.add('loaded'); };
                        coverImg.onerror = function() { this.remove(); };
                    }

                    const availToggle = card.querySelector('.rbc-avail-toggle');
                    if (availToggle) {
                        availToggle.addEventListener('click', async () => {
                            const panel = document.getElementById(`avail_${idx}`);
                            const chev  = availToggle.querySelector('.rbc-avail-chev');
                            const isOpen = panel.style.display !== 'none';

                            if (isOpen) {
                                panel.style.display = 'none';
                                chev.classList.remove('rbc-chev-up');
                                return;
                            }
                            panel.style.display = 'block';
                            chev.classList.add('rbc-chev-up');

                            if (panel.dataset.loaded === '1') return;
                            panel.innerHTML = `<div class="rbc-avail-loading"><i class="fa-solid fa-spinner fa-spin"></i> Checking live status...</div>`;

                            const html = await fetchHoldingsHtml(biblio);
                            if (!html) {
                                panel.innerHTML = `<div class="rbc-avail-empty"><i class="fa-solid fa-triangle-exclamation"></i> Couldn't reach the library server. Tap to retry.</div>`;
                                return;
                            }
                            const items = parseHoldings(html);
                            panel.innerHTML = renderHoldingsPanel(items);
                            panel.dataset.loaded = '1';
                        });
                    }

                    resultsContainer.appendChild(card);
                });

            } catch (error) {
                console.error("Data Parsing Error:", error);
                resultsContainer.innerHTML = `<div style="text-align:center; padding-top:50px;"><p style="color:#ff3b30;">Data layout could not be processed natively.</p></div>`;
            }
        });
    }
// ==========================================
    // 6. BRANDING & PROMOTION VIDEOS
    // ==========================================
    const DEFAULT_BRANDING_VIDEOS = [
        { id: 'v1', title: 'লাইব্রেরি বিষয়ক অনুষ্ঠান (বাংলাদেশ টেলিভিশন)', source: 'DIU Library at BTV', url: 'https://www.youtube.com/watch?v=ybEpIjY7qto', platform: 'youtube' },
        { id: 'v2', title: 'Bridging Excellence: NSU Library Delegation Explores Innovation at DIU Central Library', source: 'Token of Moments', url: 'https://www.facebook.com/story.php?story_fbid=122113396065249648&id=61587489459434&rdid=P7gZjMsciD9j0uPR', platform: 'facebook' },
        { id: 'v3', title: 'Knowledge, Innovation & Collaboration: DUET Library Team at DIU Library', source: 'Token of Moments', url: 'https://www.facebook.com/permalink.php?story_fbid=pfbid02x88CrYrA8jMzKiqfME2bU1YC5wbRfAKYKpwBvfudtqNBTPJtX6q2YGoHno9wZb4ql&id=61587489459434', platform: 'facebook' },
        { id: 'v4', title: 'DIU Library Introduces Dedicated Carrel Desks to Enhance Research and Focused Learning Environment', source: 'DIU Faculty & Admin Zone', url: 'https://www.facebook.com/permalink.php?story_fbid=pfbid02s9pMDbSWsbsvYkshdmwQqt4bmn6m8qnW4V4cGkmHCGtjtduWsmYCcrLcaCiVapWCl&id=61587489459434', platform: 'facebook' },
        { id: 'v5', title: 'Empowering Knowledge Seekers: DIU Library Rewards 40 Exceptional Library Users', source: 'Token of Moments', url: 'https://www.facebook.com/permalink.php?story_fbid=pfbid02EcbSTbAn24nr9mGwigzNcmEMNeV2HVQRKNXDEpAfXz9ysUYJNQcNr9tdf7bTE518l&id=61587489459434', platform: 'facebook' },
    ];

    let brandingVideos = [...DEFAULT_BRANDING_VIDEOS];

    function getYouTubeId(url) {
        const m = url.match(/[?&]v=([^&]+)/);
        return m ? m[1] : null;
    }

    // Most reliable way to open external URLs in Capacitor WebView
    function openExternalUrl(url) {
        const a = document.createElement('a');
        a.href = url;
        a.target = '_system';
        a.rel = 'noopener noreferrer';
        document.body.appendChild(a);
        a.click();
        setTimeout(() => document.body.removeChild(a), 200);
    }
    window.openExternalUrl = openExternalUrl;

    function renderBrandingVideos(videos) {
        const container = document.getElementById('brandingVideoList');
        if (!container) return;

        const sourceColors = {
            'DIU Library at BTV':     { bg: '#fff0e6', text: '#c84b00', icon: 'fa-tv' },
            'Token of Moments':       { bg: '#e8f5e9', text: '#2e7d32', icon: 'fa-video' },
            'DIU Faculty & Admin Zone':{ bg: '#e8f0fe', text: '#1a56db', icon: 'fa-user-tie' },
        };

        const numColors = ['#c84b00','#1a56db','#2e7d32','#7b3fc4','#b5860d'];

        container.innerHTML = videos.map((v, i) => {
            const c = sourceColors[v.source] || { bg: '#f1f5f9', text: '#475569', icon: 'fa-play' };
            const numColor = numColors[i % numColors.length];
            const num = String(i + 1).padStart(2, '0');
            const platformIcon = v.platform === 'youtube' ? 'fa-brands fa-youtube' : 'fa-brands fa-facebook-f';
            const platformColor = v.platform === 'youtube' ? '#ff0000' : '#1877f2';

            return `<div class="bv-row" data-idx="${i}">
                <div class="bv-num" style="background:${numColor}15; color:${numColor};">${num}</div>
                <div class="bv-body">
                    <div class="bv-title">${escapeHtml(v.title)}</div>
                    <div class="bv-footer">
                        <span class="bv-source-badge" style="background:${c.bg}; color:${c.text};">
                            <i class="fa-solid ${c.icon}"></i> ${v.source}
                        </span>
                        <span class="bv-platform" style="color:${platformColor};">
                            <i class="${platformIcon}"></i>
                        </span>
                    </div>
                </div>
                <div class="bv-arrow"><i class="fa-solid fa-play"></i></div>
            </div>`;
        }).join('');

        container.querySelectorAll('.bv-row').forEach(row => {
            row.addEventListener('click', () => {
                const idx = parseInt(row.getAttribute('data-idx'));
                if (!isNaN(idx) && videos[idx]) openExternalUrl(videos[idx].url);
            });
        });
    }

    function loadBrandingVideos() {
        db.collection('app_settings').doc('branding_videos').get()
            .then(doc => {
                if (doc.exists && Array.isArray(doc.data().videos) && doc.data().videos.length > 0) {
                    brandingVideos = doc.data().videos;
                }
            })
            .catch(() => {})
            .finally(() => renderAdminBrandingList());
    }

    function openBrandingOverlay() {
        const overlay = document.getElementById('brandingOverlay');
        if (overlay) {
            overlay.style.display = 'flex';
            renderBrandingVideos(brandingVideos);
        }
    }
    window.openBrandingOverlay = openBrandingOverlay;

    const closeBrandingBtn = document.getElementById('closeBrandingBtn');
    const brandingOverlay = document.getElementById('brandingOverlay');
    if (closeBrandingBtn) closeBrandingBtn.addEventListener('click', () => brandingOverlay.style.display = 'none');
    if (brandingOverlay) brandingOverlay.addEventListener('click', e => { if (e.target === brandingOverlay) brandingOverlay.style.display = 'none'; });

    loadBrandingVideos();

    // --- Admin: Branding Videos CRUD ---
    function renderAdminBrandingList() {
        const list = document.getElementById('adminBrandingList');
        if (!list) return;
        if (brandingVideos.length === 0) {
            list.innerHTML = '<p style="color:#888;font-size:13px;">No videos yet.</p>';
            return;
        }
        list.innerHTML = '';
        brandingVideos.forEach(v => {
            const row = document.createElement('div');
            row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;background:#f8f9fa;padding:10px 12px;border-radius:8px;border:1px solid #eee;gap:10px;margin-bottom:6px;';
            row.innerHTML = `
                <div style="flex:1;min-width:0;">
                    <div style="font-size:13px;font-weight:600;color:#333;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(v.title)}</div>
                    <div style="font-size:11px;color:${v.platform === 'youtube' ? '#cc0000' : '#1877f2'};margin-top:2px;">
                        <i class="fa-brands fa-${v.platform === 'youtube' ? 'youtube' : 'facebook-f'}"></i> ${v.platform}
                    </div>
                </div>
                <button style="background:#ff3b30;color:white;border:none;padding:6px 12px;border-radius:6px;font-size:12px;font-weight:bold;cursor:pointer;flex-shrink:0;">Delete</button>`;
            row.querySelector('button').addEventListener('click', () => {
                brandingVideos = brandingVideos.filter(x => x.id !== v.id);
                db.collection('app_settings').doc('branding_videos').set({ videos: brandingVideos });
                renderAdminBrandingList();
                showToast('Video removed', 'info');
            });
            list.appendChild(row);
        });
    }

    const addBrandingBtn = document.getElementById('addBrandingVideoBtn');
    if (addBrandingBtn) {
        addBrandingBtn.addEventListener('click', () => {
            const title = document.getElementById('brandingVideoTitle').value.trim();
            const url   = document.getElementById('brandingVideoUrl').value.trim();
            if (!title || !url) { showToast('Enter both title and URL', 'warning'); return; }
            const platform = (url.includes('youtube.com') || url.includes('youtu.be')) ? 'youtube' : 'facebook';
            brandingVideos.push({ id: 'v' + Date.now(), title, url, platform });
            db.collection('app_settings').doc('branding_videos').set({ videos: brandingVideos });
            document.getElementById('brandingVideoTitle').value = '';
            document.getElementById('brandingVideoUrl').value = '';
            renderAdminBrandingList();
            showToast('Video added!', 'success');
        });
    }
    renderAdminBrandingList();

    // --- Database Browser ---
    const DB_BASE = 'https://library.daffodilvarsity.edu.bd/public/atoz/';
    const databases = [
        { name: 'Academic Search Premier EBSCOHost', slug: 'academic-search-premier-ebscohost' },
        { name: 'Access to Research for Development and Innovation (ARDI)', slug: 'access-to-research-for-development-and-innovation-%28ardi%29' },
        { name: 'ACM Digital Library', slug: 'acm-digital-library' },
        { name: 'American Astronomical Society', slug: 'american-astronomical-society' },
        { name: 'American Institute of Physics', slug: 'american-institute-of-physics' },
        { name: 'American Physical Society', slug: 'american-physical-society' },
        { name: 'American Society of Civil Engineers (ASCE) Journals', slug: 'american-society-of-civil-engineers-%28asce%29-journals' },
        { name: 'American Society of Mechanical Engineers', slug: 'american-society-of-mechanical-engineers' },
        { name: 'Annual Reviews', slug: 'annual-reviews' },
        { name: 'ASA – Journal of the Acoustical Society of America (JASA)', slug: 'asa---journal-of-the-acoustical-society-of-america-%28jasa%29' },
        { name: 'ASABE Technical Information Library', slug: 'asabe-technical-information-library' },
        { name: 'Association of Economic Universities ASECU', slug: 'association-of-economic-universities-of-south-and-eastern-europe-and-the-black-sea-region%28asecu%29' },
        { name: 'BDLex (Judgments and Acts Repository)', slug: 'bdlex-%28online-comprehensive-repository-of-judgments-and-acts%29' },
        { name: "Brill's Developing Countries Journals Program", slug: 'brill%E2%80%99s-developing-countries-journals-program' },
        { name: 'British Institute of Radiology Journals', slug: 'british-institute-of-radiology-journals' },
        { name: 'Business Source Premier EBSCO Host', slug: 'business-source-premier-ebsco-host' },
        { name: 'Cambridge University Press', slug: 'cambridge-university-press' },
        { name: 'Cochrane Library', slug: 'cochrane-library' },
        { name: 'De Gruyter', slug: 'de-gruyter' },
        { name: 'Digital Public Library of America (DPLA)', slug: 'digital-public-library-of-america-%28dpla%29' },
        { name: 'DOAJ', slug: 'doaj' },
        { name: 'Edinburgh University Press', slug: 'edinburgh-university-press' },
        { name: 'Emerald', slug: 'emerald' },
        { name: 'Geological Society', slug: 'geological-society' },
        { name: 'IEEE XPLORE', slug: 'ieee-xplore' },
        { name: 'IMF eLibrary', slug: 'imf-elibrary' },
        { name: 'International Forestry Review', slug: 'international-forestry-review' },
        { name: 'International Journal of Business and Social Research (IJBSR)', slug: 'international-journal-of-business-and-social-research-%28ijbsr%29' },
        { name: 'International Journal of Management and Applied Research', slug: 'international-journal-of-management-and-applied-research' },
        { name: 'IOP Publishing Journal of the Acoustical Society of America (JASA)', slug: 'iop-publishing-journal-of-the-acoustical-society-of-america-%28jasa%29' },
        { name: 'IOPscience', slug: 'iopscience' },
        { name: 'Journal of Business Research (JBR)', slug: 'journal-of-business-research-%28jbr%29' },
        { name: 'Journal of Emerging Global Health', slug: 'journal-of-emerging-global-health' },
        { name: 'JSTOR', slug: 'jstor' },
        { name: 'Lyell Collection', slug: 'lyell-collection' },
        { name: 'Mary Ann Liebert, Inc', slug: 'mary-ann-liebert,-inc' },
        { name: 'Nature Research', slug: 'nature-research' },
        { name: 'NRC Research Press Journals', slug: 'nrc-research-press-journals' },
        { name: 'Optics InfoBase', slug: 'optics-infobase' },
        { name: 'OSA Journals', slug: 'osa-journals' },
        { name: 'Oxford Journals', slug: 'oxford-journals' },
        { name: 'Oxford University Press (OUP)', slug: 'oxford-university-press-%28oup%29' },
        { name: 'Palgrave Macmillan Journals', slug: 'palgrave-macmillan-journals' },
        { name: 'PNAS', slug: 'pnas' },
        { name: 'Policy Press', slug: 'policy-press' },
        { name: 'Project MUSE', slug: 'project-muse' },
        { name: 'Proquest', slug: 'proquest' },
        { name: 'Research4Life', slug: 'research4life' },
        { name: 'Royal Society Journals Online', slug: 'royal-society---royal-society-journals-online' },
        { name: 'Royal Society of Chemistry Journals', slug: 'royal-society-of-chemistry-journals' },
        { name: 'SAGE Journals', slug: 'sage-journals' },
        { name: 'Science Direct', slug: 'science-direct' },
        { name: 'SPIE Digital Library', slug: 'spie-digital-library' },
        { name: 'Springer Link', slug: 'springer-link' },
        { name: 'Taylor & Francis', slug: 'taylor-&-francis' },
        { name: 'The Journal of The Textile Institute', slug: 'the-journal-of-the-textile-institute' },
        { name: 'UGC-Wiley Online Library', slug: 'ugc-wiliey-online-library' },
        { name: 'University of Chicago Press', slug: 'university-of-chicago-press' },
        { name: 'Wiley Online Library', slug: 'wiley-online-library' },
        { name: 'World Bank Open Knowledge Repository', slug: 'world-bank-open-knowledge-repository' },
    ];

    function renderDatabases(list) {
        const container = document.getElementById('databaseList');
        if (!container) return;
        if (list.length === 0) {
            container.innerHTML = `<div class="db-no-results"><i class="fa-solid fa-search" style="font-size:28px; margin-bottom:10px; display:block;"></i>No databases found</div>`;
            return;
        }
        const grouped = {};
        list.forEach(dbEntry => {
            const letter = dbEntry.name[0].toUpperCase();
            if (!grouped[letter]) grouped[letter] = [];
            grouped[letter].push(dbEntry);
        });
        let html = '';
        Object.keys(grouped).sort().forEach(letter => {
            html += `<div class="db-letter-group"><div class="db-letter-header">${letter}</div>`;
            grouped[letter].forEach(dbEntry => {
                html += `<div class="db-item" data-slug="${dbEntry.slug}">
                    <span class="db-item-name">${dbEntry.name}</span>
                    <i class="fa-solid fa-arrow-up-right-from-square db-item-arrow"></i>
                </div>`;
            });
            html += `</div>`;
        });
        container.innerHTML = html;

        // Attach listeners after render — avoids any URL encoding issues
        container.querySelectorAll('.db-item').forEach(item => {
            item.addEventListener('click', () => {
                openExternalUrl(DB_BASE + item.getAttribute('data-slug'));
            });
        });
    }

    function openDatabaseBrowser() {
        const overlay = document.getElementById('databaseOverlay');
        if (overlay) {
            overlay.style.display = 'flex';
            renderDatabases(databases);
        }
    }
    window.openDatabaseBrowser = openDatabaseBrowser;

    const closeDatabaseBtn = document.getElementById('closeDatabaseBtn');
    const databaseOverlay = document.getElementById('databaseOverlay');
    if (closeDatabaseBtn) closeDatabaseBtn.addEventListener('click', () => databaseOverlay.style.display = 'none');
    if (databaseOverlay) databaseOverlay.addEventListener('click', (e) => { if (e.target === databaseOverlay) databaseOverlay.style.display = 'none'; });

    const dbSearchInput = document.getElementById('dbSearchInput');
    if (dbSearchInput) {
        dbSearchInput.addEventListener('input', () => {
            const q = dbSearchInput.value.trim().toLowerCase();
            const filtered = q ? databases.filter(entry => entry.name.toLowerCase().includes(q)) : databases;
            renderDatabases(filtered);
        });
    }
});

// EXACT DIRECTION: Paste this at the absolute bottom of script.js
// ==========================================
// 7. LOCAL CART SYSTEM LOGIC
// ==========================================
let myCart = JSON.parse(localStorage.getItem('diuLibraryCart')) || [];

window.addToCart = function(title, link) {
    const exists = myCart.find(item => item.title === title);
    if (exists) {
        showToast("Already in your cart!", "info");
        return;
    }
    myCart.push({ title: title, link: link });
    localStorage.setItem('diuLibraryCart', JSON.stringify(myCart));
    showToast("Added to cart!", "success");
    updateCartBadge();
};

window.removeFromCart = function(index) {
    myCart.splice(index, 1);
    localStorage.setItem('diuLibraryCart', JSON.stringify(myCart));
    renderCartItems();
    updateCartBadge();
};

function updateCartBadge() {
    const badge = document.getElementById('cartBadge');
    if (badge) {
        if (myCart.length > 0) {
            badge.style.display = 'block';
            badge.innerText = myCart.length;
        } else {
            badge.style.display = 'none';
        }
    }
}


// ==========================================
// LITERACY, TURNITIN, QUILLBOT OVERLAYS
// ==========================================
document.addEventListener('DOMContentLoaded', () => {

    // ---- HELPER ----
    function openOverlay(id) { const el = document.getElementById(id); if (el) el.style.display = 'flex'; }
    function closeOverlay(id) { const el = document.getElementById(id); if (el) el.style.display = 'none'; }

    // ---- SERVICE CARD CLICKS ----
    const cards = {
        literacyServiceCard:   () => openOverlay('literacyOverlay'),
        turnitinServiceCard:   () => openOverlay('turnitinOverlay'),
        quillbotServiceCard:   () => openOverlay('quillbotOverlay'),
        referenceServiceCard:  () => openOverlay('referenceOverlay'),
        dspaceServiceCard:     () => openOverlay('dspaceOverlay'),
        biabServiceCard:       () => openOverlay('bizboxOverlay'),
        bizboxServiceCard:     () => openOverlay('bizboxOverlay'),
    };
    Object.entries(cards).forEach(([id, fn]) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', fn);
    });

    // ---- LITERACY CLASSES ----
    document.getElementById('closeLiteracyBtn').addEventListener('click', () => closeOverlay('literacyOverlay'));
    document.getElementById('literacyOverlay').addEventListener('click', e => { if (e.target === document.getElementById('literacyOverlay')) closeOverlay('literacyOverlay'); });
    document.getElementById('literacyRegisterBtn').addEventListener('click', () => openExternalUrl('http://opac.daffodilvarsity.edu.bd/cgi-bin/koha/opac-memberentry.pl'));
    const dlLinks = {
        dl1: 'https://library.daffodilvarsity.edu.bd/images/form/Project%20report-mastercopy.pdf',
        dl2: 'https://library.daffodilvarsity.edu.bd/images/form/Project-update-list2018.pdf',
        dl3: 'https://library.daffodilvarsity.edu.bd/images/form/ConfirmationForm.pdf',
        dl4: 'https://docs.google.com/document/d/1j7KyQiI1Fivqzi4MPjKNQeTMWll932xw/edit',
    };
    Object.entries(dlLinks).forEach(([id, url]) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', () => openExternalUrl(url));
    });

    // ---- TURNITIN (removed) — see service card handler above ----

    // ---- QUILLBOT ----
    document.getElementById('closeQuillbotBtn').addEventListener('click', () => closeOverlay('quillbotOverlay'));
    document.getElementById('quillbotOverlay').addEventListener('click', e => { if (e.target === document.getElementById('quillbotOverlay')) closeOverlay('quillbotOverlay'); });
    document.getElementById('quillbotLoginBtn').addEventListener('click', () => openExternalUrl('https://quillbot.com/'));
    document.getElementById('qbManualBtn').addEventListener('click', () => openExternalUrl('https://drive.google.com/file/d/1KtH3yhbJrAxvPSJVnFRjwHenS2kymVKL/view'));

    // ---- TURNITIN ----
    document.getElementById('closeTurnitinBtn').addEventListener('click', () => closeOverlay('turnitinOverlay'));
    document.getElementById('turnitinOverlay').addEventListener('click', e => { if (e.target === document.getElementById('turnitinOverlay')) closeOverlay('turnitinOverlay'); });
    document.getElementById('turnitinLoginBtn').addEventListener('click', () => openExternalUrl('https://www.turnitin.com/login_page.asp?lang=en_us'));
    document.getElementById('turnitinAccessBtn').addEventListener('click', () => openExternalUrl('mailto:library2@daffodilvarsity.edu.bd'));

    // ---- REFERENCE MANAGEMENT ----
    document.getElementById('closeReferenceBtn').addEventListener('click', () => closeOverlay('referenceOverlay'));
    document.getElementById('referenceOverlay').addEventListener('click', e => { if (e.target === document.getElementById('referenceOverlay')) closeOverlay('referenceOverlay'); });
    document.getElementById('mendeleyOpenBtn').addEventListener('click', () => openExternalUrl('https://www.mendeley.com/'));
    document.getElementById('mendeley-uiuc').addEventListener('click', () => openExternalUrl('http://uiuc.libguides.com/content.php?pid=256400&sid=2116516'));
    document.getElementById('mendeley-videos').addEventListener('click', () => openExternalUrl('http://community.mendeley.com/guides/videos'));

    // ---- INTERNSHIP PORTAL & DSPACE ----
    document.getElementById('closeDspaceBtn').addEventListener('click', () => closeOverlay('dspaceOverlay'));
    document.getElementById('dspaceOverlay').addEventListener('click', e => { if (e.target === document.getElementById('dspaceOverlay')) closeOverlay('dspaceOverlay'); });
    document.getElementById('dspace-video-btn').addEventListener('click', () => openExternalUrl('https://drive.google.com/file/d/1Cdx-zv2QtCk9ruxXHqx7mQ6onPw3xxZy/view'));
    document.getElementById('dspace-portal-btn').addEventListener('click', () => openExternalUrl('http://internship.daffodilvarsity.edu.bd/'));
    document.getElementById('dspace-pdf-btn').addEventListener('click', () => openExternalUrl('https://drive.google.com/file/d/1VrG9OK_9nmUDEIzaYpjKQWalcwBmvDJb/view'));
    const dspaceEmail = document.getElementById('dspace-email-btn');
    if (dspaceEmail) dspaceEmail.addEventListener('click', () => openExternalUrl('mailto:projectreport@diu.edu.bd'));

    // ---- BUSINESS IN A BOX ----
    const biabClose = document.getElementById('closeBizboxBtn');
    const biabOverlay = document.getElementById('bizboxOverlay');
    if (biabClose) biabClose.addEventListener('click', () => closeOverlay('bizboxOverlay'));
    if (biabOverlay) biabOverlay.addEventListener('click', e => { if (e.target === biabOverlay) closeOverlay('bizboxOverlay'); });
    const biabBrowseBtn = document.getElementById('bizboxOpenBtn');
    if (biabBrowseBtn) biabBrowseBtn.addEventListener('click', () => openExternalUrl('https://sites.google.com/daffodilvarsity.edu.bd/document-template-repository/home'));

});

// ==========================================
// PROFILE SECTION — Platform Logins & Book Renew
// ==========================================
document.addEventListener('DOMContentLoaded', () => {

    // Book Renew overlay open/close
    const bookRenewOverlay   = document.getElementById('bookRenewOverlay');
    const closeBookRenewBtn  = document.getElementById('closeBookRenewBtn');
    const kohaLoginFromRenew = document.getElementById('kohaLoginFromRenewBtn');

    const KOHA_URL = 'http://opac.daffodilvarsity.edu.bd/cgi-bin/koha/opac-user.pl';

    if (closeBookRenewBtn) closeBookRenewBtn.addEventListener('click', () => bookRenewOverlay.style.display = 'none');
    if (bookRenewOverlay)  bookRenewOverlay.addEventListener('click',  e => { if (e.target === bookRenewOverlay) bookRenewOverlay.style.display = 'none'; });

    if (kohaLoginFromRenew) {
        kohaLoginFromRenew.addEventListener('click', () => {
            // 1. Close the overlay
            if (bookRenewOverlay) bookRenewOverlay.style.display = 'none';
            // 2. Navigate to Profile tab
            const profileNav = document.querySelector('.nav-item[data-target="profile"]');
            if (profileNav) profileNav.click();
            // 3. Scroll to & highlight the Koha login card
            setTimeout(() => {
                const kohaCard = document.getElementById('kohaLoginCard');
                if (kohaCard) {
                    kohaCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    kohaCard.style.border = '2px solid #004d99';
                    kohaCard.style.boxShadow = '0 0 0 4px rgba(0,77,153,0.15)';
                    setTimeout(() => {
                        kohaCard.style.border = '1px solid #f0f4f8';
                        kohaCard.style.boxShadow = '0 2px 8px rgba(0,0,0,0.05)';
                    }, 2000);
                }
            }, 350);
        });
    }

    // ==========================================
    // PLATFORM ACCOUNT CREDENTIALS (on-device only — no API yet)
    // ==========================================
    const PLATFORM_CONFIG = {
        koha:          { name:'Koha (OPAC)',             url: KOHA_URL,                                                       idLabel:'Card Number / Username', icon:'fa-solid fa-book',              color:'#1d4ed8', bg:'#dbeafe', cardId:'kohaLoginCard' },
        elibrary:      { name:'E-Library',               url:'https://archives.daffodilvarsity.edu.bd/login',                idLabel:'Username / Email',        icon:'fa-solid fa-laptop-code',       color:'#065f46', bg:'#d1fae5', cardId:'eLibraryLoginCard' },
        studentPortal: { name:'Student Portal',          url:'http://studentportal.diu.edu.bd/#/login',                      idLabel:'Student ID',              icon:'fa-solid fa-graduation-cap',    color:'#92400e', bg:'#fef3c7', cardId:'studentPortalCard' },
        blc:           { name:'Blended Learning Center', url:'https://elearn.daffodilvarsity.edu.bd/',                       idLabel:'Username',                icon:'fa-solid fa-chalkboard-teacher',color:'#5b21b6', bg:'#ede9fe', cardId:'blcCard' },
    };
    const CRED_STORAGE_KEY = 'diuLibraryCredentials';

    function loadAllCredentials() {
        try { return JSON.parse(localStorage.getItem(CRED_STORAGE_KEY)) || {}; } catch { return {}; }
    }
    function saveAllCredentials(data) {
        localStorage.setItem(CRED_STORAGE_KEY, JSON.stringify(data));
    }

    let _credKey = null;
    let _credPassVisible = false;
    let _editPassVisible = false;

    function updateCredBadges() {
        const all = loadAllCredentials();
        Object.keys(PLATFORM_CONFIG).forEach(key => {
            const badge = document.getElementById(`credBadge_${key}`);
            if (badge) badge.style.display = (all[key] && all[key].id) ? 'inline-flex' : 'none';
        });
    }

    function credSwitchToView() {
        const all = loadAllCredentials();
        const saved = all[_credKey];
        if (!saved || !saved.id) { closeCredModal(); return; }
        document.getElementById('credIdValue').textContent = saved.id;
        _credPassVisible = false;
        document.getElementById('credPassValue').textContent = '••••••••';
        document.getElementById('togglePassViewBtn').innerHTML = '<i class="fa-solid fa-eye"></i>';
        document.getElementById('credViewMode').style.display = 'block';
        document.getElementById('credEditMode').style.display = 'none';
    }

    function credSwitchToEdit() {
        const all = loadAllCredentials();
        const saved = all[_credKey] || {};
        document.getElementById('credIdInput').value = saved.id || '';
        document.getElementById('credPassInput').value = saved.pass || '';
        document.getElementById('credPassInput').type = 'password';
        _editPassVisible = false;
        document.getElementById('toggleEditPassBtn').innerHTML = '<i class="fa-solid fa-eye"></i>';
        document.getElementById('credViewMode').style.display = 'none';
        document.getElementById('credEditMode').style.display = 'block';
        document.getElementById('cancelCredEditBtn').style.display = (saved && saved.id) ? 'block' : 'none';
    }

    function openCredentialsModal(key) {
        const cfg = PLATFORM_CONFIG[key];
        if (!cfg) return;
        _credKey = key;

        document.getElementById('credModalTitle').textContent = cfg.name;
        document.getElementById('credModalIcon').className = cfg.icon;
        document.getElementById('credModalIcon').style.color = cfg.color;
        document.getElementById('credModalIconWrap').style.background = cfg.bg;
        document.getElementById('credIdLabelView').textContent = cfg.idLabel;
        document.getElementById('credIdLabelEdit').textContent = cfg.idLabel;
        document.getElementById('goToPlatformLabel').textContent = `Open ${cfg.name}`;

        const all = loadAllCredentials();
        const saved = all[key];
        if (saved && saved.id) credSwitchToView(); else credSwitchToEdit();

        document.getElementById('credModal').style.display = 'flex';
    }

    function closeCredModal() {
        document.getElementById('credModal').style.display = 'none';
        _credKey = null;
    }

    function copyToClipboard(text, label) {
        if (!text) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text)
                .then(() => showToast(`${label} copied!`, 'success'))
                .catch(() => showToast('Could not copy', 'error'));
        } else {
            const ta = document.createElement('textarea');
            ta.value = text;
            document.body.appendChild(ta);
            ta.select();
            try { document.execCommand('copy'); showToast(`${label} copied!`, 'success'); }
            catch { showToast('Could not copy', 'error'); }
            document.body.removeChild(ta);
        }
    }

    // Wire up modal controls
    document.getElementById('closeCredModalBtn').addEventListener('click', closeCredModal);
    document.getElementById('credModal').addEventListener('click', e => { if (e.target === document.getElementById('credModal')) closeCredModal(); });

    document.getElementById('editCredBtn').addEventListener('click', credSwitchToEdit);
    document.getElementById('cancelCredEditBtn').addEventListener('click', credSwitchToView);

    document.getElementById('saveCredBtn').addEventListener('click', () => {
        const id   = document.getElementById('credIdInput').value.trim();
        const pass = document.getElementById('credPassInput').value;
        if (!id || !pass) { showToast('Please fill in both fields', 'warning'); return; }
        const all = loadAllCredentials();
        all[_credKey] = { id, pass };
        saveAllCredentials(all);
        updateCredBadges();
        showToast('Login saved on this device', 'success');
        credSwitchToView();
    });

    document.getElementById('togglePassViewBtn').addEventListener('click', () => {
        const all = loadAllCredentials();
        const saved = all[_credKey];
        if (!saved) return;
        _credPassVisible = !_credPassVisible;
        document.getElementById('credPassValue').textContent = _credPassVisible ? saved.pass : '••••••••';
        document.getElementById('togglePassViewBtn').innerHTML = _credPassVisible ? '<i class="fa-solid fa-eye-slash"></i>' : '<i class="fa-solid fa-eye"></i>';
    });

    document.getElementById('toggleEditPassBtn').addEventListener('click', () => {
        const input = document.getElementById('credPassInput');
        _editPassVisible = !_editPassVisible;
        input.type = _editPassVisible ? 'text' : 'password';
        document.getElementById('toggleEditPassBtn').innerHTML = _editPassVisible ? '<i class="fa-solid fa-eye-slash"></i>' : '<i class="fa-solid fa-eye"></i>';
    });

    document.getElementById('copyIdBtn').addEventListener('click', () => {
        const all = loadAllCredentials();
        const saved = all[_credKey];
        if (saved) copyToClipboard(saved.id, PLATFORM_CONFIG[_credKey].idLabel);
    });
    document.getElementById('copyPassBtn').addEventListener('click', () => {
        const all = loadAllCredentials();
        const saved = all[_credKey];
        if (saved) copyToClipboard(saved.pass, 'Password');
    });

    document.getElementById('goToPlatformBtn').addEventListener('click', () => {
        const cfg = PLATFORM_CONFIG[_credKey];
        if (cfg) openExternalUrl(cfg.url);
    });

    // Hook up the 4 platform cards to open the credentials modal
    Object.entries(PLATFORM_CONFIG).forEach(([key, cfg]) => {
        const el = document.getElementById(cfg.cardId);
        if (el) el.addEventListener('click', () => openCredentialsModal(key));
    });

    updateCredBadges();

});

// Navigate to profile tab (called from service card or book renew icon)
function navigateToProfile() {
    const profileNav = document.querySelector('.nav-item[data-target="profile"]');
    if (profileNav) profileNav.click();
}

// Same "jump to Profile and draw attention to one specific card" pattern the
// Koha-from-Book-Renewal button already used — generalized so any Quick
// Access tile can point at any saved-login card in Profile.
function navigateToProfileCard(cardId) {
    navigateToProfile();
    setTimeout(() => {
        const card = document.getElementById(cardId);
        if (!card) return;
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const prevBorder = card.style.border, prevShadow = card.style.boxShadow;
        card.style.border = '2px solid #004d99';
        card.style.boxShadow = '0 0 0 4px rgba(0,77,153,0.15)';
        setTimeout(() => {
            card.style.border = prevBorder;
            card.style.boxShadow = prevShadow;
        }, 2000);
    }, 350);
}

// ==========================================
// REMOTE ACCESS & E-RESOURCES OVERLAYS
// ==========================================
document.addEventListener('DOMContentLoaded', () => {

    // ── Remote Access ──
    const remoteAccessOverlay = document.getElementById('remoteAccessOverlay');
    const closeRemoteAccessBtn = document.getElementById('closeRemoteAccessBtn');
    if (closeRemoteAccessBtn) closeRemoteAccessBtn.addEventListener('click', () => remoteAccessOverlay.style.display = 'none');
    if (remoteAccessOverlay)  remoteAccessOverlay.addEventListener('click', e => { if (e.target === remoteAccessOverlay) remoteAccessOverlay.style.display = 'none'; });
    const openIeeeBtn = document.getElementById('openIeeeBtn');
    const ieeeGuideBtn = document.getElementById('ieeeGuideBtn');
    const tigerFedBtn = document.getElementById('tigerFedBtn');
    if (openIeeeBtn)   openIeeeBtn.addEventListener('click',   () => openExternalUrl('https://ieeexplore.ieee.org/'));
    if (ieeeGuideBtn)  ieeeGuideBtn.addEventListener('click',  () => openExternalUrl('https://drive.google.com/file/d/1SOdT1ptIZWwsSce6ugu0z0uRFTbgOOqW/view'));
    if (tigerFedBtn)   tigerFedBtn.addEventListener('click',   () => openExternalUrl('https://library.daffodilvarsity.edu.bd/public/resource/ieee'));

    // ── e-Resources data ──
    const E_RESOURCES = [
        // e-Journals
        { cat:'e-Journals', name:'American Institute of Physics (AIP)', url:'https://asa.scitation.org/journal/jas' },
        { cat:'e-Journals', name:'American Society of Agricultural & Biological Engineers (ASABE)', url:'https://asabe.org/ja' },
        { cat:'e-Journals', name:'American Society of Civil Engineers (ASCE)', url:'https://ascelibrary.org/' },
        { cat:'e-Journals', name:'American Society of Mechanical Engineers (ASME)', url:'https://asmedigitalcollection.asme.org/journals' },
        { cat:'e-Journals', name:'Cambridge University Press Journals', url:'https://www.cambridge.org/core/publications/journals' },
        { cat:'e-Journals', name:'De Gruyter Journals', url:'https://www.degruyterbrill.com/publishing/publications' },
        { cat:'e-Journals', name:'EBSCO', url:'https://research.ebsco.com/' },
        { cat:'e-Journals', name:'Indian Journals', url:'https://www.indianjournals.com/mobile/Browsejournals.aspx' },
        { cat:'e-Journals', name:'International Forestry Review (IFR)', url:'https://www.ingentaconnect.com/content/cfa/ifr' },
        { cat:'e-Journals', name:'Institute of Physics (IOP)', url:'https://iopscience.iop.org/' },
        { cat:'e-Journals', name:'Nature Research Journals', url:'https://www.nature.com/siteindex' },
        { cat:'e-Journals', name:'Nature Palgrave Macmillan Journals', url:'https://www.springernature.com/gp/librarians/products/journals/palgrave-journals' },
        { cat:'e-Journals', name:'Nature Academic Journals on nature.com', url:'https://www.springernature.com/gp/librarians/products/journals/academic-journals-on-nature-com' },
        { cat:'e-Journals', name:'Oxford University Press (OUP) Journals', url:'https://academic.oup.com/journals' },
        { cat:'e-Journals', name:'Project MUSE Journals', url:'https://muse.jhu.edu/' },
        { cat:'e-Journals', name:'Royal Society for Chemistry (RSC)', url:'https://pubs.rsc.org/' },
        { cat:'e-Journals', name:'Scientific American (via JSTOR)', url:'https://www.jstor.org/journal/scieamer' },
        { cat:'e-Journals', name:'Springer Journals', url:'https://link.springer.com/' },
        { cat:'e-Journals', name:'Springer Adis Collection', url:'https://www.springer.com/gp/adis' },
        { cat:'e-Journals', name:'SAGE Journals', url:'https://journals.sagepub.com/' },
        // eBooks
        { cat:'eBooks', name:'Project MUSE eBooks', url:'https://muse.jhu.edu/' },
        // IEEE
        { cat:'IEEE', name:'IEEE Xplore — All-Society Periodicals Package', url:'https://ieeexplore.ieee.org/' },
    ];

    window.renderEResources = function(query) {
        const container = document.getElementById('eResourcesList');
        if (!container) return;
        const q = (query || '').toLowerCase().trim();
        const filtered = q ? E_RESOURCES.filter(r => r.name.toLowerCase().includes(q) || r.cat.toLowerCase().includes(q)) : E_RESOURCES;

        const groups = {};
        filtered.forEach(r => { if (!groups[r.cat]) groups[r.cat] = []; groups[r.cat].push(r); });

        const CAT_COLORS = { 'e-Journals':'#0369a1', 'eBooks':'#7c3aed', 'IEEE':'#1d4ed8' };
        const CAT_BG = { 'e-Journals':'#e0f2fe', 'eBooks':'#ede9fe', 'IEEE':'#dbeafe' };

        if (!Object.keys(groups).length) {
            container.innerHTML = `<div style="text-align:center;padding:40px 20px;color:#94a3b8;"><i class="fa-solid fa-magnifying-glass" style="font-size:28px;display:block;margin-bottom:10px;opacity:0.4;"></i><p style="font-size:13px;">No results found.</p></div>`;
            return;
        }

        let html = '';
        Object.entries(groups).forEach(([cat, items]) => {
            const col = CAT_COLORS[cat] || '#334155';
            const bg  = CAT_BG[cat]    || '#f1f5f9';
            html += `<div style="margin-bottom:14px;">
                <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
                    <div style="width:24px;height:24px;background:${bg};border-radius:6px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                        <i class="fa-solid fa-${cat==='eBooks'?'book':cat==='IEEE'?'microchip':'newspaper'}" style="color:${col};font-size:11px;"></i>
                    </div>
                    <span style="font-size:10px;font-weight:700;color:${col};text-transform:uppercase;letter-spacing:1px;">${cat}</span>
                    <span style="font-size:10px;color:#94a3b8;">(${items.length})</span>
                </div>`;
            items.forEach(r => {
                html += `<div class="eres-item" data-url="${r.url}" style="background:white;border-radius:11px;padding:12px 14px;margin-bottom:6px;display:flex;align-items:center;gap:10px;border:1px solid #f0f4f8;box-shadow:0 1px 3px rgba(0,0,0,0.05);cursor:pointer;">
                    <div style="flex:1;font-size:12px;font-weight:600;color:#1e293b;line-height:1.4;">${r.name}</div>
                    <i class="fa-solid fa-arrow-up-right-from-square" style="color:${col};font-size:11px;flex-shrink:0;"></i>
                </div>`;
            });
            html += `</div>`;
        });
        container.innerHTML = html;
        container.querySelectorAll('.eres-item').forEach(el => {
            el.addEventListener('click', () => openExternalUrl(el.dataset.url));
            el.addEventListener('touchstart', () => el.style.background = '#f8fafc', { passive:true });
            el.addEventListener('touchend',   () => el.style.background = 'white',   { passive:true });
        });
    };

    // e-Resources overlay
    const eResourcesOverlay = document.getElementById('eResourcesOverlay');
    const closeEResourcesBtn = document.getElementById('closeEResourcesBtn');
    if (closeEResourcesBtn) closeEResourcesBtn.addEventListener('click', () => eResourcesOverlay.style.display = 'none');
    if (eResourcesOverlay)  eResourcesOverlay.addEventListener('click', e => { if (e.target === eResourcesOverlay) eResourcesOverlay.style.display = 'none'; });
    const eresSearchInput = document.getElementById('eresSearchInput');
    if (eresSearchInput) {
        eresSearchInput.addEventListener('input', () => renderEResources(eresSearchInput.value));
    }

});

// ═══════════════════════════════════════════════════
// MEDIUM PRIORITY FEATURES
// ═══════════════════════════════════════════════════

// ── 6. ANDROID BACK BUTTON HANDLER ──
function handleBackButton() {
    // Priority 0: Class-based overlays (search input modal + notice popup)
    const searchOverlay = document.getElementById('searchOverlay');
    if (searchOverlay && searchOverlay.classList.contains('show')) {
        searchOverlay.classList.remove('show');
        const searchNavBtn = document.querySelector('.nav-item[data-target="search"]');
        if (searchNavBtn) searchNavBtn.classList.remove('active');
        // Restore active class to whichever section is currently visible
        const sectionMap = { home:'homeSection', services:'servicesSection', library:'librarianSection', profile:'profileSection' };
        for (const [target, secId] of Object.entries(sectionMap)) {
            const sec = document.getElementById(secId);
            if (sec && sec.style.display !== 'none') {
                const nav = document.querySelector(`.nav-item[data-target="${target}"]`);
                if (nav) nav.classList.add('active');
                break;
            }
        }
        return;
    }
    const noticeOverlay = document.getElementById('userNoticeOverlay');
    if (noticeOverlay && noticeOverlay.classList.contains('show-modal')) {
        noticeOverlay.classList.remove('show-modal');
        return;
    }

    const tourOverlay = document.getElementById('appGuideOverlay');
    if (tourOverlay && tourOverlay.style.display !== 'none' && tourOverlay.style.display !== '') {
        if (window.endAppGuide) window.endAppGuide(); else tourOverlay.style.display = 'none';
        return;
    }

    // Priority 1: Style-based overlays — close topmost visible one
    const overlayIds = [
        'searchResultsOverlay','cartOverlay','quickContactOverlay',
        'aboutLibraryOverlay','freeResourcesOverlay','remoteAccessOverlay','eResourcesOverlay',
        'brandingOverlay','databaseOverlay','bookRenewOverlay','literacyOverlay',
        'quillbotOverlay','turnitinOverlay','referenceOverlay','dspaceOverlay','bizboxOverlay',
        'credModal','svcEditModal','srEditModal','serviceEditModal','noticeEditModal',
        'qcEditModal','customConfirmOverlay','adminLoginOverlay','adminDashboard',
        'eBooksOverlay','researchSupportOverlay','englishLearningOverlay','repositoryOverlay','whatsNewOverlay',
        'libraryPolicyOverlay','moreResourcesOverlay',
    ];
    for (const id of overlayIds) {
        const el = document.getElementById(id);
        if (el && el.style.display !== 'none' && el.style.display !== '') {
            el.style.display = 'none';
            return;
        }
    }

    // Priority 2: No overlay open — go to home if not already there
    const homeSection = document.getElementById('homeSection');
    if (homeSection && homeSection.style.display === 'none') {
        const homeNav = document.querySelector('.nav-item[data-target="home"]');
        if (homeNav) { homeNav.click(); return; }
    }

    // Priority 3: Already on home — confirm exit
    showConfirm('Exit DIU Library?', () => {
        if (window.Capacitor?.Plugins?.App) window.Capacitor.Plugins.App.exitApp();
    }, '🚪', 'Exit', '#dc2626');
}
// Capacitor back button
document.addEventListener('DOMContentLoaded', () => {
    if (window.Capacitor?.Plugins?.App) {
        window.Capacitor.Plugins.App.addListener('backButton', handleBackButton);
    }
    // Fallback: hardware back on Android WebView fires popstate
    window.addEventListener('popstate', (e) => { e.preventDefault(); handleBackButton(); });
    // Push a dummy state so back button fires popstate
    history.pushState(null, '', window.location.href);
});


// ── 7. OFFLINE CACHING ──
const CACHE_KEY = 'diuLibCache_v1';
function saveCache(key, data) {
    try {
        const c = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
        c[key] = { data, ts: Date.now() };
        localStorage.setItem(CACHE_KEY, JSON.stringify(c));
    } catch(e) {}
}
function loadCache(key) {
    try {
        const c = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
        return c[key]?.data ?? null;
    } catch(e) { return null; }
}
function showOfflineBanner(show) {
    let banner = document.getElementById('offlineBanner');
    if (!banner) {
        banner = document.createElement('div');
        banner.id = 'offlineBanner';
        banner.style.cssText = 'position:fixed;top:62px;left:0;width:100%;background:#f59e0b;color:#001a3e;text-align:center;font-size:12px;font-weight:700;padding:7px;z-index:99998;display:none;';
        banner.innerHTML = '<i class="fa-solid fa-wifi-exclamation" style="margin-right:6px;"></i>You\'re offline — showing last saved data';
        document.body.appendChild(banner);
    }
    banner.style.display = show ? 'block' : 'none';
}
window.addEventListener('online',  () => showOfflineBanner(false));
window.addEventListener('offline', () => showOfflineBanner(true));
if (!navigator.onLine) showOfflineBanner(true);


// ── 8. VISITOR COMMENTS ──
const VIS_BASE = 'https://library.daffodilvarsity.edu.bd/images/visitor/';
const DEFAULT_COMMENTS = [
    { name:'Mr. Joseph Giblin',              role:'Chief of Economics Unit',                                    photo:VIS_BASE+'24f541f030934f6276be585f46dee155.jpg',  text:'What a lovely place! I enjoyed every presentation and the vibrant students. Thank You!' },
    { name:'Mr. Jonathan Gomes',             role:'US Embassy',                                                 photo:VIS_BASE+'896d7062edb9ff26b77e813015c02037.jpg',  text:'One of the most enrichable campuses we have seen in the country! Best wishes to all who come here to study.' },
    { name:'আনিসুল হক',                      role:'সহযোগী সম্পাদক, দৈনিক প্রথম আলো',                           photo:VIS_BASE+'6c0215d8cbdc9b1f7776f870e5a88a5e.JPG',  text:'ড্যাফোডিল বিশ্ববিদ্যালয় সত্যিকারের বিশ্ববিদ্যালয়। বিশ্ব+বিদ্যা+আলয় অপূর্ব।' },
    { name:'Mr. Ahsan Khan Chowdhury',       role:'Chairman & CEO, PRAN-RFL Group',                             photo:VIS_BASE+'2c2e254caed5d5399786c6ae6d96fb26.jpg',  text:'Very nice and creative library. I\'m very happy to see that the students have such a comfortable space to study.' },
    { name:'Natasha Fernando',               role:'Head of Marketing, SLTC Research University',               photo:VIS_BASE+'59a0e1217a4cfb982fbe36be6868a9db.jpg',  text:'Elated to have experienced such an impressive library. Especially enjoyed the Bangladesh corner. Best wishes!' },
    { name:'প্রফেসর ড. মো: সাজ্জাদ হোসেন', role:'ইউজিসি মেম্বার',                                              photo:VIS_BASE+'45628aeea6de6cbbac9cac8f8eb21132.jpg',  text:'আমি লাইব্রেরী ব্যবস্থাপনা, লোকেশন, পরিবেশ আমাকে আসলেই মুগ্ধ করেছে। এই বিশ্ববিদ্যালয়ের লাইব্রেরীই হবে এর মূল কেন্দ্র।' },
    { name:'Mahbubur Rahman',                role:'President, ICC Bangladesh',                                  photo:VIS_BASE+'55e475e2c6a548cc24baf8e71c65fd94.jpg',  text:'It is a state of the art facility. Wonderful library and user-friendly campus. Maybe the largest one in Bangladesh. Congratulations!' },
    { name:'Rinzin Jamtsho',                 role:'Member of Parliament, National Assembly of Bhutan',         photo:VIS_BASE+'5a4101723cbb545eaeaa3bc097f2235e.PNG',  text:'I think it is one of the cleanest, most spacious, and well-managed libraries that I have visited. Keep it up.' },
    { name:'মো: জাহাঙ্গীর হোসেন',           role:'বিচারপতি, বাংলাদেশ সুপ্রীম কোর্ট',                          photo:VIS_BASE+'e7159f114adf296adb75e5733ca75532.png',  text:'উন্নত হয়েছে শিক্ষার পরিবেশ অনেক গর্ববোধ হয়েছে। শিক্ষার্থীদের আনন্দ অনেক।' },
    { name:'Brig Gen Dr. Saleem Ahmed Khan', role:'Managing Director, Grameen Communications',                 photo:VIS_BASE+'68b8df2f4875ea57d55599be4efe3ed1.jpg',  text:'Simply amazed to see a state-of-the-art library with world-class facilities.' },
    { name:'Dr. N.C. Talukdar',              role:'Vice Chancellor, Assam Down Town University',               photo:VIS_BASE+'fc247768d00a8ea76169f02d4d42a9be.jpg',  text:'Wonderful facility coming up as a fantastic resource center for learning and human development.' },
    { name:'Matiur Rahman',                  role:'Former President, DCCI',                                    photo:VIS_BASE+'0a07d4b4ee9e1aa07109d2bc6952500a.jpg',  text:'It\'s an excellent education center in Bangladesh. I wish if I could study at this university.' },
    { name:'Hua Sheng Zhang et al.',         role:'Sias University, China',                                    photo:VIS_BASE+'836363431fd9e78a3cf0eb5ea1d4fea3.png',  text:'The library is very nice. Similar to a Chinese library. It\'s a good place for students to study.' },
    { name:'Bev Smith',                      role:'Acting Dean, Cardiff Metropolitan University, UK',          photo:VIS_BASE+'2c7bdc0740f23d78969b31a2134ebadd.jpg',  text:'The library facilities are in good hands, very busy. It was a pleasure to visit.' },
    { name:'Dr. Atish Prasad Mondal',        role:'Associate Professor, Department of Commerce',               photo:VIS_BASE+'6909ae8befdfc13620cc2976ad6e8861.png',  text:'The library is approaching the right path to digitizing reading materials and preserving historical books.' },
    { name:'Mr. Mohammad Humayun Kabir',     role:'Deputy Librarian, IUB',                                     photo:VIS_BASE+'91e8cf274a5e57804051278a03e0f585.png',  text:'I am impressed to see the wonderful library and campus. Thanks for the initiative and the unique services.' },
    { name:'Dr. M. Abdul Aziz',              role:'Director General, BIIT & Visiting Faculty, IUT',            photo:VIS_BASE+'59a4e51ac237881f619418f5195207a0.jpg',  text:'I am very much impressed with its structured and creative arrangement. Truly it\'s a unique contribution to knowledge.' },
    { name:'Selin Yasmin',                   role:'Professor, MIST',                                           photo:VIS_BASE+'141d421e13e86c40fe2a4ecab58a6c51.png',  text:'The library is well organized and well decorated. This type of library can easily inspire students.' },
    { name:'Md. Shahidul Alam',              role:'Director General, BMET',                                    photo:VIS_BASE+'5a30ef33df374db2a6583ac577ca160c.jpg',  text:'Excellent and impressive arrangement. I propose connecting readers to speakers through audio connectivity.' },
    { name:'Nasser Yukubu',                  role:'IsDB, Regional Hub Dhaka',                                  photo:VIS_BASE+'545dfd7096ac9c43b6cfb57db56b7f04.jpg',  text:'I am impressed with the facilities. The opening hours of 8 AM to 8 PM are absolutely very convenient. Well done.' },
    { name:'A K M Mukhlesur Rahman',         role:'Additional Secretary, Ministry of Home Affairs',            photo:VIS_BASE+'17bbe6c1d6a32b94f3530997ef887cf9.png',  text:'I am totally impressed to see the campus. The facilities will contribute to the development of the country.' },
    { name:'Toru Olcazaki',                  role:'Managing Director, Daffodil Japan IT',                      photo:VIS_BASE+'5e71890bb07944d0e80fdb986109e49d.png',  text:'Excellent system installed. This is almost the same level as Japan!' },
    { name:'Dr. Mohammad Kaykobad',          role:'Distinguished Professor, CSE, BRAC University',             photo:VIS_BASE+'1aafd87252ffd7f419309bbdb549cbed.jpg',  text:'The DIU Library is an excellent addition to university infrastructure, encouraging students to consult books and journals.' },
    { name:'A.K.M Fahim Mashroor',           role:'Founder & CEO, BDJOBS.COM',                                 photo:VIS_BASE+'efb57c2eabafeec4cacef0cc62c0dd13.jpg',  text:'এক কথায় অসাধারণ পড়াশোনার পরিবেশ, অভিভূত! দেশের স্কিল সমস্যার সমাধানে ড্যাফোডিল বিরাট ভূমিকা পালন করছে।' },
    { name:'Dr. Rupa Vasudevan',             role:'Chancellor, B.E.S.T. Innovation University, India',         photo:VIS_BASE+'353124d4b84cbbe8b246b73d574cd780.jpg',  text:'Very thoughtful to take care of every aspect related to the holistic overall development of the student.' },
    { name:'Kazi Aziz',                      role:'Journalist, Ekattor TV',                                    photo:VIS_BASE+'feb152ddd202f15fdf979e6de0330c5b.jpg',  text:'Encouraging facilities at a private university library; silence is also suitable.' },
    { name:'Md. Anisul Haque',               role:'Director, BGMEA',                                           photo:VIS_BASE+'b5ed4750d5ace1548f0a3e6a10a0175b.jpg',  text:'Impressed by the size of the library and study floors, seeing students sitting and studying together put a nice smile on my face.' },
    { name:'Dr. Colin Patra',                role:'Director, Square',                                          photo:VIS_BASE+'c2ee3e5358fe7cbbaeb8f4d4eaac257a.jpg',  text:'The journey to enlightenment starts with acquiring knowledge. At Daffodil University, you can see it in action.' },
    { name:'Col. Mr Mizanur Rahman',         role:'PSC, Bangladesh Krira Shikkha Protishtan (BKSP)',           photo:VIS_BASE+'e87ae363a1bdc9db3d516c7fea82d6d3.png',  text:'A very reachable and organized library. A source of knowledge for all students.' },
    { name:'Major Rashid Siddiq (Retd.)',    role:'Visitor',                                                   photo:VIS_BASE+'b31ae893f3fda6d59764599045b2e346.png',  text:'Visited DIU, a green campus! Very nice library including Bangladesh Corner, Study Zone, Rabindranath Knowledge Park, Napping Zone and Library Café.' },
    { name:'DR. KHALEDA ISLAM',              role:'Professor & Director, Institute of Nutrition & Food Science',photo:VIS_BASE+'58f3bc7aedf313ad10480ee2ecb36655.jpg',  text:'Excellent! The modern design of the library is superb. The environment is amazing — a perfect place for studying.' },
    { name:'Md. Nuruzzaman Talukdar',        role:'Founder Principal, Aced School, Savar',                     photo:VIS_BASE+'cea47500601ca3e576d8fc4b83d4b265.jpg',  text:'The arrangement of this library is excellent. I hope that the future of the country will greatly benefit from this library.' },
    { name:'Nayna Tabassum',                 role:'Assistant Professor, B. Arch',                              photo:VIS_BASE+'481987cf8033679e19160ee3df9e8f4d.jpeg', text:'The library floor is spacious, well-designed, and orderly maintained with a remarkable collection of books. Truly impressed.' },
    { name:'জনাব মোঃ মহসিনুল হক',           role:'সিনিয়র জেলা ও দায়রা জজ',                                    photo:VIS_BASE+'8c83c92096634b54be4de5808b894e41.jpg',  text:'আজ ডি আই ইউ এর লাইব্রেরি পরিদর্শন করলাম। এর চমৎকার পরিবেশ আমাকে মুগ্ধ করেছে। সকলের জন্য শুভ কামনা রইল।' },
    { name:'Dr. Abul Basher Khan',           role:'Registrar, Eastern University',                              photo:VIS_BASE+'81113cfa187f8e3c8b8968809db627e2.jpg',  text:'Excellent! The library meets international standards. Best wishes to the officials and students.' },
    { name:'Mohamad Fauzan Bin Noordin',     role:'Director of IIIT, South East Asia & Professor, IIUM',      photo:VIS_BASE+'de38701a0198cc30503ba68097d8394c.jpeg', text:'Good Campus, Excellent Library.' },
    { name:'Dr. Nayan Talukdar',             role:'Biotechnology, Faculty of Science, Assam University',       photo:VIS_BASE+'a6890e1b633c7a1a43c415123d3133d8.PNG',  text:'I am very pleased to see this 70,000 sq. ft. library at DIU. Everything is properly maintained in sequential order.' },
    { name:'Zaved Akhtar',                   role:'Chairman & Managing Director, Unilever Bangladesh',         photo:VIS_BASE+'1c67bf7753b8a30abe429c2e1f49d449.jfif', text:'Great facilities and a very conducive environment for study and research.' },
    { name:'Sami Ahmed',                     role:'Managing Director, Startup Bangladesh Limited',             photo:VIS_BASE+'34241c13825187308ccd872d00076129.jfif', text:'A very large and well-organized infrastructure. Congratulations to DIU for developing such a facility.' },
    { name:'Prof. Ir. Dr. Wan Khairunizam', role:'Director, University Malaysia Perlis',                      photo:VIS_BASE+'24c0d5db1ebc507306102a70a030efff.jpg',  text:'Excellent Library.' },
    { name:'Md. Shahin Alam Khan',           role:'Assistant Sales Manager, UniMed UniHealth Pharmaceuticals', photo:VIS_BASE+'b71a58de1909eccd7776c84d99357749.jfif', text:'I am highly pleased to see this library. It is organized and well-equipped with resources.' },
    { name:'Ashik Hasan',                    role:'Senior Manager HR, General Pharmaceuticals Ltd.',           photo:VIS_BASE+'90355e5b5e20739c1aecff2c9264cc50.jfif', text:'I am extremely delighted to visit such a rich, tidy, organized, and resourceful library. I would love to visit again and again!' },
    { name:'Dr. Abu Reza Md. Towfiqul Islam',role:'Associate Professor & Dean, Faculty of Life & Earth Sciences',photo:VIS_BASE+'afce8cff764c22c411892fc931a44ab5.jpg', text:'I am very happy to see the library. I suggest providing access to Scopus and Web of Science for quality research.' },
    { name:'Senem Güneysu',                  role:'Librarian, Istanbul Kültür University, Turkey',             photo:VIS_BASE+'8fa3ae2352764c2fefc5dd97cdf5b8d0.jpg',  text:'As a librarian from Turkey, to see such innovations and dedication in our profession is inspiring for me.' },
    { name:'Yasemin Baci',                   role:'Head of Department, Istanbul Kültür University Library',    photo:VIS_BASE+'00d06f3d1dcdfebfb4ff069067815f23.jpg',  text:'Thank you very much for everything. I look forward to our continued working friendship.' },
    { name:'Muhammad Mezbah-ul-Islam, PhD',  role:'Professor, Dept. of Information Science & Library Management',photo:VIS_BASE+'af0b3873114aa1a8c34db07e5d9f8364.png', text:'It\'s beyond my imagination. Hope for the best.' },
];

function renderVisitorComments(items) {
    const row = document.getElementById('visitorCommentsRow');
    if (!row) return;
    row.innerHTML = '';
    items.forEach(c => {
        const card = document.createElement('div');
        card.className = 'comment-card';
        const avatarInner = c.photo
            ? `<img class="comment-avatar-img" src="${c.photo}" alt="${c.name}" loading="lazy"
                    style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`
            : (c.emoji || '👤');
        card.innerHTML = `
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
                <div class="comment-avatar" style="overflow:hidden;">${avatarInner}</div>
                <div><span class="comment-name">${c.name}</span><span class="comment-role">${c.role}</span></div>
            </div>
            <div class="comment-text">"${c.text}"</div>
            <div style="display:flex;gap:2px;margin-top:8px;">${[1,2,3,4,5].map(()=>'<i class="fa-solid fa-star" style="color:#f59e0b;font-size:10px;"></i>').join('')}</div>`;
        const avatarImg = card.querySelector('.comment-avatar-img');
        if (avatarImg) avatarImg.onerror = function() { this.style.display = 'none'; };
        row.appendChild(card);
    });
}

function loadVisitorComments() {
    const cached = loadCache('visitor_comments');
    if (cached) renderVisitorComments(cached);

    db.collection('visitor_comments').orderBy('order').limit(50).get()
        .then(snap => {
            const items = snap.empty ? DEFAULT_COMMENTS : snap.docs.map(d => d.data());
            if (snap.empty) {
                const batch = db.batch();
                DEFAULT_COMMENTS.forEach((c,i) => batch.set(db.collection('visitor_comments').doc(`vc${i+1}`), {...c, order:i+1}));
                batch.commit().catch(()=>{});
            }
            saveCache('visitor_comments', items);
            renderVisitorComments(items);
        }).catch(() => { if (!cached) renderVisitorComments(DEFAULT_COMMENTS); });
}
loadVisitorComments();


// ── 9. ONBOARDING ──
document.addEventListener('DOMContentLoaded', () => {
    const onboardingOverlay = document.getElementById('onboardingOverlay');
    if (!localStorage.getItem('diuLibOnboarded') && onboardingOverlay) {
        onboardingOverlay.style.display = 'flex';
        let slide = 0;
        const totalSlides = 4;
        const slidesEl  = document.getElementById('onboardSlides');
        const dotsEl    = document.getElementById('onboardDots');
        const nextBtn   = document.getElementById('onboardNextBtn');
        const skipBtn   = document.getElementById('onboardSkipBtn');

        function goToSlide(n) {
            slide = Math.max(0, Math.min(n, totalSlides - 1));
            slidesEl.style.transform = `translateX(-${slide * 25}%)`;
            const dots = dotsEl.querySelectorAll('.ob-dot');
            dots.forEach((d, i) => { d.className = 'ob-dot' + (i === slide ? ' ob-dot-active' : ''); });
            nextBtn.textContent = slide === totalSlides - 1 ? 'Get Started 🚀' : 'Next →';
        }

        nextBtn.addEventListener('click', () => {
            if (slide < totalSlides - 1) { goToSlide(slide + 1); }
            else { finishOnboarding(); }
        });
        skipBtn.addEventListener('click', finishOnboarding);

        function finishOnboarding() {
            onboardingOverlay.style.display = 'none';
            localStorage.setItem('diuLibOnboarded', '1');
            // First-run only: surface the Library Policy right after onboarding
            // so every new install sees it once before using the app.
            window.pendingFirstRunTour = true;
            if (window.openLibraryPolicy) window.openLibraryPolicy();
        }
    }
});


// ── 10. PULL-TO-REFRESH ──
document.addEventListener('DOMContentLoaded', () => {
    const homeSection = document.getElementById('homeSection');
    const indicator   = document.getElementById('pullRefreshIndicator');
    const icon        = document.getElementById('pullRefreshIcon');
    let startY = 0, pulling = false, threshold = 65;

    if (homeSection && indicator) {
        homeSection.addEventListener('touchstart', e => { startY = e.touches[0].clientY; }, { passive: true });
        homeSection.addEventListener('touchmove', e => {
            if (homeSection.scrollTop > 0) return;
            const dy = e.touches[0].clientY - startY;
            if (dy > 0 && dy < threshold + 30) {
                const prog = Math.min(dy / threshold, 1);
                indicator.style.opacity = prog;
                indicator.style.display = 'flex';
                indicator.style.top = `${62 + dy * 0.25}px`;
                icon.style.transform = `rotate(${dy * 3}deg)`;
            }
            if (dy >= threshold) pulling = true;
        }, { passive: true });
        homeSection.addEventListener('touchend', () => {
            if (pulling) {
                icon.classList.add('fa-spin');
                indicator.style.opacity = '1';
                // Refresh all home data
                loadVisitorComments();
                loadNewArrivals();
                loadServicesTab();
                loadSearchResources();
                setTimeout(() => {
                    indicator.style.opacity = '0';
                    setTimeout(() => { indicator.style.display = 'none'; icon.classList.remove('fa-spin'); }, 300);
                }, 1200);
            } else {
                indicator.style.opacity = '0';
                indicator.style.display = 'none';
            }
            pulling = false; startY = 0;
        }, { passive: true });
    }
});


// ── 11. RECENT SEARCHES ──
function saveRecentSearch(query) {
    if (!query || query.length < 2) return;
    let arr = JSON.parse(localStorage.getItem('diuRecentSearches') || '[]');
    arr = [query, ...arr.filter(q => q !== query)].slice(0, 5);
    localStorage.setItem('diuRecentSearches', JSON.stringify(arr));
    renderRecentChips();
}
function clearRecentSearches() {
    localStorage.removeItem('diuRecentSearches');
    renderRecentChips();
}
function renderRecentChips() {
    const el = document.getElementById('recentSearchChips');
    if (!el) return;
    const arr = JSON.parse(localStorage.getItem('diuRecentSearches') || '[]');
    if (!arr.length) { el.style.display = 'none'; return; }
    el.style.display = 'block';
    el.innerHTML = `<div class="recent-chips-wrap">
        <span class="recent-chips-label">Recent</span>
        ${arr.map(q => `<div class="recent-chip" data-q="${escapeHtml(q)}"><i class="fa-solid fa-clock-rotate-left" style="font-size:10px;"></i> ${escapeHtml(q)}</div>`).join('')}
        <span class="recent-chip-clear" id="clearSearchesBtn">Clear</span>
    </div>`;
    el.querySelectorAll('.recent-chip').forEach(chip => {
        chip.addEventListener('click', () => {
            const searchInput = document.getElementById('searchInput');
            if (searchInput) {
                searchInput.value = chip.dataset.q;
                document.getElementById('executeSearch')?.click();
            }
        });
    });
    const clearBtn = document.getElementById('clearSearchesBtn');
    if (clearBtn) clearBtn.addEventListener('click', clearRecentSearches);
}
// Hook into search execution to save queries
document.addEventListener('DOMContentLoaded', () => {
    renderRecentChips();
    const execBtn = document.getElementById('executeSearch');
    if (execBtn) {
        const orig = execBtn.onclick;
        execBtn.addEventListener('click', () => {
            const q = document.getElementById('searchInput')?.value?.trim();
            if (q) saveRecentSearch(q);
        }, true); // capture phase — runs before the main handler
    }
});

// ═══════════════════════════════════════════════════
// ═══════════════════════════════════════════════════

// ── 1. LIBRARY HOURS LIVE STATUS ──
function renderLibraryHours() {
    const card = document.getElementById('libraryHoursCard');
    if (!card) return;
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Dhaka' }));
    const day = now.getDay(); // 0=Sun,1=Mon,2=Tue,3=Wed,4=Thu,5=Fri,6=Sat
    const t   = now.getHours() * 60 + now.getMinutes();
    const open = 8 * 60;
    const closeFri = 16 * 60;
    const closeReg = 20 * 60;
    const closeTime = day === 5 ? closeFri : closeReg;
    const isOpen = t >= open && t < closeTime;

    const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    const todayName = days[day];
    const hoursStr = day === 5 ? '8:00 AM – 4:00 PM (Today)' : '8:00 AM – 8:00 PM (Today)';

    if (isOpen) {
        const minsLeft = closeTime - t;
        const h = Math.floor(minsLeft / 60), m = minsLeft % 60;
        const remaining = h > 0 ? `Closes in ${h}h ${m}m` : `Closes in ${m}m`;
        card.className = 'lib-hours-card lib-hours-open';
        card.innerHTML = `<div class="lib-hours-dot"></div><span>Open Now</span><span style="font-size:12px;font-weight:600;color:#15803d;margin-left:4px;">${hoursStr}</span><span class="lib-hours-meta">${remaining}</span>`;
    } else {
        let nextMsg = '';
        if (t < open) {
            const m = open - t;
            nextMsg = `Opens in ${Math.floor(m/60)}h ${m%60}m`;
        } else {
            nextMsg = 'Opens tomorrow at 8:00 AM';
        }
        card.className = 'lib-hours-card lib-hours-close';
        card.innerHTML = `<div class="lib-hours-dot"></div><span>Closed</span><span style="font-size:12px;font-weight:600;color:#be123c;margin-left:4px;">${todayName}</span><span class="lib-hours-meta">${nextMsg}</span>`;
    }

    // Also update the About Library header status
    const aboutStatus = document.getElementById('aboutHoursStatus');
    if (aboutStatus) {
        aboutStatus.innerHTML = isOpen
            ? `<div style="width:7px;height:7px;background:#4ade80;border-radius:50%;animation:pulse-dot 1.8s infinite;"></div> Open Now`
            : `<div style="width:7px;height:7px;background:#f87171;border-radius:50%;"></div> Currently Closed`;
    }
}
renderLibraryHours();
setInterval(renderLibraryHours, 60000); // refresh every minute


// ── 2. NEW ARRIVALS (Firebase-managed) ──
const DEFAULT_NEW_ARRIVALS = [
    'efd6474574725033cee77e2f1a65bc24.jpg',
    '4bae1675dd73b542b088f60d7b34d363.jpg',
    '8dc323f4814e7929bea35447ae93476d.jpg',
    'a8ddfbaed4b5626f49a7c45a5ffe8d6b.jpeg',
    '76ffa462a9698657b37042626e6b8dc3.jpg',
    'fde7b35bfe8d03953ff7b153c7d6d62c.jpg',
    'e8c3cd058799afa907f40ecffffa06b7.jpeg',
    '810501756b3259e14b964fef657577d5.jpg',
    '9c6c4b9748ebb3531da5083cdddcba32.jpg',
    '96f4e32369805c561b76123a44e3be2f.jpg',
].map((f,i) => ({ id:`na${i+1}`, url:`https://library.daffodilvarsity.edu.bd/images/book/${f}`, order:i+1 }));

function renderNewArrivals(items) {
    const row = document.getElementById('newArrivalsRow');
    if (!row) return;
    row.innerHTML = '';
    items.sort((a,b)=>(a.order||99)-(b.order||99)).forEach(item => {
        const div = document.createElement('div');
        div.className = 'arrival-card';
        const img = document.createElement('img');
        img.src = item.url;
        img.alt = 'Book cover';
        img.loading = 'lazy';
        img.onerror = () => { img.style.display='none'; };
        img.addEventListener('click', () => openExternalUrl('http://opac.daffodilvarsity.edu.bd/'));
        div.appendChild(img);
        row.appendChild(div);
    });
}

function loadNewArrivals() {
    const cached = loadCache('new_arrivals');
    if (cached) renderNewArrivals(cached);

    db.collection('new_arrivals').orderBy('order').get()
        .then(snap => {
            if (!snap.empty) {
                const items = snap.docs.map(d => ({id:d.id,...d.data()}));
                saveCache('new_arrivals', items);
                renderNewArrivals(items);
            } else {
                renderNewArrivals(DEFAULT_NEW_ARRIVALS);
                saveCache('new_arrivals', DEFAULT_NEW_ARRIVALS);
                const batch = db.batch();
                DEFAULT_NEW_ARRIVALS.forEach(a => batch.set(db.collection('new_arrivals').doc(a.id),{url:a.url,order:a.order}));
                batch.commit().catch(()=>{});
            }
        }).catch(() => { if (!cached) renderNewArrivals(DEFAULT_NEW_ARRIVALS); });
}
loadNewArrivals();

const newArrivalsAll = document.getElementById('newArrivalsAll');
if (newArrivalsAll) newArrivalsAll.addEventListener('click', () => openExternalUrl('http://opac.daffodilvarsity.edu.bd/'));


// ── 3. ABOUT LIBRARY ──
document.addEventListener('DOMContentLoaded', () => {
    const openAboutBtn  = document.getElementById('openAboutLibraryBtn');
    const aboutOverlay  = document.getElementById('aboutLibraryOverlay');
    const closeAboutBtn = document.getElementById('closeAboutBtn');

    function openAbout() {
        if (aboutOverlay) { aboutOverlay.style.display = 'flex'; renderLibraryHours(); }
    }
    if (openAboutBtn) openAboutBtn.addEventListener('click', openAbout);
    if (closeAboutBtn) closeAboutBtn.addEventListener('click', () => aboutOverlay.style.display = 'none');
    if (aboutOverlay) aboutOverlay.addEventListener('click', e => { if (e.target === aboutOverlay) aboutOverlay.style.display = 'none'; });

    // ── WHAT'S NEW / CHANGELOG ──
    const whatsNewCard  = document.getElementById('whatsNewCard');
    const whatsNewOverlay = document.getElementById('whatsNewOverlay');
    const closeWhatsNewBtn = document.getElementById('closeWhatsNewBtn');
    const whatsNewList = document.getElementById('whatsNewList');

    function renderChangelogList(changelog) {
        if (!whatsNewList) return;
        if (!changelog || !changelog.length) {
            whatsNewList.innerHTML = `<div class="notice-empty"><i class="fa-solid fa-clock-rotate-left"></i><p>No update history yet.</p></div>`;
            return;
        }
        const sorted = [...changelog].sort((a, b) => (b.versionCode || 0) - (a.versionCode || 0));
        whatsNewList.innerHTML = sorted.map((entry, i) => `
            <div class="changelog-entry">
                <div class="changelog-entry-head">
                    <span class="changelog-entry-version">v${escapeHtml(entry.versionName || '')}</span>
                    ${i === 0 ? '<span class="changelog-entry-badge">LATEST</span>' : ''}
                </div>
                <div class="changelog-entry-date">${escapeHtml(entry.date || '')}</div>
                <div class="changelog-entry-notes">${escapeHtml(entry.notes || '')}</div>
            </div>`).join('');
    }

    function openWhatsNew() {
        if (!whatsNewOverlay) return;
        whatsNewOverlay.style.display = 'flex';
        const versionLabel = document.getElementById('whatsNewHeaderVersion');
        if (versionLabel) versionLabel.textContent = `Currently on v${CURRENT_APP_VERSION}`;
        db.collection('app_settings').doc('version').get().then(doc => {
            const changelog = doc.exists && Array.isArray(doc.data().changelog) ? doc.data().changelog : [];
            renderChangelogList(changelog);
        }).catch(() => renderChangelogList([]));
    }
    if (whatsNewCard) whatsNewCard.addEventListener('click', openWhatsNew);
    if (closeWhatsNewBtn) closeWhatsNewBtn.addEventListener('click', () => whatsNewOverlay.style.display = 'none');
    if (whatsNewOverlay) whatsNewOverlay.addEventListener('click', e => { if (e.target === whatsNewOverlay) whatsNewOverlay.style.display = 'none'; });

    // ── Library Policy ──
    const libraryPolicyCard    = document.getElementById('libraryPolicyCard');
    const libraryPolicyOverlay = document.getElementById('libraryPolicyOverlay');
    const closeLibraryPolicyBtn = document.getElementById('closeLibraryPolicyBtn');
    const viewFullPolicyBtn    = document.getElementById('viewFullPolicyBtn');

    function openLibraryPolicy() {
        if (libraryPolicyOverlay) libraryPolicyOverlay.style.display = 'flex';
    }
    window.openLibraryPolicy = openLibraryPolicy;

    if (libraryPolicyCard) libraryPolicyCard.addEventListener('click', openLibraryPolicy);
    if (closeLibraryPolicyBtn) closeLibraryPolicyBtn.addEventListener('click', () => {
        libraryPolicyOverlay.style.display = 'none';
        maybeStartFirstRunTour();
    });
    if (libraryPolicyOverlay) libraryPolicyOverlay.addEventListener('click', e => {
        if (e.target === libraryPolicyOverlay) {
            libraryPolicyOverlay.style.display = 'none';
            maybeStartFirstRunTour();
        }
    });
    if (viewFullPolicyBtn) viewFullPolicyBtn.addEventListener('click', () => openExternalUrl(viewFullPolicyBtn.dataset.href));

    function maybeStartFirstRunTour() {
        if (window.pendingFirstRunTour) {
            window.pendingFirstRunTour = false;
            if (window.startAppGuide) window.startAppGuide();
        }
    }

    const aboutVirtualTourBtn = document.getElementById('aboutVirtualTourBtn');
    const aboutLocationBtn    = document.getElementById('aboutLocationBtn');
    if (aboutVirtualTourBtn) aboutVirtualTourBtn.addEventListener('click', () => openExternalUrl('https://library.daffodilvarsity.edu.bd/virtual'));
    if (aboutLocationBtn)    aboutLocationBtn.addEventListener('click',    () => openExternalUrl('https://maps.app.goo.gl/nTWRdHB7pTvuFcCh7'));

    const aboutPolicyBtn    = document.getElementById('aboutPolicyBtn');
    const aboutOrganogramBtn = document.getElementById('aboutOrganogramBtn');
    if (aboutPolicyBtn)     aboutPolicyBtn.addEventListener('click',     () => openExternalUrl('https://library.daffodilvarsity.edu.bd/content/library-policy'));
    if (aboutOrganogramBtn) aboutOrganogramBtn.addEventListener('click', () => openExternalUrl('https://library.daffodilvarsity.edu.bd/content/organogram'));

    // ── 4. FREE RESOURCES ──
    const freeOverlay      = document.getElementById('freeResourcesOverlay');
    const closeFreeResBtn  = document.getElementById('closeFreeResourcesBtn');
    if (closeFreeResBtn) closeFreeResBtn.addEventListener('click', () => freeOverlay.style.display = 'none');
    if (freeOverlay)     freeOverlay.addEventListener('click', e => { if (e.target === freeOverlay) freeOverlay.style.display = 'none'; });

    const freeLinks = {
        frTextbooks:  'https://library.daffodilvarsity.edu.bd/content/free-textbooks',
        frThesis:     'https://library.daffodilvarsity.edu.bd/content/free-thesis',
        frAuthorGuide:'https://library.daffodilvarsity.edu.bd/content/author\'s-guide',
        frCitation:   'https://library.daffodilvarsity.edu.bd/content/citation-styles',
        frDataSearch: 'https://datasetsearch.research.google.com/',
        frForum:      'https://forum.daffodilvarsity.edu.bd/',
        frVoiceLib:   'https://library.daffodilvarsity.edu.bd/resource/voice-library',
        frEjms:       'https://ejms.daffodilvarsity.edu.bd/',
    };
    Object.entries(freeLinks).forEach(([id, url]) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', () => openExternalUrl(url));
    });
    // expose so search resources can open it
    window.openFreeResources = () => { if (freeOverlay) freeOverlay.style.display = 'flex'; };

    // ── 5. PUSH NOTIFICATIONS (FCM) ──
    try {
        if (typeof firebase !== 'undefined' && firebase.messaging && firebase.messaging.isSupported()) {
            const messaging = firebase.messaging();
// ⚠️  PLAY STORE BLOCKER — Replace with your real VAPID key from
//    Firebase Console → Project Settings → Cloud Messaging → Web Push certificates
            const FCM_KEY = 'BLBe2c2G_placeholder_vapid_key_replace_with_real_one';

            Notification.requestPermission().then(permission => {
                if (permission === 'granted') {
                    messaging.getToken({ vapidKey: FCM_KEY }).then(token => {
                        if (token) {
                            db.collection('fcm_tokens').doc(token).set({
                                token, platform: 'android-capacitor',
                                createdAt: firebase.firestore.FieldValue.serverTimestamp()
                            });
                        }
                    }).catch(() => {});

                    messaging.onMessage(payload => {
                        const title = payload.notification?.title || 'DIU Library';
                        const body  = payload.notification?.body  || '';
                        showToast(`🔔 ${title}: ${body}`, 'info');
                        // Refresh notice list if open
                        const openNoticeBtn = document.getElementById('openNoticeBtn');
                        if (openNoticeBtn && document.getElementById('userNoticeOverlay')?.style.display === 'flex') {
                            openNoticeBtn.click();
                        }
                    });
                }
            }).catch(() => {});
        }
    } catch (e) { /* FCM not supported in this environment */ }

});


// ═══════════════════════════════════════════════════
// SERVICES TAB — Firebase CRUD
// ==========================================
const DEFAULT_SERVICES_TAB = [
    { id:'st1', title:'Book Renew',            desc:'Extend your borrowed materials',               icon:'fa-solid fa-arrows-rotate',      section:'INTERACTIVE TOOLS',    link:'#book-renew',    order:1 },
    { id:'st2', title:'Internship Portal',     desc:'DSpace submission & plagiarism guidelines',    icon:'fa-solid fa-briefcase',           section:'INTERACTIVE TOOLS',    link:'#dspace',        order:2 },
    { id:'stR', title:'DIU Repository',        desc:'Search 15,000+ theses, journals & articles',  icon:'fa-solid fa-building-columns',    section:'INTERACTIVE TOOLS',    link:'#repository',    order:3 },
    { id:'st4', title:'Turnitin Manual',       desc:'Plagiarism checking guidelines',               icon:'fa-solid fa-shield-halved',       section:'PREMIUM PLATFORMS',    link:'#turnitin',      order:4 },
    { id:'st5', title:'Reference Management', desc:'Mendeley — citations & bibliography',          icon:'fa-solid fa-quote-right',         section:'ADDITIONAL RESOURCES', link:'#reference',     order:5 },
    { id:'st6', title:'Literacy Classes',      desc:'Information literacy training',                icon:'fa-solid fa-chalkboard-user',     section:'ADDITIONAL RESOURCES', link:'#literacy',      order:6 },
    { id:'st7', title:'DIU Business in a Box', desc:'Document templates & business tools',          icon:'fa-solid fa-box-open',            section:'ADDITIONAL RESOURCES', link:'#bizbox',        order:7 },
];

const DEFAULT_SEARCH_RESOURCES = [
    { id:'sr1', label:'Database A-Z',            icon:'fa-solid fa-server',            link:'openDatabase', order:1 },
    { id:'sr2', label:'Institutional Repository', icon:'fa-solid fa-building-columns', link:'http://dspace.daffodilvarsity.edu.bd:8080/', order:2 },
    { id:'sr3', label:'E-Newspaper',             icon:'fa-regular fa-newspaper',       link:'https://www.24livenewspaper.com/bangla-newspaper', order:3 },
    { id:'sr4', label:'Remote Access',           icon:'fa-solid fa-wifi',              link:'openRemoteAccess', order:4 },
    { id:'sr5', label:'e Resources',             icon:'fa-solid fa-book-open',         link:'openEResources', order:5 },
    { id:'sr6', label:'Branding & Promotion',    icon:'fa-solid fa-bullhorn',          link:'openBranding', order:6 },
    { id:'sr7', label:'Free Resources',          icon:'fa-solid fa-gift',              link:'openFreeResources', order:7 },
];

let servicesTabData = [];
let searchResourcesData = [];

// ── Action key → overlay/function lookup ──
const OVERLAY_MAP = {
    '#book-renew': 'bookRenewOverlay',
    '#literacy':   'literacyOverlay',
    '#quillbot':   'quillbotOverlay',
    '#turnitin':   'turnitinOverlay',
    '#reference':  'referenceOverlay',
    '#dspace':     'dspaceOverlay',
    '#bizbox':     'bizboxOverlay',
    '#repository': '__repository__',
};

function handleServiceAction(link, title) {
    const t = (title || '').toLowerCase();
    if (!link || link === '#') { showToast(title + ' — coming soon!', 'info'); return; }
    if (link === '#repository' || OVERLAY_MAP[link] === '__repository__') { window.openRepositoryOverlay?.(); return; }
    if (OVERLAY_MAP[link]) { const el = document.getElementById(OVERLAY_MAP[link]); if (el) el.style.display = 'flex'; return; }
    if (link === '#profile') { navigateToProfile(); return; }
    if (t.includes('renew')) { const el = document.getElementById('bookRenewOverlay'); if (el) el.style.display = 'flex'; return; }
    openExternalUrl(link);
}

// ── Render Services Tab ──
function renderServicesTab() {
    const container = document.getElementById('servicesSectionContainer');
    if (!container) return;
    const sorted = [...servicesTabData].sort((a,b) => (a.order||99)-(b.order||99));
    const groups = {};
    sorted.forEach(s => { if (!groups[s.section]) groups[s.section] = []; groups[s.section].push(s); });
    if (Object.keys(groups).length === 0) {
        container.innerHTML = '<p style="text-align:center;color:#94a3b8;padding:30px 0;font-size:13px;">No services added yet.</p>'; return;
    }
    let html = '';
    Object.entries(groups).forEach(([section, items]) => {
        html += `<p class="modern-services-label">${escapeHtml(section)}</p>`;
        items.forEach(s => {
            html += `<div class="modern-service-card" data-svc-link="${escapeHtml(s.link)}" data-svc-title="${escapeHtml(s.title)}">
                <div class="modern-icon"><i class="${escapeHtml(s.icon)}"></i></div>
                <div class="modern-text"><h3>${escapeHtml(s.title)}</h3><p>${escapeHtml(s.desc)}</p></div>
                <i class="fa-solid fa-chevron-right arrow-icon"></i>
            </div>`;
        });
    });
    container.innerHTML = html;
    container.querySelectorAll('.modern-service-card').forEach(card => {
        card.addEventListener('click', () => handleServiceAction(card.dataset.svcLink, card.dataset.svcTitle));
    });
}

// ── Render Search Resources ──
function renderSearchResources() {
    const sorted = [...searchResourcesData].sort((a,b) => (a.order||99)-(b.order||99));
    renderHomeResourcesSlider(sorted);
}

const RES_ICON_MAP = { openDatabase: 'fa-solid fa-layer-group', openBranding: 'fa-solid fa-photo-film', openRemoteAccess: 'fa-solid fa-wifi', openEResources: 'fa-solid fa-book-open', openFreeResources: 'fa-solid fa-gift' };

function resourceClickAction(link) {
    if (link === 'openDatabase')       openDatabaseBrowser();
    else if (link === 'openBranding')       openBrandingOverlay();
    else if (link === 'openRemoteAccess')   { const o=document.getElementById('remoteAccessOverlay'); if(o) o.style.display='flex'; }
    else if (link === 'openEResources')     { const o=document.getElementById('eResourcesOverlay'); if(o){ o.style.display='flex'; renderEResources(''); } }
    else if (link === 'openFreeResources')  { if(window.openFreeResources) window.openFreeResources(); }
    else if (link) openExternalUrl(link);
}

let homeResourcesRemaining = [];

function renderHomeResourcesSlider(sorted) {
    const row = document.getElementById('homeResourcesRow');
    if (!row) return;
    const shown = sorted.slice(0, 5);
    homeResourcesRemaining = sorted.slice(5);
    const seeAllBtn = document.getElementById('homeResourcesAll');
    if (seeAllBtn) seeAllBtn.style.display = homeResourcesRemaining.length ? 'inline' : 'none';
    if (!shown.length) { row.innerHTML = ''; return; }
    row.innerHTML = shown.map(item => `
        <div class="res-slide-card" data-link="${escapeHtml(item.link || '')}">
            <div class="res-slide-icon"><i class="${escapeHtml(item.icon)}"></i></div>
            <div class="res-slide-label">${escapeHtml(item.label)}</div>
        </div>`).join('');
    row.querySelectorAll('.res-slide-card').forEach(card => {
        card.addEventListener('click', () => resourceClickAction(card.dataset.link));
    });
}

function renderMoreResourcesList() {
    const list = document.getElementById('moreResourcesList');
    if (!list) return;
    if (!homeResourcesRemaining.length) {
        list.innerHTML = `<p style="text-align:center;color:#94a3b8;font-size:12px;padding:20px 0;">That's the full list — nothing more to show.</p>`;
        return;
    }
    list.innerHTML = homeResourcesRemaining.map(item => `
        <div class="more-res-row" data-link="${escapeHtml(item.link || '')}" style="display:flex;align-items:center;gap:12px;background:white;border-radius:12px;padding:12px 14px;margin-bottom:10px;border:1px solid #f0f4f8;cursor:pointer;">
            <div style="width:34px;height:34px;background:#eff6ff;border-radius:9px;display:flex;align-items:center;justify-content:center;flex-shrink:0;"><i class="${escapeHtml(item.icon)}" style="color:#1d4ed8;font-size:13px;"></i></div>
            <span style="font-size:13px;font-weight:700;color:#1e293b;flex:1;">${escapeHtml(item.label)}</span>
            <i class="fa-solid fa-chevron-right" style="color:#cbd5e1;font-size:11px;"></i>
        </div>`).join('');
    list.querySelectorAll('.more-res-row').forEach(rowEl => {
        rowEl.addEventListener('click', () => {
            const overlay = document.getElementById('moreResourcesOverlay');
            if (overlay) overlay.style.display = 'none';
            resourceClickAction(rowEl.dataset.link);
        });
    });
}

const homeResourcesAll = document.getElementById('homeResourcesAll');
if (homeResourcesAll) homeResourcesAll.addEventListener('click', () => {
    renderMoreResourcesList();
    const overlay = document.getElementById('moreResourcesOverlay');
    if (overlay) overlay.style.display = 'flex';
});

const moreResourcesOverlay    = document.getElementById('moreResourcesOverlay');
const closeMoreResourcesBtn   = document.getElementById('closeMoreResourcesBtn');
if (closeMoreResourcesBtn) closeMoreResourcesBtn.addEventListener('click', () => moreResourcesOverlay.style.display = 'none');
if (moreResourcesOverlay) moreResourcesOverlay.addEventListener('click', e => { if (e.target === moreResourcesOverlay) moreResourcesOverlay.style.display = 'none'; });

// ── App Guide: spotlight tour ──
const TOUR_STEPS = [
    { tab: 'home', sel: '.logo-area', title: 'Welcome to DIU Library', desc: 'This is your library, right in your pocket — 50,000+ books, 60+ databases, and everything else the library offers. Let\'s walk through it, one icon at a time.' },
    { tab: 'home', sel: '#darkModeToggle', title: 'Dark Mode', desc: 'Tap the moon anytime to switch the whole app between light and dark.' },
    { tab: 'home', sel: '#openQuickContactBtn', title: 'Quick Contacts', desc: 'Need a real person? This opens direct contact info for the library — not a search, just who to actually call or email.' },
    { tab: 'home', sel: '#openNoticeBtn', title: 'Notices', desc: 'Library announcements land here. The red number is how many you haven\'t read yet.' },
    { tab: 'home', sel: '#cartIconBtn', title: 'My Book Cart', desc: 'A personal shortlist of books you\'re interested in — it doesn\'t check anything out. That still happens at the Circulation Desk with your DIU ID.' },
    { tab: 'home', sel: '#dynamicAppServices', title: 'Quick Access', desc: 'Six shortcuts to the most-used tools: Catalog, E-Library, DSpace, Koha, Site Search, and EJMS — each jumps straight to where it needs to go.' },
    { tab: 'home', sel: '#homeResourcesRow', title: 'Library Resources', desc: 'More resources than fit on one row — Database A-Z, Institutional Repository, Remote Access and more. Tap "See all" for the rest.' },
    { tab: 'search', sel: '#searchInput', title: 'Search', desc: 'Look up any book by title, author, or keyword.', policy: 'Finding a book here doesn\'t make it yours yet — checkout needs your DIU ID at the desk. Students can borrow 4 books for 10 days; late returns cost Tk 25/day.' },
    { tab: 'services', sel: '#servicesSectionContainer', title: 'Services', desc: 'Day-to-day tools live here, including Book Renewal.', policy: 'One renewal is allowed per book, for a full loan period — as long as no one else has it on hold.' },
    { tab: 'library', sel: '#librarianSection', title: 'Staff Directory', desc: 'Real contact cards for every librarian, pulled live from the library\'s own staff page.' },
    { tab: 'profile', sel: '#libraryPolicyCard', title: 'Library Policy', desc: 'Everything from this tour, plus the full rulebook — fines, hours, conduct — is saved here whenever you need to check something.' },
    { tab: 'profile', sel: '#appGuideCard', title: 'You\'re all set', desc: 'Lost later? This tour is always one tap away, right here.' },
];

const appGuideOverlay  = document.getElementById('appGuideOverlay');
const tourHighlight    = document.getElementById('tourHighlight');
const tourCaption      = document.getElementById('tourCaption');
const tourStepCounter  = document.getElementById('tourStepCounter');
const tourTitle        = document.getElementById('tourTitle');
const tourDesc         = document.getElementById('tourDesc');
const tourPolicy       = document.getElementById('tourPolicy');
const tourBackBtn      = document.getElementById('tourBackBtn');
const tourNextBtn      = document.getElementById('tourNextBtn');
const tourSkipBtn      = document.getElementById('tourSkipBtn');
const appGuideCard     = document.getElementById('appGuideCard');

let tourStepIndex = 0;
window.addEventListener('resize', () => {
    if (appGuideOverlay && appGuideOverlay.style.display !== 'none') positionTourStep();
});

function positionTourStep() {
    const step = TOUR_STEPS[tourStepIndex];
    const el = step && document.querySelector(step.sel);
    if (!el) { nextTourStep(); return; } // target missing — skip rather than break the tour
    const r = el.getBoundingClientRect();
    const pad = 8;
    tourHighlight.style.top    = (r.top - pad) + 'px';
    tourHighlight.style.left   = (r.left - pad) + 'px';
    tourHighlight.style.width  = (r.width + pad * 2) + 'px';
    tourHighlight.style.height = (r.height + pad * 2) + 'px';

    // Caption goes below the target if there's room, else above.
    const captionH = tourCaption.offsetHeight || 180;
    const spaceBelow = window.innerHeight - r.bottom;
    let top = (spaceBelow > captionH + 24) ? r.bottom + pad + 10 : r.top - pad - captionH - 10;
    top = Math.max(12, Math.min(top, window.innerHeight - captionH - 12));
    let left = Math.max(16, Math.min(r.left, window.innerWidth - tourCaption.offsetWidth - 16));
    tourCaption.style.top  = top + 'px';
    tourCaption.style.left = left + 'px';
}

function renderTourStep() {
    const step = TOUR_STEPS[tourStepIndex];
    if (!step) { endAppGuide(); return; }

    // Close the search overlay if we're leaving it; open it if this step needs it.
    const searchOv = document.getElementById('searchOverlay');
    const onSearch = searchOv && searchOv.classList.contains('show');
    if (step.tab === 'search' && !onSearch) {
        document.querySelector('.nav-item[data-target="search"]')?.click();
    } else if (step.tab !== 'search' && onSearch) {
        document.getElementById('closeSearch')?.click();
    }
    if (step.tab !== 'search') {
        const nav = document.querySelector(`.nav-item[data-target="${step.tab}"]`);
        if (nav && !nav.classList.contains('active')) nav.click();
    }

    tourStepCounter.textContent = `STEP ${tourStepIndex + 1} OF ${TOUR_STEPS.length}`;
    tourTitle.textContent = step.title;
    tourDesc.textContent = step.desc;
    if (step.policy) { tourPolicy.textContent = step.policy; tourPolicy.style.display = 'block'; }
    else { tourPolicy.style.display = 'none'; }
    tourBackBtn.style.visibility = tourStepIndex === 0 ? 'hidden' : 'visible';
    tourNextBtn.textContent = tourStepIndex === TOUR_STEPS.length - 1 ? 'Finish' : 'Next';

    // Let the tab switch / overlay open settle before measuring positions.
    requestAnimationFrame(() => requestAnimationFrame(positionTourStep));
}

function startAppGuide() {
    tourStepIndex = 0;
    appGuideOverlay.style.display = 'block';
    renderTourStep();
}

function endAppGuide() {
    appGuideOverlay.style.display = 'none';
    localStorage.setItem('diuAppGuideSeen', '1');
    if (window.pendingNoticePopup) {
        window.pendingNoticePopup = false;
        setTimeout(() => {
            const popupBox = document.getElementById('userNoticeOverlay');
            if (popupBox) popupBox.classList.add('show-modal');
            sessionStorage.setItem('popupShownThisSession', 'true');
        }, 400);
    }
}

function nextTourStep() {
    if (tourStepIndex >= TOUR_STEPS.length - 1) { endAppGuide(); return; }
    tourStepIndex++;
    renderTourStep();
}
function prevTourStep() {
    if (tourStepIndex === 0) return;
    tourStepIndex--;
    renderTourStep();
}

window.startAppGuide = startAppGuide;
window.endAppGuide = endAppGuide;

if (appGuideCard) appGuideCard.addEventListener('click', startAppGuide);
if (tourNextBtn) tourNextBtn.addEventListener('click', nextTourStep);
if (tourBackBtn) tourBackBtn.addEventListener('click', prevTourStep);
if (tourSkipBtn) tourSkipBtn.addEventListener('click', endAppGuide);

// ── Load from Firebase ──
function loadServicesTab() {
    const cached = loadCache('services_tab');
    if (cached) { servicesTabData = cached; renderServicesTab(); }

    db.collection('services_tab').orderBy('order').get()
        .then(snap => {
            if (!snap.empty) { servicesTabData = snap.docs.map(d => ({id:d.id,...d.data()})); }
            else {
                servicesTabData = [...DEFAULT_SERVICES_TAB];
                const batch = db.batch();
                DEFAULT_SERVICES_TAB.forEach(s => batch.set(db.collection('services_tab').doc(s.id),{title:s.title,desc:s.desc,icon:s.icon,section:s.section,link:s.link,order:s.order}));
                batch.commit();
            }
            saveCache('services_tab', servicesTabData);
        }).catch(() => { if (!cached) servicesTabData = [...DEFAULT_SERVICES_TAB]; })
        .finally(() => { renderServicesTab(); renderAdminSvcList(); });
}

function loadSearchResources() {
    const cached = loadCache('search_resources');
    if (cached) { searchResourcesData = cached; renderSearchResources(); }

    db.collection('search_resources').orderBy('order').get()
        .then(snap => {
            if (!snap.empty) { searchResourcesData = snap.docs.map(d => ({id:d.id,...d.data()})); }
            else {
                searchResourcesData = [...DEFAULT_SEARCH_RESOURCES];
                const batch = db.batch();
                DEFAULT_SEARCH_RESOURCES.forEach(s => batch.set(db.collection('search_resources').doc(s.id),{label:s.label,icon:s.icon,link:s.link,order:s.order}));
                batch.commit();
            }
            saveCache('search_resources', searchResourcesData);
        }).catch(() => { if (!cached) searchResourcesData = [...DEFAULT_SEARCH_RESOURCES]; })
        .finally(() => { renderSearchResources(); renderAdminSrList(); });
}

// ── Admin: Services Tab list ──
function renderAdminSvcList() {
    const list = document.getElementById('adminSvcSectionList');
    if (!list) return;
    const sorted = [...servicesTabData].sort((a,b) => (a.order||99)-(b.order||99));
    if (!sorted.length) { list.innerHTML='<p style="color:#888;font-size:13px;">No services yet.</p>'; return; }
    list.innerHTML='';
    sorted.forEach(s => {
        const row = document.createElement('div');
        row.style.cssText='display:flex;align-items:center;gap:8px;background:#f8f9fa;padding:10px 12px;border-radius:10px;border:1px solid #eee;';
        row.innerHTML=`
            <i class="${escapeHtml(s.icon)}" style="color:#7c3aed;font-size:16px;flex-shrink:0;"></i>
            <div style="flex:1;min-width:0;">
                <div style="font-size:12px;color:#888;">${escapeHtml(s.section)}</div>
                <div style="font-size:13px;font-weight:700;color:#333;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(s.title)}</div>
            </div>
            <button class="svc-edit-b" style="background:#ede9fe;color:#7c3aed;border:none;padding:7px 10px;border-radius:7px;font-size:12px;cursor:pointer;"><i class="fa-solid fa-pen"></i></button>
            <button class="svc-del-b"  style="background:#fff1f0;color:#ef4444;border:none;padding:7px 10px;border-radius:7px;font-size:12px;cursor:pointer;"><i class="fa-solid fa-trash-can"></i></button>`;
        row.querySelector('.svc-edit-b').addEventListener('click', () => openSvcEdit(s.id));
        row.querySelector('.svc-del-b').addEventListener('click', () => showConfirm(`Delete "${s.title}"?`, () => {
            db.collection('services_tab').doc(s.id).delete().then(() => { servicesTabData=servicesTabData.filter(x=>x.id!==s.id); renderServicesTab(); renderAdminSvcList(); showToast(`${s.title} deleted`,'info'); });
        }));
        list.appendChild(row);
    });
}

// ── Admin: Search Resources list ──
function renderAdminSrList() {
    const list = document.getElementById('adminSrList');
    if (!list) return;
    const sorted = [...searchResourcesData].sort((a,b)=>(a.order||99)-(b.order||99));
    if (!sorted.length) { list.innerHTML='<p style="color:#888;font-size:13px;">No resources yet.</p>'; return; }
    list.innerHTML='';
    sorted.forEach(s => {
        const row = document.createElement('div');
        row.style.cssText='display:flex;align-items:center;gap:8px;background:#f8f9fa;padding:10px 12px;border-radius:10px;border:1px solid #eee;';
        row.innerHTML=`
            <i class="${escapeHtml(s.icon)}" style="color:#0891b2;font-size:15px;flex-shrink:0;"></i>
            <div style="flex:1;min-width:0;font-size:13px;font-weight:700;color:#333;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(s.label)}</div>
            <button class="sr-edit-b" style="background:#e0f2fe;color:#0891b2;border:none;padding:7px 10px;border-radius:7px;font-size:12px;cursor:pointer;"><i class="fa-solid fa-pen"></i></button>
            <button class="sr-del-b"  style="background:#fff1f0;color:#ef4444;border:none;padding:7px 10px;border-radius:7px;font-size:12px;cursor:pointer;"><i class="fa-solid fa-trash-can"></i></button>`;
        row.querySelector('.sr-edit-b').addEventListener('click', () => openSrEdit(s.id));
        row.querySelector('.sr-del-b').addEventListener('click', () => showConfirm(`Delete "${s.label}"?`, () => {
            db.collection('search_resources').doc(s.id).delete().then(() => { searchResourcesData=searchResourcesData.filter(x=>x.id!==s.id); renderSearchResources(); renderAdminSrList(); showToast(`${s.label} deleted`,'info'); });
        }));
        list.appendChild(row);
    });
}

// ── Add Handlers ──
const addSvcSectionBtn = document.getElementById('addSvcSectionBtn');
if (addSvcSectionBtn) addSvcSectionBtn.addEventListener('click', () => {
    const title = document.getElementById('svcSectionTitle').value.trim();
    const desc  = document.getElementById('svcSectionDesc').value.trim();
    const icon  = document.getElementById('svcSectionIcon').value.trim() || 'fa-solid fa-star';
    const link  = document.getElementById('svcSectionAction').value.trim();
    const section = document.getElementById('svcSectionCategory').value.trim() || 'ADDITIONAL RESOURCES';
    if (!title) { showToast('Title required','warning'); return; }
    const maxOrder = servicesTabData.length ? Math.max(...servicesTabData.map(s=>s.order||0))+1 : 1;
    const newItem = {title,desc,icon,section,link,order:maxOrder};
    db.collection('services_tab').add(newItem).then(ref => {
        servicesTabData.push({id:ref.id,...newItem});
        ['svcSectionTitle','svcSectionDesc','svcSectionIcon','svcSectionAction','svcSectionCategory'].forEach(id => document.getElementById(id).value='');
        renderServicesTab(); renderAdminSvcList(); showToast(`${title} added!`,'success');
    }).catch(() => showToast('Error adding service','error'));
});

const addSrBtn = document.getElementById('addSrBtn');
if (addSrBtn) addSrBtn.addEventListener('click', () => {
    const label = document.getElementById('srLabel').value.trim();
    const icon  = document.getElementById('srIcon').value.trim() || 'fa-solid fa-link';
    const link  = document.getElementById('srAction').value.trim();
    if (!label) { showToast('Label required','warning'); return; }
    const maxOrder = searchResourcesData.length ? Math.max(...searchResourcesData.map(s=>s.order||0))+1 : 1;
    const newItem = {label,icon,link,order:maxOrder};
    db.collection('search_resources').add(newItem).then(ref => {
        searchResourcesData.push({id:ref.id,...newItem});
        ['srLabel','srIcon','srAction'].forEach(id => document.getElementById(id).value='');
        renderSearchResources(); renderAdminSrList(); showToast(`${label} added!`,'success');
    }).catch(() => showToast('Error adding resource','error'));
});

// ── Edit Modals ──
function openSvcEdit(id) {
    const s = servicesTabData.find(x=>x.id===id); if (!s) return;
    document.getElementById('editSvcId').value       = id;
    document.getElementById('editSvcTitle').value    = s.title;
    document.getElementById('editSvcDesc').value     = s.desc || '';
    document.getElementById('editSvcIcon').value     = s.icon;
    document.getElementById('editSvcAction').value   = s.link;
    document.getElementById('editSvcCategory').value = s.section;
    document.getElementById('svcEditModal').style.display = 'flex';
}
function openSrEdit(id) {
    const s = searchResourcesData.find(x=>x.id===id); if (!s) return;
    document.getElementById('editSrId').value     = id;
    document.getElementById('editSrLabel').value  = s.label;
    document.getElementById('editSrIcon').value   = s.icon;
    document.getElementById('editSrAction').value = s.link;
    document.getElementById('srEditModal').style.display = 'flex';
}
const closeSvcEdit = () => document.getElementById('svcEditModal').style.display='none';
const closeSrEdit  = () => document.getElementById('srEditModal').style.display='none';
document.getElementById('closeSvcEditBtn').addEventListener('click', closeSvcEdit);
document.getElementById('cancelSvcEditBtn').addEventListener('click', closeSvcEdit);
document.getElementById('svcEditModal').addEventListener('click', e => { if(e.target===document.getElementById('svcEditModal')) closeSvcEdit(); });
document.getElementById('closeSrEditBtn').addEventListener('click', closeSrEdit);
document.getElementById('cancelSrEditBtn').addEventListener('click', closeSrEdit);
document.getElementById('srEditModal').addEventListener('click', e => { if(e.target===document.getElementById('srEditModal')) closeSrEdit(); });

document.getElementById('saveSvcEditBtn').addEventListener('click', () => {
    const id     = document.getElementById('editSvcId').value;
    const title  = document.getElementById('editSvcTitle').value.trim();
    const desc   = document.getElementById('editSvcDesc').value.trim();
    const icon   = document.getElementById('editSvcIcon').value.trim();
    const link   = document.getElementById('editSvcAction').value.trim();
    const section= document.getElementById('editSvcCategory').value.trim();
    if (!title) { showToast('Title required','warning'); return; }
    db.collection('services_tab').doc(id).update({title,desc,icon,link,section}).then(() => {
        const idx = servicesTabData.findIndex(x=>x.id===id);
        if (idx>-1) servicesTabData[idx]={...servicesTabData[idx],title,desc,icon,link,section};
        renderServicesTab(); renderAdminSvcList(); closeSvcEdit(); showToast('Service updated!','success');
    }).catch(() => showToast('Error saving','error'));
});

document.getElementById('saveSrEditBtn').addEventListener('click', () => {
    const id    = document.getElementById('editSrId').value;
    const label = document.getElementById('editSrLabel').value.trim();
    const icon  = document.getElementById('editSrIcon').value.trim();
    const link  = document.getElementById('editSrAction').value.trim();
    if (!label) { showToast('Label required','warning'); return; }
    db.collection('search_resources').doc(id).update({label,icon,link}).then(() => {
        const idx = searchResourcesData.findIndex(x=>x.id===id);
        if (idx>-1) searchResourcesData[idx]={...searchResourcesData[idx],label,icon,link};
        renderSearchResources(); renderAdminSrList(); closeSrEdit(); showToast('Resource updated!','success');
    }).catch(() => showToast('Error saving','error'));
});

loadServicesTab();
loadSearchResources();

// ==========================================
// QUICK CONTACTS — Firebase CRUD
// ==========================================
const DEFAULT_QUICK_CONTACTS = [
    { id: 'qc1', category: 'General',                          label: 'Telephone',            value: '+88022244418 (33-34)',              type: 'phone', order: 1 },
    { id: 'qc2', category: 'General',                          label: 'Circulation Desk (Ext.)', value: '65267',                         type: 'ext',   order: 2 },
    { id: 'qc3', category: 'Head of The Library',              label: 'Email',                value: 'librarian@daffodilvarsity.edu.bd',  type: 'email', order: 3 },
    { id: 'qc4', category: 'Head of The Library',              label: 'Telephone',            value: '+88022244418 (33-34)',              type: 'phone', order: 4 },
    { id: 'qc5', category: 'Head of The Library',              label: 'Ext.',                 value: '65266',                            type: 'ext',   order: 5 },
    { id: 'qc6', category: 'Turnitin Access',                  label: 'Email',                value: 'library2@daffodilvarsity.edu.bd',   type: 'email', order: 6 },
    { id: 'qc7', category: 'Membership (Library & E-library)', label: 'Email',                value: 'library12@daffodilvarsity.edu.bd',  type: 'email', order: 7 },
];

let quickContacts = [];

const QC_ICONS = { phone: 'fa-phone', email: 'fa-envelope', ext: 'fa-hashtag' };
const QC_COLORS = { phone: '#16a34a', email: '#0891b2', ext: '#7c3aed' };
const QC_PREFIX = { phone: 'tel:', email: 'mailto:', ext: '' };
const CAT_COLORS = ['#004d99','#0891b2','#7c3aed','#c84b00','#16a34a'];

function renderQuickContacts() {
    const container = document.getElementById('quickContactList');
    if (!container) return;
    if (quickContacts.length === 0) {
        container.innerHTML = `<div style="text-align:center;padding:40px 20px;color:#94a3b8;"><i class="fa-solid fa-headset" style="font-size:40px;display:block;margin-bottom:12px;opacity:0.3;"></i>No contacts yet</div>`;
        return;
    }

    // Group by category
    const groups = {};
    [...quickContacts].sort((a,b) => (a.order||99)-(b.order||99)).forEach(c => {
        if (!groups[c.category]) groups[c.category] = [];
        groups[c.category].push(c);
    });

    let html = '';
    const cats = Object.keys(groups);
    cats.forEach((cat, ci) => {
        const col = CAT_COLORS[ci % CAT_COLORS.length];
        html += `<div style="background:white;border-radius:16px;margin-bottom:12px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,0.06);border:1px solid #f0f4f8;">
            <div style="background:${col};padding:12px 16px;display:flex;align-items:center;gap:8px;">
                <i class="fa-solid fa-circle-dot" style="color:rgba(255,255,255,0.7);font-size:10px;"></i>
                <span style="font-weight:700;font-size:13px;color:white;">${cat}</span>
            </div>`;
        groups[cat].forEach(c => {
            const iconColor = QC_COLORS[c.type] || '#334155';
            const iconClass = QC_ICONS[c.type] || 'fa-circle';
            const href = QC_PREFIX[c.type] ? `${QC_PREFIX[c.type]}${c.value}` : null;
            html += `<div style="padding:12px 16px;display:flex;align-items:center;gap:12px;border-bottom:1px solid #f8fafc;${href ? 'cursor:pointer;' : ''}" ${href ? `data-href="${escapeHtml(href)}"` : ''}>
                <div style="width:34px;height:34px;background:${iconColor}15;border-radius:9px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                    <i class="fa-solid ${iconClass}" style="color:${iconColor};font-size:13px;"></i>
                </div>
                <div style="flex:1;min-width:0;">
                    <div style="font-size:11px;color:#94a3b8;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">${c.label}</div>
                    <div style="font-size:13px;font-weight:700;color:${href ? iconColor : '#1e293b'};margin-top:2px;">${c.value}</div>
                </div>
                ${href ? `<i class="fa-solid fa-chevron-right" style="color:#cbd5e1;font-size:11px;flex-shrink:0;"></i>` : ''}
            </div>`;
        });
        html += `</div>`;
    });
    container.innerHTML = html;
    container.querySelectorAll('[data-href]').forEach(el => {
        el.addEventListener('click', () => openExternalUrl(el.dataset.href));
    });
}

function renderAdminQcList() {
    const list = document.getElementById('adminQcList');
    if (!list) return;
    const sorted = [...quickContacts].sort((a,b) => (a.order||99)-(b.order||99));
    if (sorted.length === 0) { list.innerHTML = '<p style="color:#888;font-size:13px;">No contacts yet.</p>'; return; }
    list.innerHTML = '';
    sorted.forEach(c => {
        const iconColor = QC_COLORS[c.type] || '#334155';
        const iconClass = QC_ICONS[c.type] || 'fa-circle';
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;align-items:center;gap:10px;background:#f8f9fa;padding:10px 12px;border-radius:10px;border:1px solid #eee;';
        row.innerHTML = `
            <div style="width:32px;height:32px;background:${iconColor}15;border-radius:8px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                <i class="fa-solid ${iconClass}" style="color:${iconColor};font-size:12px;"></i>
            </div>
            <div style="flex:1;min-width:0;">
                <div style="font-size:11px;color:#888;font-weight:600;">${c.category}</div>
                <div style="font-size:13px;font-weight:700;color:#333;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${c.label}: ${c.value}</div>
            </div>
            <button class="qc-edit-btn" style="background:#e0f2fe;color:#0891b2;border:none;padding:7px 10px;border-radius:7px;font-size:12px;cursor:pointer;"><i class="fa-solid fa-pen"></i></button>
            <button class="qc-del-btn"  style="background:#fff1f0;color:#ef4444;border:none;padding:7px 10px;border-radius:7px;font-size:12px;cursor:pointer;"><i class="fa-solid fa-trash-can"></i></button>`;
        row.querySelector('.qc-edit-btn').addEventListener('click', () => openQcEditModal(c.id));
        row.querySelector('.qc-del-btn').addEventListener('click', () => {
            showConfirm(`Delete "${c.label}: ${c.value}"?`, () => {
                db.collection('quick_contacts').doc(c.id).delete().then(() => {
                    quickContacts = quickContacts.filter(x => x.id !== c.id);
                    renderAdminQcList();
                    showToast('Contact deleted', 'info');
                });
            });
        });
        list.appendChild(row);
    });
}

function loadQuickContacts() {
    const cached = loadCache('quick_contacts');
    if (cached) { quickContacts = cached; }

    db.collection('quick_contacts').orderBy('order').get()
        .then(snapshot => {
            if (!snapshot.empty) {
                quickContacts = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
            } else {
                quickContacts = [...DEFAULT_QUICK_CONTACTS];
                const batch = db.batch();
                DEFAULT_QUICK_CONTACTS.forEach(c => {
                    batch.set(db.collection('quick_contacts').doc(c.id), { category:c.category, label:c.label, value:c.value, type:c.type, order:c.order });
                });
                batch.commit();
            }
            saveCache('quick_contacts', quickContacts);
        })
        .catch(() => { if (!cached) quickContacts = [...DEFAULT_QUICK_CONTACTS]; })
        .finally(() => { renderAdminQcList(); });
}

// Open/close overlay
const quickContactOverlay  = document.getElementById('quickContactOverlay');
const openQuickContactBtn  = document.getElementById('openQuickContactBtn');
const closeQuickContactBtn = document.getElementById('closeQuickContactBtn');
if (openQuickContactBtn)  openQuickContactBtn.addEventListener('click',  () => { quickContactOverlay.style.display='flex'; renderQuickContacts(); });
if (closeQuickContactBtn) closeQuickContactBtn.addEventListener('click', () => { quickContactOverlay.style.display='none'; });
if (quickContactOverlay)  quickContactOverlay.addEventListener('click',  e => { if(e.target===quickContactOverlay) quickContactOverlay.style.display='none'; });

// Admin: Add contact
const addQcBtn = document.getElementById('addQcBtn');
if (addQcBtn) {
    addQcBtn.addEventListener('click', () => {
        const category = document.getElementById('qcCategory').value.trim();
        const label    = document.getElementById('qcLabel').value.trim();
        const value    = document.getElementById('qcValue').value.trim();
        const type     = document.getElementById('qcType').value;
        if (!category || !label || !value) { showToast('Please fill all contact fields', 'warning'); return; }
        const maxOrder = quickContacts.length > 0 ? Math.max(...quickContacts.map(c => c.order||0)) + 1 : 1;
        const newContact = { category, label, value, type, order: maxOrder };
        db.collection('quick_contacts').add(newContact).then(ref => {
            quickContacts.push({ id: ref.id, ...newContact });
            document.getElementById('qcCategory').value = '';
            document.getElementById('qcLabel').value    = '';
            document.getElementById('qcValue').value    = '';
            renderAdminQcList();
            showToast('Contact added!', 'success');
        }).catch(() => showToast('Error adding contact', 'error'));
    });
}

// Admin: Edit contact modal
function openQcEditModal(id) {
    const c = quickContacts.find(x => x.id === id);
    if (!c) return;
    document.getElementById('editQcId').value       = id;
    document.getElementById('editQcCategory').value = c.category;
    document.getElementById('editQcLabel').value    = c.label;
    document.getElementById('editQcValue').value    = c.value;
    document.getElementById('editQcType').value     = c.type;
    document.getElementById('qcEditModal').style.display = 'flex';
}
const closeQcEdit = () => document.getElementById('qcEditModal').style.display = 'none';
document.getElementById('closeQcEditBtn').addEventListener('click',  closeQcEdit);
document.getElementById('cancelQcEditBtn').addEventListener('click', closeQcEdit);
document.getElementById('qcEditModal').addEventListener('click', e => { if(e.target===document.getElementById('qcEditModal')) closeQcEdit(); });
document.getElementById('saveQcEditBtn').addEventListener('click', () => {
    const id       = document.getElementById('editQcId').value;
    const category = document.getElementById('editQcCategory').value.trim();
    const label    = document.getElementById('editQcLabel').value.trim();
    const value    = document.getElementById('editQcValue').value.trim();
    const type     = document.getElementById('editQcType').value;
    if (!category || !label || !value) { showToast('Please fill all fields', 'warning'); return; }
    db.collection('quick_contacts').doc(id).update({ category, label, value, type }).then(() => {
        const idx = quickContacts.findIndex(x => x.id === id);
        if (idx > -1) quickContacts[idx] = { ...quickContacts[idx], category, label, value, type };
        renderAdminQcList();
        closeQcEdit();
        showToast('Contact updated!', 'success');
    }).catch(() => showToast('Error updating contact', 'error'));
});

loadQuickContacts();

// ==========================================
// STAFF DIRECTORY — live-scraped from the university website
// ==========================================
// Rather than embedding the website (full nav, chat widget, ads and all),
// this fetches the page's HTML, pulls out just the staff table, and renders
// it as native cards matching the rest of the app. Whatever changes on the
// real page (a new hire, an updated number, a new photo) shows up here too,
// next time the tab is opened — no admin data entry, no app update.
const STAFF_WEBVIEW_DOC = () => db.collection('app_settings').doc('staff_directory_webview');
const DEFAULT_STAFF_SOURCE_URL = 'https://library.daffodilvarsity.edu.bd/contact';
const STAFF_CACHE_KEY = 'diuStaffDirectoryCache';

// Verified snapshot of the real contact page, used only as a last resort —
// if the live scrape fails AND there's no cache yet (e.g. first-ever run
// with a flaky connection). photo is left blank on purpose here; the live
// scrape always carries the real current photo URLs when it succeeds, and
// the initials-avatar fallback covers this set gracefully either way.
const DEFAULT_STAFF_DIRECTORY = [
    { name: 'Dr. Md. Milan Khan', designation: 'Librarian',
      education: ['PhD in LIS, University of Kalyani (India)', 'MA in ISLM, University of Dhaka', 'M.Sc. in Math, University of Chittagong'],
      email: 'librarian@daffodilvarsity.edu.bd', phone: '', ipPhone: '65266', photo: '' },
    { name: 'Dr. Syed Robiul Bashar', designation: 'Additional Librarian',
      education: ['Ph.D. in Library and Information Science', 'M. A. in Information Science and Library Management'],
      email: 'add.librarian@daffodilvarsity.edu.bd', phone: '01897644956', ipPhone: '65275', photo: '' },
    { name: 'Md. Rashed Nizami', designation: 'Senior Assistant Librarian',
      education: ['PGD in CS, Bangladesh Institute of Management', 'MSS in ISLM, University of Rajshahi', 'BSS (Hons.) in ISLM, University of Rajshahi'],
      email: 'library2@daffodilvarsity.edu.bd', phone: '+8801847334849', ipPhone: '65269', photo: '' },
    { name: 'Ms. Mafruha Akter', designation: 'Assistant Librarian',
      education: ['MSS in ISLM, Asian University of Bangladesh', 'MSS in Sociology, National University'],
      email: 'library3@daffodilvarsity.edu.bd', phone: '01713493121', ipPhone: '65272', photo: '' },
    { name: 'Mr. Md. Rezaul Karim', designation: 'Senior Library Officer',
      education: ['MSS in ISLM, University of Rajshahi', 'BSS (Hons.) in ISLM, University of Rajshahi'],
      email: 'library5@daffodilvarsity.edu.bd', phone: '01811458819', ipPhone: '65273', photo: '' },
    { name: 'Ms. Syeda Aklima', designation: 'Library Officer',
      education: ['MSS in ISLM, Asian University of Bangladesh', 'BA in Humanities, National University'],
      email: 'library6@daffodilvarsity.edu.bd', phone: '01713493041', ipPhone: '65271', photo: '' },
    { name: 'Mr. Md. Abdul Monnaf Sarker', designation: 'Senior Library Officer',
      education: ['MA in ISLM, University of Dhaka', 'MBA in Finance, DIU', 'PGD in ISLM, DIU', 'BBA in Finance, DIU'],
      email: 'library7@daffodilvarsity.edu.bd', phone: '01729151416', ipPhone: '65268', photo: '' },
    { name: 'Ms. Umme Ahasan', designation: 'Library Officer',
      education: ['MA in ISLM, University of Dhaka', 'BBA in Management, National University', 'PGD in IT, Jahangirnagar University'],
      email: 'library9@daffodilvarsity.edu.bd', phone: '01847334816', ipPhone: '65270', photo: '' },
    { name: 'Mr. Md. Mostafizur Rahman', designation: 'Library Officer',
      education: ['MA in ISLM, University of Dhaka', 'PGD in ISLM, DIU', 'MA in Political Science, National University'],
      email: 'library10@daffodilvarsity.edu.bd', phone: '01847334818', ipPhone: '65271', photo: '' },
    { name: 'Mr. Dhiman Sarker', designation: 'Assistant IT Officer',
      education: ['B.Sc in CSE, Daffodil International University'],
      email: 'library12@daffodilvarsity.edu.bd', phone: '01896034259', ipPhone: '65268', photo: '' },
    { name: 'Ms. Anjuara Khanom', designation: 'Assistant Library Officer',
      education: ['Bachelor of Arts Degree, University of Rajshahi'],
      email: 'library13@daffodilvarsity.edu.bd', phone: '01847334712', ipPhone: '65267', photo: '' },
];

function parseStaffDirectoryHtml(html, baseUrl) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const tables = Array.from(doc.querySelectorAll('table'));
    let staffTable = null;
    for (const t of tables) {
        const rows = Array.from(t.querySelectorAll('tr'));
        const matching = rows.filter(r => {
            const cells = r.querySelectorAll('td');
            return cells.length >= 2 && cells[0].querySelector('img') && cells[1].querySelector('strong, b');
        });
        if (matching.length >= 2) { staffTable = t; break; }
    }
    if (!staffTable) return [];

    const results = [];
    staffTable.querySelectorAll('tr').forEach(row => {
        const cells = row.querySelectorAll('td');
        if (cells.length < 2) return;
        const img    = cells[0].querySelector('img');
        const nameEl = cells[1].querySelector('strong, b');
        if (!img || !nameEl) return;

        let photo = img.getAttribute('src') || '';
        try { photo = new URL(photo, baseUrl).href; } catch (e) {}

        const name = nameEl.textContent.trim();

        const cellClone = cells[1].cloneNode(true);
        cellClone.querySelectorAll('br').forEach(br => br.replaceWith('\n'));
        // Normalise non-breaking spaces (common in copy-pasted CMS content) to
        // regular spaces so \s-based matching below doesn't miss them.
        const rawText = cellClone.textContent.replace(/\u00A0/g, ' ');
        const lines = rawText.split('\n').map(l => l.trim()).filter(Boolean);

        // Phone/IP Phone/Email are extracted against the FULL cell text (not
        // line-by-line) with a negative lookbehind separating "Phone:" from
        // "IP Phone:" — this still works correctly even if a page puts both
        // on the same line, or without a <br> between them, which is what
        // was silently dropping the phone number before.
        let email = '', phone = '', ipPhone = '';
        const emailMatch = rawText.match(/Email:\s*([^\s]+@[^\s,;]+)/i);
        if (emailMatch) email = emailMatch[1].replace(/[.,;]+$/, '');
        const ipMatch = rawText.match(/IP\s*Phone:\s*([\d+]+)/i);
        if (ipMatch) ipPhone = ipMatch[1];
        const phoneMatch = rawText.match(/(?<!IP\s)(?<!IP)Phone:\s*([\d+]+)/i);
        if (phoneMatch) phone = phoneMatch[1];

        // Everything that isn't the name, and isn't one of the contact-info
        // lines above, is either the designation (first such line) or an
        // education/qualification line (every line after that).
        let designation = '';
        const education = [];
        lines.forEach(line => {
            if (line === name) return;
            if (/Email:/i.test(line)) return;
            if (/Phone:/i.test(line)) return;
            if (/^Visit\s*:/i.test(line)) return; // e.g. "Visit: Google Webfolio | Facebook | Linkedin"
            if (!designation) { designation = line; return; }
            education.push(line);
        });

        if (name) results.push({ name, designation, education, email, phone, ipPhone, photo });
    });
    return results;
}

function staffPhotoFallback(imgEl) {
    const fallback = document.createElement('div');
    fallback.className = 'profile-pic-fallback';
    fallback.textContent = imgEl.dataset.fallbackInitial || '?';
    imgEl.replaceWith(fallback);
}

function renderStaffCards(staffArray) {
    const wrapper = document.getElementById('staffCardsWrapper');
    if (!wrapper) return;
    if (!staffArray || !staffArray.length) {
        wrapper.innerHTML = `<div style="text-align:center; padding:30px; color:#94a3b8; width:100%;">
            <i class="fa-solid fa-address-book" style="font-size:24px; margin-bottom:10px; display:block; opacity:0.5;"></i>
            Couldn't load the staff directory right now — pull down to try again later.
        </div>`;
        return;
    }
    wrapper.innerHTML = staffArray.map(s => {
        const initial = escapeHtml((s.name || '?').replace(/^(Dr\.|Mr\.|Ms\.|Mrs\.)\s*/i, '').charAt(0).toUpperCase());
        const photoHtml = s.photo
            ? `<img class="staff-photo-img" src="${escapeHtml(s.photo)}" alt="${escapeHtml(s.name)}" loading="lazy" data-fallback-initial="${initial}">`
            : `<div class="profile-pic-fallback">${initial}</div>`;
        return `
        <div class="librarian-card">
            <div class="card-blob"></div>
            <div class="profile-pic">${photoHtml}</div>
            <div class="lib-name">${escapeHtml(s.name)}</div>
            ${s.designation ? `<div class="lib-designation">${escapeHtml(s.designation)}</div>` : ''}
            ${s.education && s.education.length ? `<div class="lib-education">${s.education.map(e => escapeHtml(e)).join('<br>')}</div>` : ''}
            ${s.email ? `<a class="lib-email" href="mailto:${escapeHtml(s.email)}">${escapeHtml(s.email)}</a>` : ''}
            ${(s.phone || s.ipPhone) ? `<div class="lib-phone">
                ${s.phone ? `<a href="tel:${escapeHtml(s.phone)}"><i class="fa-solid fa-phone"></i> ${escapeHtml(s.phone)}</a>` : ''}
                ${s.ipPhone ? `<span>${s.phone ? '· ' : ''}IP: ${escapeHtml(s.ipPhone)}</span>` : ''}
            </div>` : ''}
        </div>`;
    }).join('');
    wrapper.querySelectorAll('.staff-photo-img').forEach(img => {
        img.onerror = function() { staffPhotoFallback(this); };
    });
}

async function loadStaffDirectoryData(sourceUrl) {
    // Show a cached copy immediately (if we have one) so the tab is never
    // blank while the live fetch is in flight — then quietly refresh it.
    // Fall back to the last cache, then to a verified snapshot, rather than
    // an empty state, if the live scrape doesn't come through.
    let hadCache = false;
    try {
        const cachedRaw = localStorage.getItem(STAFF_CACHE_KEY);
        if (cachedRaw) {
            const cached = JSON.parse(cachedRaw);
            if (Array.isArray(cached.staff) && cached.staff.length) {
                renderStaffCards(cached.staff);
                hadCache = true;
            }
        }
    } catch (e) {}
    if (!hadCache) renderStaffCards(DEFAULT_STAFF_DIRECTORY);

    try {
        const html = await repoFetch(sourceUrl);
        if (!html) throw new Error('empty response');
        const staff = parseStaffDirectoryHtml(html, sourceUrl);
        if (staff.length) {
            renderStaffCards(staff);
            localStorage.setItem(STAFF_CACHE_KEY, JSON.stringify({ staff, fetchedAt: Date.now() }));
        }
        // If the live scrape comes back empty, just keep whatever was already
        // shown above (cache or the verified snapshot) rather than clearing it.
    } catch (e) {
        // Network/proxy failure — whatever was already rendered above stays.
    }
}

function loadStaffDirectory() {
    STAFF_WEBVIEW_DOC().get().then(doc => {
        const url = (doc.exists && doc.data().url) || DEFAULT_STAFF_SOURCE_URL;
        if (!doc.exists || !doc.data().url) {
            STAFF_WEBVIEW_DOC().set({ url: DEFAULT_STAFF_SOURCE_URL }, { merge: true }).catch(() => {});
        }
        loadStaffDirectoryData(url);
    }).catch(() => loadStaffDirectoryData(DEFAULT_STAFF_SOURCE_URL));
}

// ── Admin: set which page gets scraped ──
const staffWebviewUrlInput   = document.getElementById('staffWebviewUrlInput');
const saveStaffWebviewBtn    = document.getElementById('saveStaffWebviewBtn');
const staffWebviewCurrentUrl = document.getElementById('staffWebviewCurrentUrl');

if (staffWebviewCurrentUrl) {
    STAFF_WEBVIEW_DOC().onSnapshot(doc => {
        const url = doc.exists ? doc.data().url : null;
        staffWebviewCurrentUrl.innerHTML = url
            ? `<strong>Current source:</strong> ${escapeHtml(url)}`
            : `<em>Not set — using the default DIU Library contact page.</em>`;
    });
}

if (saveStaffWebviewBtn) {
    saveStaffWebviewBtn.addEventListener('click', () => {
        const url = staffWebviewUrlInput.value.trim();
        if (!url) { showToast('Paste the source page link first', 'warning'); return; }
        let parsed;
        try { parsed = new URL(url); } catch (e) { showToast("That doesn't look like a valid URL", 'warning'); return; }
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
            showToast('Link must start with http:// or https://', 'warning');
            return;
        }
        saveStaffWebviewBtn.disabled = true;
        STAFF_WEBVIEW_DOC().set({ url }, { merge: true })
            .then(() => {
                showToast('Source page updated', 'success');
                staffWebviewUrlInput.value = '';
                loadStaffDirectoryData(url);
            })
            .catch(() => showToast('Error saving link', 'error'))
            .finally(() => { saveStaffWebviewBtn.disabled = false; });
    });
}

loadStaffDirectory();

function renderCartItems() {
    const container = document.getElementById('cartItemsContainer');
    const cartCount = document.getElementById('cartCount');
    const clearBtn  = document.getElementById('clearCartBtn');
    if (!container) return;

    if (cartCount) cartCount.innerText = `${myCart.length} book${myCart.length !== 1 ? 's' : ''}`;
    if (clearBtn)  clearBtn.style.display = myCart.length > 0 ? 'block' : 'none';

    if (myCart.length === 0) {
        container.innerHTML = `
            <div style="text-align:center; padding:50px 20px; color:#94a3b8;">
                <i class="fa-solid fa-cart-shopping" style="font-size:48px; margin-bottom:12px; display:block; opacity:0.3;"></i>
                <div style="font-size:15px; font-weight:700; color:#64748b;">Your cart is empty</div>
                <div style="font-size:13px; margin-top:6px;">Search for books and tap Add to Cart</div>
            </div>`;
        return;
    }

    container.innerHTML = '';
    myCart.forEach((item, index) => {
        const card = document.createElement('div');
        card.style.cssText = 'background:white; border-radius:14px; padding:14px 16px; margin-bottom:10px; display:flex; align-items:center; gap:12px; box-shadow:0 2px 8px rgba(0,0,0,0.06); border:1px solid #f0f4f8;';
        card.innerHTML = `
            <div style="background:#e8f0fe; width:40px; height:40px; border-radius:10px; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                <i class="fa-solid fa-book" style="color:#004d99; font-size:16px;"></i>
            </div>
            <div style="flex:1; min-width:0;">
                <div style="font-size:13px; font-weight:700; color:#1e293b; line-height:1.4; overflow:hidden; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical;">${escapeHtml(item.title)}</div>
                <button id="viewDetail_${index}" style="margin-top:6px; background:none; border:none; color:#004d99; font-size:11px; font-weight:600; padding:0; cursor:pointer; display:flex; align-items:center; gap:4px;">
                    <i class="fa-solid fa-arrow-up-right-from-square" style="font-size:10px;"></i> View Details
                </button>
            </div>
            <button id="removeBtn_${index}" style="background:#fff1f0; color:#ef4444; border:none; width:34px; height:34px; border-radius:9px; cursor:pointer; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                <i class="fa-solid fa-trash-can" style="font-size:13px;"></i>
            </button>`;
        // Use event listeners — no inline onclick — avoids URL encoding issues
        card.querySelector(`#viewDetail_${index}`).addEventListener('click', () => openExternalUrl(item.link));
        card.querySelector(`#removeBtn_${index}`).addEventListener('click', () => { window.removeFromCart(index); });
        container.appendChild(card);
    });
}

// Alias so existing renderCart() calls still work
function renderCart() { renderCartItems(); }

// Open & Close Cart
const cartIconBtn = document.getElementById('cartIconBtn');
const cartOverlay = document.getElementById('cartOverlay');
const closeCartBtn = document.getElementById('closeCartBtn');
const clearCartBtn = document.getElementById('clearCartBtn');

if (cartIconBtn && cartOverlay) {
    cartIconBtn.addEventListener('click', () => {
        cartOverlay.style.display = 'flex';
        renderCartItems();
    });
}
if (closeCartBtn) closeCartBtn.addEventListener('click', () => { cartOverlay.style.display = 'none'; });
if (cartOverlay)  cartOverlay.addEventListener('click', e => { if (e.target === cartOverlay) cartOverlay.style.display = 'none'; });
if (clearCartBtn) clearCartBtn.addEventListener('click', () => {
    myCart = [];
    localStorage.setItem('diuLibraryCart', JSON.stringify(myCart));
    renderCartItems();
    updateCartBadge();
    showToast('Cart cleared', 'info');
});

// Initialize badge on load
updateCartBadge();

    // ==========================================
    // STUDENT UI: DYNAMIC HOME SCREEN SERVICES
    // ==========================================
    const dynamicAppServices = document.getElementById('dynamicAppServices');

    // Colour palette for card icon boxes — cycles through services
    const SVC_COLOURS = [
        { bg:'#dbeafe', fg:'#1d4ed8' },
        { bg:'#dcfce7', fg:'#16a34a' },
        { bg:'#fef3c7', fg:'#d97706' },
        { bg:'#ede9fe', fg:'#7c3aed' },
        { bg:'#fee2e2', fg:'#dc2626' },
        { bg:'#e0f2fe', fg:'#0891b2' },
        { bg:'#fce7f3', fg:'#be185d' },
        { bg:'#f0fdf4', fg:'#15803d' },
    ];

    if (dynamicAppServices) {
        db.collection('app_services').orderBy('createdAt', 'asc').onSnapshot(snapshot => {

            dynamicAppServices.innerHTML = '';

            if (snapshot.empty) {
                dynamicAppServices.innerHTML = `
                    <div style="grid-column:span 3;text-align:center;padding:30px 20px;color:#94a3b8;">
                        <i class="fa-solid fa-grid-2-plus" style="font-size:36px;display:block;margin-bottom:10px;opacity:0.3;"></i>
                        <p style="font-size:12px;font-weight:600;">Loading Quick Access…</p>
                    </div>`;
                const now = firebase.firestore.FieldValue.serverTimestamp();
                const seedBatch = db.batch();
                [
                    { title: 'Catalog',     icon: 'fa-solid fa-magnifying-glass',   link: '#catalog-search' },
                    { title: 'E-Library',   icon: 'fa-solid fa-laptop-code',         link: '#elibrary-profile' },
                    { title: 'DSpace',      icon: 'fa-solid fa-building-columns',    link: '#repository' },
                    { title: 'Koha',        icon: 'fa-solid fa-book',                link: '#koha-profile' },
                    { title: 'Site Search', icon: 'fa-solid fa-globe',               link: 'https://cse.google.com/cse?cx=d28e9bf085d814b29#gsc.tab=0' },
                    { title: 'EJMS',        icon: 'fa-solid fa-newspaper',           link: 'https://ejms.daffodilvarsity.edu.bd/' },
                ].forEach(d => seedBatch.set(db.collection('app_services').doc(), { ...d, createdAt: now }));
                seedBatch.commit().catch(() => {});
                return;
            }

            let idx = 0;
            snapshot.forEach(doc => {
                const data = doc.data();
                const col  = SVC_COLOURS[idx % SVC_COLOURS.length];
                idx++;

                const card = document.createElement('div');
                card.className = 'svc-card-c';
                card.innerHTML = `
                    <div class="svc-icon-box" style="background:${col.bg};">
                        <i class="${escapeHtml(data.icon)}" style="color:${col.fg};"></i>
                    </div>
                    <span class="svc-label">${escapeHtml(data.title)}</span>`;

                card.addEventListener('click', () => {
                    const link  = (data.link  || '').toLowerCase();
                    const title = (data.title || '').toLowerCase();
                    if (!data.link || data.link === '#') {
                        showToast(data.title + ' — coming soon!', 'info');
                    } else if (link === '#profile') {
                        navigateToProfile();
                    } else if (link === '#catalog-search') {
                        document.querySelector('.nav-item[data-target="search"]')?.click();
                    } else if (link === '#elibrary-profile') {
                        navigateToProfileCard('eLibraryLoginCard');
                    } else if (link === '#koha-profile') {
                        navigateToProfileCard('kohaLoginCard');
                    } else if (link === '#repository') {
                        window.openRepositoryOverlay?.();
                    } else if (link.includes('item-renew') || link === '#book-renew' || title.includes('renew')) {
                        const o = document.getElementById('bookRenewOverlay');
                        if (o) o.style.display = 'flex';
                    } else {
                        openExternalUrl(data.link);
                    }
                });

                dynamicAppServices.appendChild(card);
            });
        });
    }

    // ── Explore button → Services tab ──
    const homeExploreBtn = document.getElementById('homeExploreBtn');
    if (homeExploreBtn) {
        homeExploreBtn.addEventListener('click', () => {
            const svcNav = document.querySelector('.nav-item[data-target="services"]');
            if (svcNav) svcNav.click();
        });
    }

    // ── Latest Notice Preview on home ──
    const latestNoticePreview = document.getElementById('latestNoticePreview');
    if (latestNoticePreview) {
        db.collection('app_notices').orderBy('timestamp', 'desc').limit(1).onSnapshot(snap => {
            if (snap.empty) {
                latestNoticePreview.innerHTML = `
                    <div class="home-notice-empty">
                        <i class="fa-solid fa-bell-slash" style="margin-right:6px;"></i> No notices yet.
                    </div>`;
                return;
            }
            const d = snap.docs[0].data();
            latestNoticePreview.innerHTML = `
                <div style="display:flex;align-items:center;gap:8px;margin-bottom:7px;">
                    <i class="fa-solid fa-bullhorn" style="color:#d97706;font-size:14px;flex-shrink:0;"></i>
                    <span style="font-size:11px;font-weight:700;color:#92400e;text-transform:uppercase;letter-spacing:.5px;">Latest Notice</span>
                </div>
                <span class="home-notice-title">${d.title}</span>
                <span class="home-notice-meta">
                    <i class="fa-regular fa-clock"></i> ${d.date || 'Just posted'}
                    <span style="margin-left:auto;font-size:11px;color:#d97706;">Tap to see all →</span>
                </span>`;
            latestNoticePreview.onclick = () => {
                const noticeBtn = document.getElementById('openNoticeBtn');
                if (noticeBtn) noticeBtn.click();
            };
        });
    }

    // ==========================================
    // ADMIN: NOTICE BOARD MANAGER
    // ==========================================
    const addNoticeBtn = document.getElementById('addNoticeBtn');
    const noticeTitleInput = document.getElementById('noticeTitleInput');
    const adminNoticeList = document.getElementById('adminNoticeList');

    if (addNoticeBtn) {
        addNoticeBtn.addEventListener('click', () => {
            const title = noticeTitleInput.value.trim();
            if (!title) { showToast("Please type a notice title first", "warning"); return; }
            db.collection('app_notices').add({
                title,
                date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                timestamp: firebase.firestore.FieldValue.serverTimestamp()
            }).then(() => {
                showToast("Notice published!", "success");
                noticeTitleInput.value = '';
            }).catch(() => showToast('Error publishing notice', 'error'));
        });
    }

    if (adminNoticeList) {
        db.collection('app_notices').orderBy('timestamp', 'desc').onSnapshot(snapshot => {
            adminNoticeList.innerHTML = '';
            snapshot.forEach(doc => {
                const data = doc.data();
                const div = document.createElement('div');
                div.style.cssText = 'background:#f8f9fa; padding:10px 12px; border-radius:10px; display:flex; justify-content:space-between; align-items:center; border-left:4px solid #f57c00; margin-bottom:10px; gap:10px;';
                div.innerHTML = `
                    <div style="flex:1; min-width:0;">
                        <strong style="display:block; color:#333; font-size:13px; line-height:1.4;">${escapeHtml(data.title)}</strong>
                        <small style="color:#777;">Posted: ${escapeHtml(data.date || '')}</small>
                    </div>
                    <div style="display:flex; gap:6px; flex-shrink:0;">
                        <button class="notice-edit-btn" style="background:#fff8e1; color:#f57c00; border:none; padding:7px 10px; border-radius:7px; font-size:12px; cursor:pointer;"><i class="fa-solid fa-pen"></i></button>
                        <button class="notice-del-btn" style="background:#fff1f0; color:#ef4444; border:none; padding:7px 10px; border-radius:7px; font-size:12px; cursor:pointer;"><i class="fa-solid fa-trash-can"></i></button>
                    </div>`;
                div.querySelector('.notice-edit-btn').addEventListener('click', () => openNoticeEdit(doc.id, data.title));
                div.querySelector('.notice-del-btn').addEventListener('click', () => {
                    showConfirm(`Delete this notice?`, () => {
                        db.collection('app_notices').doc(doc.id).delete()
                            .then(() => showToast('Notice deleted', 'info'))
                            .catch(() => showToast('Error deleting', 'error'));
                    }, '🗑️');
                });
                adminNoticeList.appendChild(div);
            });
        });
    }

    // ── APP VERSION & UPDATES (ADMIN) ──
    const verNameInput      = document.getElementById('verNameInput');
    const verCodeInput      = document.getElementById('verCodeInput');
    const verNotesInput     = document.getElementById('verNotesInput');
    const verStoreUrlInput  = document.getElementById('verStoreUrlInput');
    const verForceInput     = document.getElementById('verForceInput');
    const publishVersionBtn = document.getElementById('publishVersionBtn');
    const versionCurrentStatus = document.getElementById('versionCurrentStatus');
    const adminChangelogList  = document.getElementById('adminChangelogList');
    const DEFAULT_STORE_URL = 'https://play.google.com/store/apps/details?id=bd.edu.diu.library';

    function renderVersionAdmin(data) {
        if (!data) data = {};
        const minCode    = Number.isFinite(data.minVersionCode) ? data.minVersionCode : null;
        const latestCode = Number.isFinite(data.latestVersionCode) ? data.latestVersionCode : null;
        if (versionCurrentStatus) {
            versionCurrentStatus.innerHTML = `
                <div><strong>Latest published:</strong> v${escapeHtml(data.version || '—')} (code ${latestCode ?? '—'})</div>
                <div style="margin-top:4px;"><strong>Minimum required:</strong> ${minCode !== null ? 'code ' + minCode + ' — students below this are BLOCKED' : 'not set — no one is force-blocked right now'}</div>
                <div style="margin-top:4px; word-break:break-all;"><strong>Play Store URL:</strong> ${escapeHtml(data.playStoreUrl || DEFAULT_STORE_URL)}</div>`;
        }
        if (adminChangelogList) {
            const changelog = Array.isArray(data.changelog) ? data.changelog : [];
            if (!changelog.length) {
                adminChangelogList.innerHTML = `<p style="font-size:12px;color:#94a3b8;text-align:center;padding:10px 0;">No update history yet — publish your first one above.</p>`;
            } else {
                const sorted = [...changelog].sort((a, b) => (b.versionCode || 0) - (a.versionCode || 0));
                adminChangelogList.innerHTML = sorted.map(entry => `
                    <div style="background:#f8f9fa; padding:10px 12px; border-radius:10px; display:flex; justify-content:space-between; align-items:flex-start; border-left:4px solid #b45309; margin-bottom:10px; gap:10px;">
                        <div style="flex:1; min-width:0;">
                            <strong style="display:block; color:#333; font-size:13px;">v${escapeHtml(entry.versionName || '')} <span style="color:#94a3b8;font-weight:400;">(code ${entry.versionCode ?? '—'})</span></strong>
                            <small style="color:#777; display:block; margin:2px 0 4px;">${escapeHtml(entry.date || '')}</small>
                            <span style="font-size:12px; color:#475569; white-space:pre-line;">${escapeHtml(entry.notes || '')}</span>
                        </div>
                        <button class="changelog-del-btn" data-code="${entry.versionCode}" aria-label="Delete this update entry" style="background:#fff1f0; color:#ef4444; border:none; padding:7px 10px; border-radius:7px; font-size:12px; cursor:pointer; flex-shrink:0;"><i class="fa-solid fa-trash-can"></i></button>
                    </div>`).join('');
                adminChangelogList.querySelectorAll('.changelog-del-btn').forEach(btn => {
                    btn.addEventListener('click', () => {
                        const code = Number(btn.dataset.code);
                        showConfirm('Delete this update entry from the history?', () => {
                            const filtered = changelog.filter(e => e.versionCode !== code);
                            db.collection('app_settings').doc('version').set({ changelog: filtered }, { merge: true })
                                .then(() => showToast('Entry removed', 'info'))
                                .catch(() => showToast('Error removing entry', 'error'));
                        }, '🗑️');
                    });
                });
            }
        }
    }

    if (versionCurrentStatus || adminChangelogList) {
        db.collection('app_settings').doc('version').onSnapshot(doc => {
            renderVersionAdmin(doc.exists ? doc.data() : {});
        });
    }

    if (publishVersionBtn) {
        publishVersionBtn.addEventListener('click', () => {
            const versionName = verNameInput.value.trim();
            const versionCode = parseInt(verCodeInput.value, 10);
            const notes       = verNotesInput.value.trim();
            const storeUrlRaw = verStoreUrlInput.value.trim();
            const forceUpdate = verForceInput.checked;

            if (!versionName || !Number.isFinite(versionCode)) {
                showToast('Version name and a numeric version code are both required', 'warning');
                return;
            }
            if (!notes) {
                showToast("Please describe what's new — students will see this", 'warning');
                return;
            }

            const entry = {
                versionName,
                versionCode,
                date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                notes
            };

            const payload = {
                version: versionName,
                latestVersionCode: versionCode,
                notes,
                changelog: firebase.firestore.FieldValue.arrayUnion(entry)
            };
            if (storeUrlRaw) payload.playStoreUrl = storeUrlRaw;
            if (forceUpdate) payload.minVersionCode = versionCode;

            publishVersionBtn.disabled = true;
            db.collection('app_settings').doc('version').set(payload, { merge: true })
                .then(() => {
                    showToast(forceUpdate ? 'Published — this update is now required for everyone' : 'Update info published', 'success');
                    verNameInput.value = '';
                    verCodeInput.value = '';
                    verNotesInput.value = '';
                    verStoreUrlInput.value = '';
                    verForceInput.checked = false;
                })
                .catch(() => showToast('Error publishing update info', 'error'))
                .finally(() => { publishVersionBtn.disabled = false; });
        });
    }

    // Notice Edit Modal
    function openNoticeEdit(id, title) {
        document.getElementById('editNoticeId').value = id;
        document.getElementById('editNoticeTitle').value = title || '';
        document.getElementById('noticeEditModal').style.display = 'flex';
    }
    const closeNoticeEdit = () => document.getElementById('noticeEditModal').style.display = 'none';
    document.getElementById('closeNoticeEditBtn').addEventListener('click', closeNoticeEdit);
    document.getElementById('cancelNoticeEditBtn').addEventListener('click', closeNoticeEdit);
    document.getElementById('noticeEditModal').addEventListener('click', e => { if (e.target === document.getElementById('noticeEditModal')) closeNoticeEdit(); });
    document.getElementById('saveNoticeEditBtn').addEventListener('click', () => {
        const id    = document.getElementById('editNoticeId').value;
        const title = document.getElementById('editNoticeTitle').value.trim();
        if (!title) { showToast('Notice title cannot be empty', 'warning'); return; }
        db.collection('app_notices').doc(id).update({ title })
            .then(() => { closeNoticeEdit(); showToast('Notice updated!', 'success'); })
            .catch(() => showToast('Error saving changes', 'error'));
    });

    // ==========================================
    // STUDENT: BULLETPROOF NOTICES & BADGE LOGIC
    // ==========================================
        const bellIconBtn = document.getElementById('openNoticeBtn');
        const unreadBadge = document.getElementById('noticeBadge');
        const popupBox = document.getElementById('userNoticeOverlay');
        const closePopupBtn = document.getElementById('closeUserNoticeBtn');
        const noticeListDiv = document.getElementById('userNoticeContainer');

        let totalFirebaseNotices = 0;

        if (noticeListDiv) {
            // UX: Show skeleton loaders immediately while waiting for Firebase
            noticeListDiv.innerHTML = `
                <div class="skeleton-card"></div>
                <div class="skeleton-card"></div>
                <div class="skeleton-card"></div>
            `;

            // Fetch real-time notices from Firebase
            db.collection('app_notices').orderBy('timestamp', 'desc').onSnapshot(snapshot => {
                noticeListDiv.innerHTML = ''; // Clear skeletons
                totalFirebaseNotices = snapshot.size; 

                if (totalFirebaseNotices === 0) {
                    noticeListDiv.innerHTML = `
                        <div class="notice-empty">
                            <i class="fa-solid fa-bell-slash"></i>
                            <p>No notices yet</p>
                        </div>`;
                }

                snapshot.forEach(doc => {
                    const data = doc.data();
                    const div = document.createElement('div');
                    div.className = 'notice-card';
                    div.innerHTML = `
                        <span class="notice-card-title">${escapeHtml(data.title)}</span>
                        <span class="notice-card-date"><i class="fa-regular fa-clock"></i> ${escapeHtml(data.date || 'Just now')}</span>
                    `;
                    noticeListDiv.appendChild(div);
                });

                // SMART TRACKERS
                let readNoticeCount = parseInt(localStorage.getItem('readNoticeCount')) || 0;
                
                if (readNoticeCount > totalFirebaseNotices) {
                    readNoticeCount = totalFirebaseNotices;
                    localStorage.setItem('readNoticeCount', readNoticeCount);
                }

                let unreadCount = totalFirebaseNotices - readNoticeCount;
                let hasPopupShownThisSession = sessionStorage.getItem('popupShownThisSession');

                // --- AUTO POPUP LOGIC (Using UX Class instead of display: flex) ---
                if (unreadCount > 0 && !hasPopupShownThisSession) {
                    const tourOv = document.getElementById('appGuideOverlay');
                    const tourActive = tourOv && tourOv.style.display !== 'none' && tourOv.style.display !== '';
                    if (tourActive) {
                        // Don't interrupt the guided tour — show it once the tour finishes instead.
                        window.pendingNoticePopup = true;
                    } else {
                        if (popupBox) popupBox.classList.add('show-modal');
                        sessionStorage.setItem('popupShownThisSession', 'true');
                    }
                }

                // --- RED BADGE LOGIC ---
                if (unreadBadge) {
                    if (unreadCount > 0) {
                        unreadBadge.innerText = unreadCount;
                        unreadBadge.style.display = 'block'; 
                    } else {
                        unreadBadge.style.display = 'none'; 
                    }
                }
            }, error => {
                console.error("Firebase Notice Fetch Error: ", error);
            });
        }

        // --- BELL ICON CLICK EVENT ---
        if (bellIconBtn) {
            bellIconBtn.addEventListener('click', (e) => {
                e.preventDefault(); 
                if (popupBox) popupBox.classList.add('show-modal'); // UX Smooth Open
                
                localStorage.setItem('readNoticeCount', totalFirebaseNotices);
                if (unreadBadge) unreadBadge.style.display = 'none'; 
            });
        }

        // --- CLOSE POPUP BUTTON EVENT ---
        if (closePopupBtn) {
            closePopupBtn.addEventListener('click', () => {
                if (popupBox) popupBox.classList.remove('show-modal');
            });
        }

    // DYNAMIC SNAPSHOT SYNCS FOR ADMIN COUNTERS
    db.collection('users').onSnapshot(snapshot => {
        const studentCounter = document.getElementById('totalStudentsCounter');
        if (studentCounter) studentCounter.innerText = snapshot.size;
    });

    db.collection('book_requests').onSnapshot(snapshot => {
        const requestCounter = document.getElementById('totalRequestsCounter');
        if (requestCounter) requestCounter.innerText = snapshot.size;
    });

// ═══════════════════════════════════════════════════════
// LOW PRIORITY FEATURES
// ═══════════════════════════════════════════════════════

// ── 14. SWIPE-TO-CLOSE OVERLAYS ──
function initSwipeToClose() {
    const SWIPE_IDS = [
        'searchResultsOverlay','cartOverlay','quickContactOverlay',
        'aboutLibraryOverlay','freeResourcesOverlay','remoteAccessOverlay','eResourcesOverlay',
        'brandingOverlay','databaseOverlay','bookRenewOverlay','literacyOverlay',
        'quillbotOverlay','turnitinOverlay','referenceOverlay','dspaceOverlay','bizboxOverlay',
        'eBooksOverlay','researchSupportOverlay','englishLearningOverlay','repositoryOverlay','whatsNewOverlay',
        'libraryPolicyOverlay','moreResourcesOverlay',
    ];
    const THRESHOLD = 80;

    SWIPE_IDS.forEach(id => {
        const overlay = document.getElementById(id);
        if (!overlay) return;
        const sheet = overlay.firstElementChild;
        if (!sheet) return;

        let startY = 0, dragging = false;

        sheet.addEventListener('touchstart', e => {
            if (e.touches.length !== 1) return;
            if (sheet.scrollTop > 2) return; // only from top of content
            startY = e.touches[0].clientY;
            dragging = true;
            sheet.style.transition = 'none';
        }, { passive: true });

        sheet.addEventListener('touchmove', e => {
            if (!dragging) return;
            const dy = e.touches[0].clientY - startY;
            if (dy > 0) {
                sheet.style.transform = `translateY(${Math.min(dy * 0.55, 120)}px)`;
            } else {
                dragging = false;
                sheet.style.transform = '';
                sheet.style.transition = '';
            }
        }, { passive: true });

        sheet.addEventListener('touchend', e => {
            if (!dragging) return;
            dragging = false;
            const dy = e.changedTouches[0].clientY - startY;
            sheet.style.transition = 'transform 0.28s cubic-bezier(0.32,0.72,0,1)';
            if (dy > THRESHOLD) {
                sheet.style.transform = 'translateY(110%)';
                setTimeout(() => {
                    overlay.style.display = 'none';
                    sheet.style.transform = '';
                    sheet.style.transition = '';
                }, 280);
            } else {
                sheet.style.transform = '';
                setTimeout(() => { sheet.style.transition = ''; }, 300);
            }
        }, { passive: true });
    });
}
document.addEventListener('DOMContentLoaded', initSwipeToClose);


// ── 17. DARK MODE ──
function syncStatusBar(isDark) {
    // Guard for browser preview / no native runtime — StatusBar only exists inside the Capacitor app shell.
    if (!window.Capacitor || !Capacitor.isNativePlatform || !Capacitor.isNativePlatform()) return;
    const StatusBar = Capacitor.Plugins && Capacitor.Plugins.StatusBar;
    if (!StatusBar) return;
    StatusBar.setStyle({ style: isDark ? 'LIGHT' : 'DARK' }).catch(() => {});
    StatusBar.setBackgroundColor({ color: isDark ? '#1a202c' : '#ffffff' }).catch(() => {});
}
function applyDarkMode(isDark) {
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    syncStatusBar(isDark);
    const btn = document.getElementById('darkModeToggle');
    if (!btn) return;
    btn.innerHTML = isDark
        ? '<i class="fa-solid fa-sun" style="font-size:19px;color:#f59e0b;"></i>'
        : '<i class="fa-solid fa-moon" style="font-size:19px;color:#475569;"></i>';
    btn.title = isDark ? 'Switch to light mode' : 'Switch to dark mode';
}
function initDarkMode() {
    const saved = localStorage.getItem('diuDarkMode');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = saved !== null ? saved === '1' : prefersDark;
    applyDarkMode(isDark);
    const btn = document.getElementById('darkModeToggle');
    if (btn) {
        btn.addEventListener('click', () => {
            const nowDark = document.documentElement.getAttribute('data-theme') === 'dark';
            applyDarkMode(!nowDark);
            localStorage.setItem('diuDarkMode', !nowDark ? '1' : '0');
        });
    }
}
document.addEventListener('DOMContentLoaded', initDarkMode);


// ── 20. APP VERSION CHECK ──
// CURRENT_APP_VERSION is a display fallback only. The real source of truth for
// "what version is this install" is the native versionCode read via
// Capacitor's App plugin below — that can't drift out of sync with what's
// actually on the device the way a hand-maintained JS constant can.
const CURRENT_APP_VERSION = '1.0.0';
let _installedVersionCode = null; // filled in once we can read it natively

async function getInstalledVersionCode() {
    if (_installedVersionCode !== null) return _installedVersionCode;
    try {
        if (!window.Capacitor?.isNativePlatform?.() || !Capacitor.Plugins?.App) return null;
        const info = await Capacitor.Plugins.App.getInfo();
        _installedVersionCode = parseInt(info.build, 10);
        return _installedVersionCode;
    } catch (e) {
        return null; // e.g. running in a plain browser preview — skip gating
    }
}

async function checkAppVersion() {
    const installedCode = await getInstalledVersionCode();
    db.collection('app_settings').doc('version').get()
        .then(doc => {
            if (!doc.exists) return;
            const data      = doc.data();
            const latest    = data.version || null;
            const minCode   = Number.isFinite(data.minVersionCode) ? data.minVersionCode : null;
            const latestCode= Number.isFinite(data.latestVersionCode) ? data.latestVersionCode : null;
            const changelog = Array.isArray(data.changelog) && data.changelog.length ? data.changelog : null;
            const latestNotes = changelog ? changelog[changelog.length - 1].notes : (data.notes || 'A new version is available with improvements.');
            const storeUrl  = data.playStoreUrl || 'https://play.google.com/store/apps/details?id=bd.edu.diu.library';

            // Can't verify installed versionCode (browser preview, or plugin unavailable) → never force-block,
            // fall back to the old "does the label differ" banner so this still works during development.
            if (installedCode === null) {
                if (latest && latest !== CURRENT_APP_VERSION) showUpdateBanner(latest, latestNotes, storeUrl);
                return;
            }

            if (minCode !== null && installedCode < minCode) {
                showForceUpdateOverlay(latest, latestNotes, storeUrl, installedCode, minCode);
                return;
            }
            // Already blocking from an earlier check this session? Clear it now that we're compliant.
            const existingBlock = document.getElementById('forceUpdateOverlay');
            if (existingBlock) existingBlock.remove();

            if (latestCode !== null && installedCode < latestCode) {
                showUpdateBanner(latest, latestNotes, storeUrl);
            }
        }).catch(() => {});
}

function showUpdateBanner(version, notes, storeUrl) {
    if (document.getElementById('updateBanner')) return;
    const banner = document.createElement('div');
    banner.id = 'updateBanner';
    banner.style.cssText = 'position:fixed;bottom:74px;left:12px;right:12px;background:#001a3e;color:white;border-radius:16px;padding:14px 16px;z-index:99997;display:flex;align-items:center;gap:12px;box-shadow:0 8px 28px rgba(0,0,0,0.35);animation:versionBannerIn 0.4s cubic-bezier(0.34,1.56,0.64,1) both;';
    banner.innerHTML = `
        <div style="background:#f59e0b;width:38px;height:38px;border-radius:11px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
            <i class="fa-solid fa-arrow-up-from-bracket" style="color:#001a3e;font-size:15px;"></i>
        </div>
        <div style="flex:1;min-width:0;">
            <div style="font-size:13px;font-weight:800;">Update Available${version ? ' — v' + escapeHtml(version) : ''}</div>
            <div style="font-size:11px;color:rgba(255,255,255,0.65);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(notes)}</div>
        </div>
        <button id="bannerUpdateNowBtn" aria-label="Update now" style="background:#f59e0b;border:none;color:#001a3e;width:34px;height:34px;border-radius:50%;cursor:pointer;font-size:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0;"><i class="fa-solid fa-arrow-right"></i></button>
        <button id="dismissUpdateBanner" aria-label="Dismiss" style="background:rgba(255,255,255,0.12);border:none;color:white;width:28px;height:28px;border-radius:50%;cursor:pointer;font-size:15px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">✕</button>`;
    document.body.appendChild(banner);
    if (!document.getElementById('versionBannerKeyframes')) {
        const style = document.createElement('style');
        style.id = 'versionBannerKeyframes';
        style.textContent = '@keyframes versionBannerIn{from{transform:translateY(120%);opacity:0}to{transform:translateY(0);opacity:1}}';
        document.head.appendChild(style);
    }
    document.getElementById('dismissUpdateBanner').addEventListener('click', () => banner.remove());
    document.getElementById('bannerUpdateNowBtn').addEventListener('click', () => openExternalUrl(storeUrl));
}

function showForceUpdateOverlay(version, notes, storeUrl, installedCode, minCode) {
    let overlay = document.getElementById('forceUpdateOverlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'forceUpdateOverlay';
        overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:#001233;z-index:999999;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:32px 28px;box-sizing:border-box;text-align:center;';
        document.body.appendChild(overlay);
    }
    overlay.innerHTML = `
        <div style="width:78px;height:78px;border-radius:22px;background:rgba(245,158,11,0.15);display:flex;align-items:center;justify-content:center;margin-bottom:22px;">
            <i class="fa-solid fa-rocket" style="font-size:32px;color:#f59e0b;"></i>
        </div>
        <div style="font-size:19px;font-weight:800;color:#ffffff;margin-bottom:8px;">Update Required</div>
        <div style="font-size:13px;color:#94a3b8;line-height:1.6;max-width:320px;margin-bottom:18px;">
            A required update is available for DIU Library. Please update to keep using the app.
        </div>
        <div style="background:#1e2132;border:1px solid #2d3748;border-radius:14px;padding:14px 16px;max-width:340px;width:100%;margin-bottom:22px;text-align:left;">
            <div style="font-size:11px;font-weight:800;color:#f59e0b;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">What's new${version ? ' in v' + escapeHtml(version) : ''}</div>
            <div style="font-size:13px;color:#e2e8f0;line-height:1.5;">${escapeHtml(notes)}</div>
        </div>
        <button id="forceUpdateNowBtn" style="background:#f59e0b;color:#001233;border:none;width:100%;max-width:340px;padding:14px;border-radius:12px;font-weight:800;font-size:14px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;">
            <i class="fa-solid fa-arrow-up-from-bracket"></i> Update Now
        </button>
        <div style="font-size:10px;color:#4a5568;margin-top:14px;">Installed version code ${installedCode} · minimum required ${minCode}</div>`;
    document.getElementById('forceUpdateNowBtn').addEventListener('click', () => openExternalUrl(storeUrl));
}

document.addEventListener('DOMContentLoaded', checkAppVersion);
// Re-check immediately when the app returns to the foreground, so anyone who's
// been sitting on an old version gets caught the moment they come back — not
// just on a cold start.
if (window.Capacitor?.Plugins?.App) {
    Capacitor.Plugins.App.addListener('appStateChange', ({ isActive }) => {
        if (isActive) checkAppVersion();
    });
}


// ── e-BOOKS SHOWCASE ──
const EBOOK_BASE = 'https://library.daffodilvarsity.edu.bd/images/book/';
const EBOOK_COVERS = [
    'e462e70af078553e563226f1653010b5.jpg',
    'b4d69f5b18d5c484714772a8e0823450.jpg',
    'f043c5c9fc52d3adef3218b8a0bc1719.jpg',
    '3f7381b44528f0c94913d1bf49c18949.jpg',
    '74550ba98aa3d5a6e794df920400efc3.jpg',
    '30027b7062336fa9e9fe601069ecb175.jpg',
    '1a6ac6e14cc1f1bfc9c8e66b212a316b.jpg',
    '12440f22d53a9aac13dee7e5f496ba47.jpg',
    'c427fa2a2bb23ae9f8b923e4d5384a7e.jpg',
    '58b4ea6226ad3b28b22fb118348188d6.jpg',
    '7f75ccfbfaaddff1eff6dd80bc5f617a.jpg',
    '59fb2abc4b397852dd884509cce0d29c.jpg',
    '655f0aebbbd8f2d290fffbfe9ea142ae.jpg',
    'd6433e195c6f268d436bf379d4374ee2.jpg',
    '5281e6cd5cc6b377089d0dd4f733fdb4.jpg',
    'f316dacca43eee601143e63df943272e.jpg',
    '18434d52464e48571e70f520bd906418.jpg',
    'b260a046cead2676689e7012e9610e9a.jpg',
    '87591943bc136fe63b54e47184e25a9a.jpg',
    '37424e77ee0149aa2f7f2773372a668c.jpg',
    '529f1a9c1e3762246c8dcecffa05e81c.jpg',
    'a3c5b4419d61c042217730d25ad47830.jpg',
    '77e9c683d4f2fc82257c6a487a76f496.jpg',
    'c9bf454ad641828b695d7e86520f46d3.jpg',
    '8de95b814f021318b72334e4be328c93.png',
    '3dacc4e5a249acc2a262635498f1e822.png',
];
const EBOOK_LOGIN_URL = 'https://archives.daffodilvarsity.edu.bd/login';

function renderEBooks() {
    const grid = document.getElementById('eBooksGrid');
    if (!grid) return;
    // Switch container to horizontal scroll row (matches new arrivals)
    grid.style.cssText = 'display:flex;gap:10px;overflow-x:auto;padding-bottom:8px;-webkit-overflow-scrolling:touch;scrollbar-width:none;';
    grid.innerHTML = EBOOK_COVERS.map(f => `
        <div class="ebook-cover-card" style="flex-shrink:0;width:100px;cursor:pointer;" data-url="${EBOOK_LOGIN_URL}">
            <div style="width:100px;height:140px;border-radius:10px;overflow:hidden;box-shadow:0 4px 14px rgba(0,0,0,0.15);background:#f1f5f9;transition:transform 0.15s,box-shadow 0.15s;">
                <img class="ebook-cover-img" src="${EBOOK_BASE}${f}" loading="lazy" alt="e-Book cover"
                     style="width:100%;height:100%;object-fit:cover;">
            </div>
        </div>`).join('');
    grid.querySelectorAll('.ebook-cover-img').forEach(img => {
        img.onerror = function() { this.parentElement.style.background = '#e2e8f0'; };
    });
    grid.querySelectorAll('.ebook-cover-card').forEach(card => {
        card.addEventListener('click', () => openExternalUrl(card.dataset.url));
        card.addEventListener('touchstart', () => {
            card.querySelector('div').style.transform = 'scale(0.95)';
            card.querySelector('div').style.boxShadow = '0 2px 8px rgba(0,0,0,0.2)';
        }, { passive: true });
        card.addEventListener('touchend', () => {
            card.querySelector('div').style.transform = '';
            card.querySelector('div').style.boxShadow = '0 4px 14px rgba(0,0,0,0.15)';
        }, { passive: true });
    });
}

document.addEventListener('DOMContentLoaded', () => {
    const eBooksOverlay   = document.getElementById('eBooksOverlay');
    const closeEBooksBtn  = document.getElementById('closeEBooksBtn');
    const eBooksViewAllBtn= document.getElementById('eBooksViewAllBtn');
    if (closeEBooksBtn)   closeEBooksBtn.addEventListener('click',   () => eBooksOverlay.style.display = 'none');
    if (eBooksOverlay)    eBooksOverlay.addEventListener('click',    e  => { if (e.target === eBooksOverlay) eBooksOverlay.style.display = 'none'; });
    if (eBooksViewAllBtn) eBooksViewAllBtn.addEventListener('click', () => openExternalUrl('https://archives.daffodilvarsity.edu.bd/login'));
    window.openEBooksOverlay = () => { if (eBooksOverlay) { eBooksOverlay.style.display = 'flex'; renderEBooks(); } };

    // ── RESEARCH SUPPORT OVERLAY ──
    const rsOverlay = document.getElementById('researchSupportOverlay');
    const closeRsBtn = document.getElementById('closeResearchSupportBtn');
    if (closeRsBtn) closeRsBtn.addEventListener('click', () => rsOverlay.style.display = 'none');
    if (rsOverlay)  rsOverlay.addEventListener('click', e => { if (e.target === rsOverlay) rsOverlay.style.display = 'none'; });
    const rsLinks = {
        rsLiteratureBtn: 'openDatabase',
        rsCitationBtn:   () => openExternalUrl('https://library.daffodilvarsity.edu.bd/content/citation-styles'),
        rsTurnitinBtn:   () => { rsOverlay.style.display='none'; document.getElementById('turnitinOverlay')?.style.setProperty('display','flex'); },
        rsMendeleyBtn:   () => { rsOverlay.style.display='none'; document.getElementById('referenceOverlay')?.style.setProperty('display','flex'); },
        rsConsultBtn:    () => openExternalUrl('mailto:librarian@daffodilvarsity.edu.bd?subject=Research Consultation Request'),
        rsDatasetBtn:    () => openExternalUrl('https://datasetsearch.research.google.com/'),
        rsAuthorBtn:     () => openExternalUrl("https://library.daffodilvarsity.edu.bd/content/author's-guide"),
    };
    Object.entries(rsLinks).forEach(([id, action]) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('click', () => {
            if (action === 'openDatabase') { rsOverlay.style.display='none'; openDatabaseBrowser(); }
            else action();
        });
    });
    window.openResearchSupport = () => { if (rsOverlay) rsOverlay.style.display = 'flex'; };

    // ── ENGLISH LEARNING OVERLAY ──
    const elOverlay     = document.getElementById('englishLearningOverlay');
    const closeElBtn    = document.getElementById('closeEnglishLearningBtn');
    if (closeElBtn) closeElBtn.addEventListener('click', () => elOverlay.style.display = 'none');
    if (elOverlay)  elOverlay.addEventListener('click', e => { if (e.target === elOverlay) elOverlay.style.display = 'none'; });
    const elLinks = {
        elVoiceLibBtn:       'https://library.daffodilvarsity.edu.bd/resource/voice-library',
        elBritishCouncilBtn: 'https://www.britishcouncil.org/english/learn-online',
        elCourseraBtn:       'https://www.coursera.org/search?query=english',
        elBbcBtn:            'https://www.bbc.co.uk/learningenglish/',
        elDuolingoBtn:       'https://www.duolingo.com/',
        elIeltsBtn:          'https://www.ielts.org/for-test-takers/preparation',
        elToeflBtn:          'https://www.ets.org/toefl/test-takers/ibt/prepare.html',
    };
    Object.entries(elLinks).forEach(([id, url]) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', () => openExternalUrl(url));
    });
    window.openEnglishLearning = () => { if (elOverlay) elOverlay.style.display = 'flex'; };
});


// ═══════════════════════════════════════════════════════
// DIU INSTITUTIONAL REPOSITORY (DSpace 5.10)
// ═══════════════════════════════════════════════════════

const DSPACE_BASE = 'http://dspace.daffodilvarsity.edu.bd:8080';

const DSPACE_COMMUNITY_LABELS = {
    '123456789/7':     'DIU Journals',
    '123456789/9':     'Journal of Business & Economics',
    '123456789/10':    'Journal of Business & Entrepreneurship',
    '123456789/8':     'Journal of Health & Life Sciences',
    '123456789/11':    'Journal of Humanities & Social Science',
    '123456789/12':    'Journal of Science & Technology',
    '123456789/1':     'Faculty Publications',
    '123456789/4':     'Articles',
    '123456789/5':     'Proceedings',
    '123456789/6':     'Reviews',
    '123456789/15215': 'Conference Papers',
    '123456789/2':     'Book Chapters',
    '123456789/16':    'Faculty of Science & IT',
    '123456789/34':    'CSE',
    '123456789/36':    'Software Engineering',
    '123456789/38':    'MCT',
    '123456789/35':    'CIS',
    '123456789/15':    'Faculty of Business',
    '123456789/26':    'Business Administration',
    '123456789/17':    'Faculty of Engineering',
    '123456789/42':    'EEE',
    '123456789/41':    'Textile Engineering',
    '123456789/44':    'Civil Engineering',
    '123456789/18':    'Health & Life Sciences',
    '123456789/31':    'Pharmacy',
    '123456789/33':    'Nutrition & Food Engineering',
    '123456789/19':    'Humanities & Social Science',
    '123456789/45':    'English',
    '123456789/46':    'Law',
    '123456789/47':    'Journalism',
    '123456789/11352': 'DIU Conferences',
    '123456789/25':    'News Clippings',
};

// ── CORS proxy fetch (reusing same proxy chain as Koha) ──
const REPO_PROXIES = [
    'https://api.allorigins.win/raw?url=',
    'https://api.codetabs.com/v1/proxy?quest=',
    'https://corsproxy.io/?url=',
];

async function repoFetch(targetUrl) {
    for (const proxy of REPO_PROXIES) {
        try {
            const resp = await fetch(proxy + encodeURIComponent(targetUrl), { signal: AbortSignal.timeout(12000) });
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            const text = await resp.text();
            if (text && text.length > 200) return text;
        } catch (e) {
            console.warn('[DSpace] proxy failed:', proxy, e.message);
        }
    }
    return null;
}

// ── SEARCH DSpace via simple-search HTML ──
let repoCurrentQuery = '';
let repoCurrentScope = '';
let repoCurrentStart = 0;
let repoCurrentSearchUrl = '';

async function searchDSpace(query, scope, start = 0) {
    repoCurrentQuery = query;
    repoCurrentScope = scope;
    repoCurrentStart = start;

    let url = `${DSPACE_BASE}/simple-search?query=${encodeURIComponent(query)}&rpp=20&etal=0&start=${start}&sort_by=score&order=desc`;
    if (scope) url += `&scope=%2F${encodeURIComponent(scope)}`;
    repoCurrentSearchUrl = url;

    return repoFetch(url);
}

// ── PARSE DSpace 5.x HTML search results ──
function parseDSpaceHTML(html) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const results = [];

    // Strategy 1: Mirage theme — .ds-artifact-item
    const artifactItems = doc.querySelectorAll('.ds-artifact-item');
    if (artifactItems.length > 0) {
        artifactItems.forEach(item => {
            const titleLink = item.querySelector('.artifact-title a, h4 a');
            if (!titleLink) return;
            const title  = titleLink.textContent.trim();
            const href   = titleLink.getAttribute('href') || '';
            const link   = href.startsWith('http') ? href : DSPACE_BASE + href;
            const handle = href.replace('/handle/', '').split('?')[0];

            const authorEl   = item.querySelector('.author');
            const dateEl     = item.querySelector('.date');
            const abstractEl = item.querySelector('.word-breaks, .artifact-description p');

            results.push({
                title,
                link,
                handle,
                authors: authorEl ? authorEl.textContent.trim() : '',
                date:    dateEl   ? dateEl.textContent.trim().substring(0,4) : '',
                abstract: abstractEl ? abstractEl.textContent.trim().substring(0,220) : '',
            });
        });
        return results;
    }

    // Strategy 2: XMLUI theme — table-based results
    const tableRows = doc.querySelectorAll('table.miscTable tr, tr.evenRow, tr.oddRow');
    if (tableRows.length > 0) {
        tableRows.forEach(row => {
            const cells  = row.querySelectorAll('td');
            if (cells.length < 2) return;
            const titleLink = cells[0].querySelector('a');
            if (!titleLink) return;
            const href  = titleLink.getAttribute('href') || '';
            results.push({
                title:   titleLink.textContent.trim(),
                link:    href.startsWith('http') ? href : DSPACE_BASE + href,
                handle:  href.replace('/handle/', '').split('?')[0],
                authors: cells[1] ? cells[1].textContent.trim() : '',
                date:    cells[2] ? cells[2].textContent.trim().substring(0,4) : '',
                abstract: '',
            });
        });
        if (results.length > 0) return results;
    }

    // Strategy 3: Generic fallback — any /handle/ link with meaningful text
    const seen  = new Set();
    const links = doc.querySelectorAll('a[href*="/handle/123456789/"]');
    links.forEach(a => {
        const href  = a.getAttribute('href') || '';
        if (seen.has(href)) return;
        const title = a.textContent.trim();
        if (title.length < 15) return;
        // skip navigation elements
        if (a.closest('nav, .breadcrumb, .sidebar, #ds-main-menu, .ds-options-head, .pagination')) return;
        seen.add(href);
        const link = href.startsWith('http') ? href : DSPACE_BASE + href;
        // try to find sibling author/date text
        const parent = a.closest('li, tr, div.artifact-description');
        const authorEl = parent ? parent.querySelector('.author, td:nth-child(2)') : null;
        const dateEl   = parent ? parent.querySelector('.date, td:nth-child(3)') : null;
        results.push({
            title,
            link,
            handle: href.replace('/handle/', '').split('?')[0],
            authors:  authorEl ? authorEl.textContent.trim() : '',
            date:     dateEl   ? dateEl.textContent.trim().substring(0,4) : '',
            abstract: '',
        });
    });
    return results.slice(0, 20);
}

// ── PARSE DSpace RSS 2.0 ──
function parseDSpaceRSS(xml) {
    try {
        const parser = new DOMParser();
        const doc    = parser.parseFromString(xml, 'text/xml');
        const items  = [];
        doc.querySelectorAll('item').forEach(item => {
            const title = item.querySelector('title')?.textContent?.trim() || '';
            const link  = item.querySelector('link')?.textContent?.trim()  || '';
            // dc:creator or dc:contributor
            const authorEl = item.querySelector('creator') || item.querySelector('contributor') || item.querySelector('author');
            const dateEl   = item.querySelector('date')    || item.querySelector('pubDate');
            const descEl   = item.querySelector('description');
            items.push({
                title,
                link: link || '',
                handle: link.replace(DSPACE_BASE + '/handle/', '').split('?')[0],
                authors:  authorEl ? authorEl.textContent.trim() : '',
                date:     dateEl   ? dateEl.textContent.trim().substring(0,10) : '',
                abstract: descEl   ? descEl.textContent.trim().substring(0,220).replace(/<[^>]+>/g,'') : '',
            });
        });
        return items;
    } catch (e) {
        console.warn('[DSpace] RSS parse error:', e);
        return [];
    }
}

// ── RENDER a single result card ──
function renderRepoCard(item, colorAccent) {
    const accent  = colorAccent || '#001a3e';
    const initial = item.title ? escapeHtml(item.title.charAt(0).toUpperCase()) : 'D';
    const year    = item.date ? item.date.substring(0,4) : '';
    const abstract= item.abstract ? `<div style="font-size:11px;color:#94a3b8;line-height:1.4;margin-top:4px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${escapeHtml(item.abstract)}</div>` : '';
    const authors = item.authors ? `<span style="color:#64748b;font-size:10px;">${escapeHtml(item.authors.substring(0,60))}${item.authors.length>60?'…':''}</span>` : '';
    const yearBadge= year ? `<span style="background:#f1f5f9;color:#64748b;font-size:10px;font-weight:700;padding:2px 7px;border-radius:4px;flex-shrink:0;">${escapeHtml(year)}</span>` : '';

    const card = document.createElement('div');
    card.style.cssText = 'background:white;border-radius:12px;padding:12px 14px;cursor:pointer;border:1px solid #f0f4f8;transition:box-shadow 0.15s;';
    card.innerHTML = `
        <div style="display:flex;align-items:flex-start;gap:10px;">
            <div style="width:34px;height:34px;border-radius:9px;background:${accent}18;display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:13px;font-weight:800;color:${accent};">${initial}</div>
            <div style="flex:1;min-width:0;">
                <div style="font-size:12px;font-weight:700;color:#1e293b;line-height:1.4;margin-bottom:3px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${escapeHtml(item.title)}</div>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">${authors}${yearBadge}</div>
                ${abstract}
            </div>
        </div>`;
    card.addEventListener('click', () => openExternalUrl(item.link || `${DSPACE_BASE}/handle/${item.handle}`));
    card.addEventListener('touchstart', () => card.style.boxShadow = '0 4px 14px rgba(0,0,0,0.1)', { passive:true });
    card.addEventListener('touchend',   () => card.style.boxShadow = '',                              { passive:true });
    return card;
}

// ── LOAD recent journals from RSS ──
async function loadRepoRecentJournals() {
    const container = document.getElementById('repoRecentJournals');
    if (!container) return;

    const rssUrl = `${DSPACE_BASE}/feed/rss_2.0/123456789/7`;
    const xml    = await repoFetch(rssUrl);
    if (!xml || !xml.includes('<item>')) {
        container.innerHTML = '<div style="font-size:12px;color:#94a3b8;padding:12px;text-align:center;">Could not load recent publications — tap "Browse Full Repository" to view online.</div>';
        return;
    }
    const items = parseDSpaceRSS(xml).slice(0, 6);
    container.innerHTML = '';
    items.forEach(item => container.appendChild(renderRepoCard(item, '#7c3aed')));
}

// ── MAIN SEARCH HANDLER ──
async function runRepoSearch(query, scope, start) {
    const browseView = document.getElementById('repoBrowseView');
    const searchView = document.getElementById('repoSearchView');
    const statusEl   = document.getElementById('repoSearchStatus');
    const listEl     = document.getElementById('repoResultsList');
    const loadMoreEl = document.getElementById('repoLoadMore');
    const fallbackEl = document.getElementById('repoSearchFallback');
    const openSearchBtn = document.getElementById('repoOpenSearchBtn');
    if (!browseView || !searchView) return;

    // Switch to search view
    browseView.style.display = 'none';
    searchView.style.display = 'block';

    if (start === 0) {
        listEl.innerHTML = '';
        loadMoreEl.style.display = 'none';
        fallbackEl.style.display = 'none';
        statusEl.innerHTML = `<div style="display:flex;align-items:center;gap:8px;"><div class="repo-spin" style="width:14px;height:14px;border:2px solid #e2e8f0;border-top-color:#001a3e;border-radius:50%;animation:repoSpin 0.7s linear infinite;flex-shrink:0;"></div>Searching DSpace for "<strong>${escapeHtml(query)}</strong>"…</div>`;
    } else {
        statusEl.textContent = 'Loading more results…';
    }

    // Ensure spin animation exists
    if (!document.getElementById('repoSpinStyle')) {
        const s = document.createElement('style');
        s.id = 'repoSpinStyle';
        s.textContent = '@keyframes repoSpin{to{transform:rotate(360deg)}}';
        document.head.appendChild(s);
    }

    const scopeLabel = scope ? (DSPACE_COMMUNITY_LABELS[scope] || 'selected community') : 'All DSpace';
    const html = await searchDSpace(query, scope, start);

    if (!html) {
        statusEl.innerHTML = `<span style="color:#dc2626;">⚠ Could not reach DSpace repository. Check your connection.</span>`;
        fallbackEl.style.display = 'block';
        if (openSearchBtn) {
            openSearchBtn.onclick = () => openExternalUrl(`${DSPACE_BASE}/simple-search?query=${encodeURIComponent(query)}`);
        }
        return;
    }

    const results = parseDSpaceHTML(html);
    const accentMap = {
        '123456789/7':'#7c3aed','123456789/1':'#1d4ed8','123456789/16':'#7c3aed',
        '123456789/15':'#d97706','123456789/17':'#dc2626','123456789/18':'#16a34a',
        '123456789/19':'#0891b2',
    };
    const accent = accentMap[scope] || '#001a3e';

    if (results.length === 0) {
        statusEl.innerHTML = `No results found for "<strong>${escapeHtml(query)}</strong>" in ${scopeLabel}.`;
        fallbackEl.style.display = 'block';
        if (openSearchBtn) {
            openSearchBtn.onclick = () => openExternalUrl(`${DSPACE_BASE}/simple-search?query=${encodeURIComponent(query)}&scope=${encodeURIComponent('/'+scope)}`);
        }
        return;
    }

    statusEl.innerHTML = `Found results for "<strong>${escapeHtml(query)}</strong>" in ${scopeLabel}`;
    results.forEach(item => listEl.appendChild(renderRepoCard(item, accent)));

    // Show load more if we got a full page (likely more)
    if (results.length >= 18) {
        loadMoreEl.style.display = 'block';
    }
    if (openSearchBtn) {
        openSearchBtn.onclick = () => openExternalUrl(`${DSPACE_BASE}/simple-search?query=${encodeURIComponent(query)}`);
    }
    fallbackEl.style.display = 'block'; // Always show "open in browser" as secondary option
}

// ── REPOSITORY OVERLAY INIT ──
document.addEventListener('DOMContentLoaded', () => {
    const overlay         = document.getElementById('repositoryOverlay');
    const closeBtn        = document.getElementById('closeRepositoryBtn');
    const searchInput     = document.getElementById('repoSearchInput');
    const searchBtn       = document.getElementById('repoSearchBtn');
    const openWebsiteBtn  = document.getElementById('repoOpenWebsiteBtn');
    const loadMoreBtn     = document.getElementById('repoLoadMoreBtn');
    const browseView      = document.getElementById('repoBrowseView');
    const searchView      = document.getElementById('repoSearchView');

    if (!overlay) return;

    // Close handlers
    if (closeBtn)       closeBtn.addEventListener('click',   () => closeRepoOverlay());
    overlay.addEventListener('click', e => { if (e.target === overlay) closeRepoOverlay(); });
    if (openWebsiteBtn) openWebsiteBtn.addEventListener('click', () => openExternalUrl(`${DSPACE_BASE}/community-list`));

    // Scope chip selection
    const scopeChips = overlay.querySelectorAll('.repo-scope-chip');
    scopeChips.forEach(chip => {
        chip.addEventListener('click', () => {
            scopeChips.forEach(c => {
                c.classList.remove('active');
                c.style.background    = 'transparent';
                c.style.color         = 'rgba(255,255,255,0.8)';
                c.style.borderColor   = 'rgba(255,255,255,0.35)';
            });
            chip.classList.add('active');
            chip.style.background  = 'white';
            chip.style.color       = '#001a3e';
            chip.style.borderColor = 'rgba(255,255,255,0.9)';
            // Re-run search if already in search view
            if (searchView && searchView.style.display !== 'none' && repoCurrentQuery) {
                runRepoSearch(repoCurrentQuery, chip.dataset.scope, 0);
            }
        });
    });

    // Search handler
    function doSearch() {
        const q     = searchInput?.value.trim() || '';
        const scope = overlay.querySelector('.repo-scope-chip.active')?.dataset.scope ?? '';
        if (!q) return;
        runRepoSearch(q, scope, 0);
    }

    if (searchBtn)  searchBtn.addEventListener('click', doSearch);
    if (searchInput) {
        searchInput.addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(); });
    }

    // Load more
    if (loadMoreBtn) {
        loadMoreBtn.addEventListener('click', () => {
            const scope = overlay.querySelector('.repo-scope-chip.active')?.dataset.scope ?? '';
            runRepoSearch(repoCurrentQuery, scope, repoCurrentStart + 20);
        });
    }

    // Journal cards — browse community by opening DSpace page directly
    overlay.querySelectorAll('.repo-journal-card').forEach(card => {
        card.addEventListener('click', () => {
            const handle = card.dataset.handle;
            openExternalUrl(`${DSPACE_BASE}/handle/${handle}`);
        });
        card.addEventListener('touchstart', () => card.style.background = '#f8fafc', { passive:true });
        card.addEventListener('touchend',   () => card.style.background = 'white',   { passive:true });
    });

    // Community tiles
    overlay.querySelectorAll('.repo-community-tile').forEach(tile => {
        tile.addEventListener('click', () => {
            const handle = tile.dataset.handle;
            openExternalUrl(`${DSPACE_BASE}/handle/${handle}`);
        });
        tile.addEventListener('touchstart', () => tile.style.background = '#f8fafc', { passive:true });
        tile.addEventListener('touchend',   () => tile.style.background = 'white',   { passive:true });
    });

    // Global opener
    window.openRepositoryOverlay = () => {
        overlay.style.display = 'flex';
        if (browseView)  browseView.style.display = 'block';
        if (searchView)  searchView.style.display = 'none';
        if (searchInput) searchInput.value = '';
        loadRepoRecentJournals();
    };

    function closeRepoOverlay() {
        overlay.style.display = 'none';
        if (browseView)  browseView.style.display = 'block';
        if (searchView)  searchView.style.display = 'none';
        repoCurrentQuery = '';
    }
});



// ═══════════════════════════════════════════════════════
// INLINE REPOSITORY SEARCH (inside search modal)
// ═══════════════════════════════════════════════════════
async function runInlineRepoSearch(query, scope) {
    const statusEl  = document.getElementById('inlineRepoStatus');
    const resultsEl = document.getElementById('inlineRepoResults');
    const tipEl     = document.getElementById('inlineRepoTip');
    if (!statusEl || !resultsEl) return;

    tipEl && (tipEl.style.display = 'none');
    resultsEl.innerHTML = '';
    statusEl.innerHTML  = '<i class="fa-solid fa-spinner fa-spin" style="color:#001a3e;"></i> Searching DSpace…';

    const scopeLabel = scope ? (DSPACE_COMMUNITY_LABELS[scope] || scope) : 'All DSpace';
    const html = await searchDSpace(query, scope, 0);

    if (!html) {
        statusEl.innerHTML = '⚠ Could not reach DSpace. Check your connection or try again.';
        resultsEl.innerHTML = `<div style="margin-top:10px;"><button class="dspace-fallback-btn" data-href="http://dspace.daffodilvarsity.edu.bd:8080/simple-search?query=${encodeURIComponent(query)}" style="width:100%;padding:12px;background:#001a3e;color:white;border:none;border-radius:12px;font-size:12px;font-weight:700;cursor:pointer;">Open search in browser instead</button></div>`;
        resultsEl.querySelector('.dspace-fallback-btn')?.addEventListener('click', function() { openExternalUrl(this.dataset.href); });
        return;
    }

    const results = parseDSpaceHTML(html);
    const accentMap = {
        '123456789/7':'#7c3aed','123456789/1':'#1d4ed8','123456789/16':'#7c3aed',
        '123456789/15':'#d97706','123456789/17':'#dc2626','123456789/18':'#16a34a','123456789/19':'#0891b2',
    };
    const accent = accentMap[scope] || '#001a3e';

    if (results.length === 0) {
        statusEl.innerHTML = `No results for "<strong>${escapeHtml(query)}</strong>" in ${scopeLabel}.`;
        resultsEl.innerHTML = `<div style="margin-top:10px;"><button class="dspace-fallback-btn" data-href="http://dspace.daffodilvarsity.edu.bd:8080/simple-search?query=${encodeURIComponent(query)}" style="width:100%;padding:12px;background:#001a3e;color:white;border:none;border-radius:12px;font-size:12px;font-weight:700;cursor:pointer;">Open full search in browser</button></div>`;
        resultsEl.querySelector('.dspace-fallback-btn')?.addEventListener('click', function() { openExternalUrl(this.dataset.href); });
        return;
    }

    statusEl.innerHTML = `<strong>${results.length}</strong> results in ${scopeLabel}`;
    results.forEach(item => resultsEl.appendChild(renderRepoCard(item, accent)));

    // "See more" button
    const moreBtn = document.createElement('button');
    moreBtn.style.cssText = 'width:100%;margin-top:10px;padding:12px;background:#f1f5f9;color:#475569;border:none;border-radius:12px;font-size:12px;font-weight:700;cursor:pointer;';
    moreBtn.textContent   = 'Open full results in DSpace →';
    moreBtn.addEventListener('click', () => openExternalUrl(`http://dspace.daffodilvarsity.edu.bd:8080/simple-search?query=${encodeURIComponent(query)}`));
    resultsEl.appendChild(moreBtn);
}


// ═══════════════════════════════════════════════════════
// E-LIBRARY FEATURED BOOKS SLIDESHOW (Home screen)
// ═══════════════════════════════════════════════════════
function initElibSlideshow() {
    const slideshowEl = document.getElementById('elibSlideshow');
    const dotsEl      = document.getElementById('elibDots');
    const allBtn      = document.getElementById('eBooksAllBtn');

    if (!slideshowEl || typeof EBOOK_COVERS === 'undefined' || !EBOOK_COVERS.length) return;

    const BOOKS_PER_SLIDE = 4;

    // Group covers into chunks of 4
    const chunks = [];
    for (let i = 0; i < EBOOK_COVERS.length; i += BOOKS_PER_SLIDE) {
        chunks.push(EBOOK_COVERS.slice(i, i + BOOKS_PER_SLIDE));
    }

    // Build slides — each slide shows 4 books side by side
    chunks.forEach((group, slideIdx) => {
        const slide = document.createElement('div');
        slide.className = 'elib-slide';
        slide.addEventListener('click', () => openExternalUrl(EBOOK_LOGIN_URL));

        group.forEach(filename => {
            const cover = document.createElement('div');
            cover.className = 'elib-book-cover';
            const img = document.createElement('img');
            img.src      = EBOOK_BASE + filename;
            img.alt      = 'E-Book cover';
            img.loading  = slideIdx === 0 ? 'eager' : 'lazy';
            img.decoding = 'async';
            img.onerror  = () => { cover.style.background = '#1e293b'; };
            cover.appendChild(img);
            slide.appendChild(cover);
        });

        slideshowEl.appendChild(slide);

        // Dot per slide (not per book)
        const dot = document.createElement('div');
        dot.className = 'elib-dot' + (slideIdx === 0 ? ' active' : '');
        dotsEl.appendChild(dot);
    });

    let current = 0;
    const total = chunks.length;
    const dots  = dotsEl.querySelectorAll('.elib-dot');

    function goTo(idx) {
        current = ((idx % total) + total) % total;
        slideshowEl.style.transform = `translateX(-${current * 100}%)`;
        dots.forEach((d, i) => d.classList.toggle('active', i === current));
    }

    let timer = setInterval(() => goTo(current + 1), 3500);

    // Touch swipe
    let touchX = 0;
    slideshowEl.addEventListener('touchstart', e => {
        touchX = e.touches[0].clientX;
        clearInterval(timer);
    }, { passive: true });
    slideshowEl.addEventListener('touchend', e => {
        const dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 40) goTo(current + (dx < 0 ? 1 : -1));
        timer = setInterval(() => goTo(current + 1), 3500);
    }, { passive: true });

    if (allBtn) allBtn.addEventListener('click', () => window.openEBooksOverlay?.());
}

document.addEventListener('DOMContentLoaded', initElibSlideshow);