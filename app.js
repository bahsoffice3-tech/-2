// ==================== FIREBASE CONFIGURATION ====================
const firebaseConfig = {
    apiKey: "AIzaSyBrmy4wHPsvObbdl6ZEVOOJ1JvLK1xs-hw",
    authDomain: "dhumketu2-fa6f0.firebaseapp.com",
    databaseURL: "https://dhumketu2-fa6f0-default-rtdb.firebaseio.com/",
    storageBucket: "dhumketu2-fa6f0.firebasestorage.app",
    messagingSenderId: "147816672419",
    appId: "1:147816672419:web:e66ab7159d97e0ccb62316",
 };

// ==================== GLOBAL VARIABLES ====================
let CURR_USER = null;
let DB_DATA = null;
let ACTIVE_EXAM = null;
let TIMER_INT = null;
let EDITING_EXAM_ID = null;
const IMGBB_KEY = 'a6b5ca76210be29fd294f56e3681660f';

// ==================== APPLICATION INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', async () => {
    try {
        // Initialize Firebase
        if (!firebase.apps.length) {
            firebase.initializeApp(firebaseConfig);
            console.log("🔥 Firebase initialized successfully");
        }

        // Initialize Database
        await Database.initialize();
        
        // Check for saved login credentials
        await Auth.checkRememberedUser();
        
    } catch (error) {
        console.error("Application initialization error:", error);
        alert("অ্যাপ্লিকেশন লোড করতে সমস্যা হচ্ছে। দয়া করে পৃষ্ঠাটি রিফ্রেশ করুন।");
    }
});

// ==================== DATABASE MODULE ====================
const Database = {
    db: firebase.database(),

    async initialize() {
        try {
            console.log("📡 Checking database...");
            const snapshot = await this.db.ref().once('value');
            const data = snapshot.val();
            
            if (!data || !data.users || !data.config) {
                console.log("📦 Initializing database with default data...");
                await this.setupDefaultDatabase();
            } else {
                console.log("✅ Database already initialized");
                DB_DATA = data;
            }
            
            return true;
        } catch (error) {
            console.error("❌ Database initialization error:", error);
            return false;
        }
    },

    async setupDefaultDatabase() {
        const defaultData = {
            config: {
                notice: "🎉 Welcome to Dhumketu Education Platform v7.0!",
                bkash: "01700000000",
                nagad: "01800000000",
                minDep: 50,
                minWd: 100,
                lastUpdated: Date.now()
            },
            categories: {
                'cat1': 'General',
                'cat2': 'Exam',
                'cat3': 'Result',
                'cat4': 'Notice'
            },
            users: {
                'admin': {
                    name: 'System Administrator',
                    pass: '1234',
                    role: 'admin',
                    bal: 0,
                    avatar: '',
                    class: 'Admin',
                    created: Date.now(),
                    lastLogin: null
                },
                '01700000000': {
                    name: 'ডেমো শিক্ষার্থী',
                    pass: '1234',
                    role: 'student',
                    bal: 100,
                    avatar: '',
                    class: 'Class 10',
                    created: Date.now(),
                    lastLogin: null
                }
            },
            posts: {
                'post1': {
                    t: 'স্বাগতম Dhumketu এ!',
                    c: 'এটি একটি ডেমো পোস্ট। আপনি এডমিন প্যানেল থেকে নতুন পোস্ট যোগ করতে পারেন।',
                    img: '',
                    link: '',
                    linkTxt: '',
                    category: 'General',
                    timestamp: Date.now()
                }
            },
            exams: {
                'exam1': {
                    title: 'Class 10 গণিত টেস্ট',
                    mode: 'Native',
                    class: 'Class 10',
                    start: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
                    end: new Date(Date.now() + 172800000).toISOString().slice(0, 16),
                    dur: 30,
                    fee: 10,
                    prize: 100,
                    giftAmount: 20,
                    questions: [
                        {
                            type: 'text',
                            val: '২ + ২ = কত?',
                            opts: ['৩', '৪', '৫', '৬'],
                            ans: 1
                        },
                        {
                            type: 'text',
                            val: '১৬-এর বর্গমূল কত?',
                            opts: ['২', '৩', '৪', '৫'],
                            ans: 2
                        }
                    ],
                    created: Date.now()
                }
            },
            library: {
                'lib1': {
                    title: 'Class 10 Mathematics PDF',
                    link: 'https://example.com/math.pdf',
                    type: 'PDF',
                    added: Date.now()
                }
            },
            txs: {},
            results: {},
            msgs: {},
            gifts: {}
        };

        try {
            await this.db.ref().set(defaultData);
            console.log("✅ Default database setup completed");
            DB_DATA = defaultData;
            return true;
        } catch (error) {
            console.error("❌ Database setup failed:", error);
            return false;
        }
    },

    async refreshData() {
        try {
            const snapshot = await this.db.ref().once('value');
            DB_DATA = snapshot.val();
            return DB_DATA;
        } catch (error) {
            console.error("Refresh data error:", error);
            return null;
        }
    }
};

// ==================== AUTHENTICATION MODULE ====================
const Auth = {
    async handleLogin() {
        const mobile = document.getElementById('loginMobile').value.trim();
        const password = document.getElementById('loginPass').value.trim();
        const remember = document.getElementById('rememberMe').checked;
        
        if (!mobile || !password) {
            alert("মোবাইল নম্বর এবং পাসওয়ার্ড দিন");
            return;
        }
        
        const btn = document.querySelector('#loginForm button');
        const originalText = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> লগইন হচ্ছে...';
        btn.disabled = true;
        
        try {
            const userSnapshot = await Database.db.ref('users/' + mobile).once('value');
            const user = userSnapshot.val();
            
            if (!user) {
                alert("❌ এই মোবাইল নম্বরে কোনো অ্যাকাউন্ট নেই");
                return;
            }
            
            if (user.pass !== password) {
                alert("❌ ভুল পাসওয়ার্ড");
                return;
            }
            
            if (remember) {
                localStorage.setItem('dhumketu_user', mobile);
                localStorage.setItem('dhumketu_pass', password);
            } else {
                localStorage.removeItem('dhumketu_user');
                localStorage.removeItem('dhumketu_pass');
            }
            
            await Database.db.ref('users/' + mobile + '/lastLogin').set(Date.now());
            
            CURR_USER = {
                id: mobile,
                ...user
            };
            
            document.getElementById('authScreen').classList.add('hidden');
            document.getElementById('app').classList.remove('hidden');
            
            if (user.role === 'admin') {
                Admin.setupAdminFeatures();
            }
            
            App.render();
            
        } catch (error) {
            console.error("❌ Login error:", error);
            alert("লগইন ত্রুটি: " + error.message);
        } finally {
            btn.innerHTML = originalText;
            btn.disabled = false;
        }
    },

    async handleAdminLogin() {
        const username = document.getElementById('adminUser').value.trim();
        const password = document.getElementById('adminPassInput').value.trim();
        
        if (!username || !password) {
            alert("অ্যাডমিন আইডি এবং পাসওয়ার্ড দিন");
            return;
        }
        
        const btn = document.querySelector('#adminForm button');
        const originalText = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> চেকিং...';
        btn.disabled = true;
        
        try {
            const userSnapshot = await Database.db.ref('users/' + username).once('value');
            const user = userSnapshot.val();
            
            if (!user) {
                alert("❌ অ্যাডমিন ইউজার খুঁজে পাওয়া যায়নি");
                return;
            }
            
            if (user.role !== 'admin') {
                alert("❌ এই ইউজার অ্যাডমিন নন");
                return;
            }
            
            if (user.pass !== password) {
                alert("❌ ভুল পাসওয়ার্ড");
                return;
            }
            
            await Database.db.ref('users/' + username + '/lastLogin').set(Date.now());
            
            CURR_USER = {
                id: username,
                ...user
            };
            
            alert("✅ অ্যাডমিন লগইন সফল!\n\nWelcome " + user.name);
            
            document.getElementById('authScreen').classList.add('hidden');
            document.getElementById('app').classList.remove('hidden');
            
            Admin.setupAdminFeatures();
            App.render();
            
        } catch (error) {
            console.error("❌ Admin login error:", error);
            alert("লগইন ত্রুটি: " + error.message);
        } finally {
            btn.innerHTML = originalText;
            btn.disabled = false;
        }
    },

    async handleRegister() {
        const name = document.getElementById('regName').value.trim();
        const className = document.getElementById('regClass').value;
        const mobile = document.getElementById('regMob').value.trim();
        const password = document.getElementById('regPass').value.trim();
        
        if (!name || !mobile || !password) {
            alert("সব তথ্য পূরণ করুন");
            return;
        }
        
        if (mobile.length !== 11 || !mobile.startsWith('01')) {
            alert("সঠিক মোবাইল নম্বর দিন (11 ডিজিট, 01 দিয়ে শুরু)");
            return;
        }
        
        const userSnapshot = await Database.db.ref('users/' + mobile).once('value');
        if (userSnapshot.exists()) {
            alert("এই মোবাইল নম্বর ইতিমধ্যে রেজিস্টার্ড");
            this.toggleForm('login');
            return;
        }
        
        const newUser = {
            name: name,
            pass: password,
            role: 'student',
            bal: 0,
            avatar: '',
            class: className,
            created: Date.now(),
            lastLogin: null
        };
        
        try {
            await Database.db.ref('users/' + mobile).set(newUser);
            alert("✅ রেজিস্ট্রেশন সফল!\n\nআপনার মোবাইল: " + mobile + "\nপাসওয়ার্ড: " + password);
            
            document.getElementById('loginMobile').value = mobile;
            document.getElementById('loginPass').value = password;
            this.toggleForm('login');
            
        } catch (error) {
            alert("রেজিস্ট্রেশন ত্রুটি: " + error.message);
        }
    },

    async checkRememberedUser() {
        const savedUser = localStorage.getItem('dhumketu_user');
        const savedPass = localStorage.getItem('dhumketu_pass');
        
        if (savedUser && savedPass) {
            document.getElementById('loginMobile').value = savedUser;
            document.getElementById('loginPass').value = savedPass;
            document.getElementById('rememberMe').checked = true;
        }
    },

    toggleForm(formType) {
        ['loginForm', 'regForm', 'adminForm'].forEach(form => {
            document.getElementById(form).classList.add('hidden');
        });
        document.getElementById(formType + 'Form').classList.remove('hidden');
    },

    togglePassword(fieldId, icon) {
        const input = document.getElementById(fieldId);
        if (input.type === 'password') {
            input.type = 'text';
            icon.classList.remove('fa-eye');
            icon.classList.add('fa-eye-slash');
        } else {
            input.type = 'password';
            icon.classList.remove('fa-eye-slash');
            icon.classList.add('fa-eye');
        }
    }
};

// ==================== UI MODULE ====================
const UI = {
    updateUserInfo() {
        if (!CURR_USER) return;
        
        document.getElementById('navName').innerText = CURR_USER.name;
        document.getElementById('profileName').innerText = CURR_USER.name;
        document.getElementById('navBal').innerText = `৳${CURR_USER.bal || 0}`;
        document.getElementById('walletBigBal').innerText = `৳${CURR_USER.bal || 0}`;
        document.getElementById('navAvatar').src = CURR_USER.avatar || 'https://via.placeholder.com/40';
        document.getElementById('profileAvatar').src = CURR_USER.avatar || 'https://via.placeholder.com/100';
        document.getElementById('profileMobile').innerText = CURR_USER.id;
        
        if (DB_DATA && DB_DATA.config) {
            document.getElementById('marqueeText').innerHTML = 
                `<i class="fas fa-bullhorn"></i> ${DB_DATA.config.notice || 'Welcome to Dhumketu'}`;
        }
    },

    renderConfig() {
        if (!DB_DATA || !DB_DATA.config) return;
        
        const config = DB_DATA.config;
        if (document.getElementById('viewBkash')) {
            document.getElementById('viewBkash').innerText = config.bkash || 'N/A';
            document.getElementById('viewNagad').innerText = config.nagad || 'N/A';
            document.getElementById('viewMinDep').innerText = config.minDep || 0;
            document.getElementById('viewMinWd').innerText = config.minWd || 0;
        }
    }
};

// ==================== NAVIGATION MODULE ====================
const Navigation = {
    currentView: 'home',

    async switchView(view, button) {
        // Update current view
        this.currentView = view;
        
        // Hide all views
        document.querySelectorAll('.view').forEach(v => {
            v.classList.add('hidden');
        });
        
        // Show selected view
        document.getElementById(`view-${view}`).classList.remove('hidden');
        
        // Update nav buttons
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        if (button) {
            button.classList.add('active');
            document.getElementById('headerTitle').innerText = button.querySelector('span').innerText;
        }
        
        // Refresh data for the view
        await this.refreshViewData(view);
    },

    async refreshViewData(view) {
        try {
            // Refresh global data
            await Database.refreshData();
            
            if (DB_DATA) {
                // Update user info
                if (DB_DATA.users && CURR_USER && DB_DATA.users[CURR_USER.id]) {
                    CURR_USER.bal = DB_DATA.users[CURR_USER.id].bal;
                    UI.updateUserInfo();
                }
                
                // Render specific view content
                switch (view) {
                    case 'home':
                        Posts.render();
                        Posts.renderCategories();
                        break;
                    case 'exam':
                        Exams.renderUserExams();
                        break;
                    case 'library':
                        Library.render();
                        break;
                    case 'wallet':
                        Wallet.renderTransactions();
                        break;
                    case 'profile':
                        Messages.renderUserMessages();
                        break;
                    case 'admin':
                        if (CURR_USER?.role === 'admin') {
                            Admin.renderDashboard();
                        }
                        break;
                }
            }
        } catch (error) {
            console.error("Refresh view data error:", error);
        }
    }
};

// ==================== POSTS MODULE ====================
const Posts = {
    async render() {
        const container = document.getElementById('postsContainer');
        if (!container) return;

        if (!DB_DATA || !DB_DATA.posts) {
            container.innerHTML = `
                <div class="card text-center p-6">
                    <i class="fas fa-newspaper fa-3x text-light mb-4"></i>
                    <p class="text-light">কোনো নিউজ বা নোটিশ নেই</p>
                </div>
            `;
            return;
        }

        const posts = DB_DATA.posts;
        container.innerHTML = '';
        
        Object.entries(posts)
            .sort(([, a], [, b]) => (b.timestamp || 0) - (a.timestamp || 0))
            .forEach(([id, post]) => {
                this.renderPost(container, id, post);
            });
    },

    renderPost(container, id, post) {
        const isEnglish = /[a-zA-Z]/.test(post.t || '') || /[a-zA-Z]/.test(post.c || '');
        const category = post.category || 'General';
        const dateStr = post.timestamp ? this.formatDate(post.timestamp) : '';

        const html = `
            <div class="post-card" data-category="${category}">
                <div class="post-header" onclick="Posts.togglePost('${id}')">
                    <div class="post-title-wrapper">
                        <span class="category-badge">${category}</span>
                        <div class="post-title-row">
                            <h3 class="post-title">${post.t || post.title || 'Untitled'}</h3>
                            ${isEnglish && (post.bnTranslation || CURR_USER?.role === 'admin') ? 
                                `<button class="translate-btn" onclick="Posts.showTranslation(event, '${id}')">বাংলা</button>` : ''}
                        </div>
                        <div class="post-date">
                            <i class="far fa-clock"></i> ${dateStr}
                        </div>
                    </div>
                    <i class="fas fa-chevron-down post-expand-icon" id="post-icon-${id}"></i>
                </div>
                
                <div class="post-content" id="post-content-${id}">
                    ${this.renderPostContent(post)}
                    ${this.renderAdminControls(id, post)}
                </div>
            </div>
        `;
        
        container.innerHTML += html;
    },

    renderPostContent(post) {
        let imgHtml = '';
        if (post.img) {
            imgHtml = `<img src="${post.img}" class="post-image" alt="Post Image">`;
        }

        let linkHtml = '';
        if (post.link) {
            linkHtml = `
                <a href="${post.link}" target="_blank" class="post-link">
                    ${post.linkTxt || 'লিংক খুলুন'} <i class="fas fa-external-link-alt"></i>
                </a>
            `;
        }

        return `
            <p class="post-text">${post.c || post.content || ''}</p>
            ${imgHtml}
            ${linkHtml}
            ${post.bnTranslation ? this.renderTranslation(post.bnTranslation, post.id) : ''}
        `;
    },

    renderTranslation(translation, postId) {
        return `
            <div class="translation-section" id="translation-${postId}">
                <div class="translation-label">
                    <i class="fas fa-language"></i> বাংলা অনুবাদ
                </div>
                <div class="translation-text">${translation}</div>
            </div>
        `;
    },

    renderAdminControls(postId, post) {
        if (CURR_USER?.role !== 'admin') return '';
        
        return `
            <div class="admin-translation-box">
                <div class="form-group">
                    <label class="admin-translation-label">বাংলা অনুবাদ যোগ/সম্পাদনা করুন</label>
                    <textarea id="admin-translation-${postId}" placeholder="বাংলা অনুবাদ লিখুন..." rows="2">${post.bnTranslation || ''}</textarea>
                </div>
                <div class="post-actions">
                    <button class="btn btn-sm btn-outline" onclick="AdminPosts.editPost('${postId}')">
                        <i class="fas fa-edit"></i> এডিট
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="AdminPosts.deletePost('${postId}')">
                        <i class="fas fa-trash"></i> ডিলিট
                    </button>
                    <button class="btn btn-sm btn-primary" onclick="AdminPosts.saveTranslation('${postId}')">
                        সেভ অনুবাদ
                    </button>
                </div>
            </div>
        `;
    },

    togglePost(postId) {
        const content = document.getElementById(`post-content-${postId}`);
        const icon = document.getElementById(`post-icon-${postId}`);
        
        content.classList.toggle('expanded');
        icon.classList.toggle('expanded');
        
        if (content.classList.contains('expanded')) {
            icon.classList.remove('fa-chevron-down');
            icon.classList.add('fa-chevron-up');
        } else {
            icon.classList.remove('fa-chevron-up');
            icon.classList.add('fa-chevron-down');
        }
    },

    showTranslation(event, postId) {
        event.stopPropagation();
        const translation = document.getElementById(`translation-${postId}`);
        const content = document.getElementById(`post-content-${postId}`);
        
        if (!content.classList.contains('expanded')) {
            this.togglePost(postId);
        }
        
        if (translation) {
            translation.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    },

    async filterPosts(category, button) {
        const buttons = document.querySelectorAll('.filter-btn');
        buttons.forEach(btn => btn.classList.remove('active'));
        button.classList.add('active');
        
        const posts = document.querySelectorAll('.post-card');
        posts.forEach(post => {
            const postCat = post.getAttribute('data-category');
            if (category === 'All' || postCat === category) {
                post.classList.remove('hidden');
            } else {
                post.classList.add('hidden');
            }
        });
    },

    async renderCategories() {
        const categories = DB_DATA?.categories || { 'def': 'General' };
        const filterContainer = document.getElementById('postFilterContainer');
        
        if (!filterContainer) return;
        
        let html = `<button class="filter-btn active" onclick="Posts.filterPosts('All', this)">সব</button>`;
        Object.values(categories).forEach(cat => {
            html += `<button class="filter-btn" onclick="Posts.filterPosts('${cat}', this)">${cat}</button>`;
        });
        
        filterContainer.innerHTML = html;
    },

    formatDate(timestamp) {
        return new Date(timestamp).toLocaleDateString('bn-BD', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }
};

// ==================== EXAMS MODULE ====================
const Exams = {
    async renderUserExams() {
        const container = document.getElementById('examList');
        if (!container || !DB_DATA || !DB_DATA.exams) return;
        
        container.innerHTML = '';
        const now = new Date();
        const userClass = CURR_USER.class || 'Class 10';
        const allResults = DB_DATA.results || {};

        const sortedExams = Object.entries(DB_DATA.exams).sort(([,a], [,b]) => {
            return new Date(b.start) - new Date(a.start);
        });

        sortedExams.forEach(([id, exam]) => {
            const examCard = this.createExamCard(id, exam, now, userClass, allResults);
            container.innerHTML += examCard;
        });

        if (sortedExams.length === 0) {
            container.innerHTML = `
                <div class="card text-center p-6">
                    <i class="fas fa-clipboard-list fa-3x text-light mb-4"></i>
                    <p class="text-light">কোনো পরীক্ষা নেই</p>
                </div>
            `;
        }
    },

    createExamCard(id, exam, now, userClass, allResults) {
        const start = new Date(exam.start);
        const end = new Date(exam.end);
        
        const status = this.getExamStatus(now, start, end);
        const statusClass = this.getStatusClass(status);
        const myResult = Object.values(allResults).find(r => r.eid === id && r.uid === CURR_USER.id);
        const isJoined = !!myResult;
        const totalParticipants = Object.values(allResults).filter(r => r.eid === id).length;

        return `
            <div class="exam-card">
                ${this.renderExamHeader(id, exam, status, statusClass)}
                ${this.renderExamBody(id, exam, status, myResult, totalParticipants)}
                ${this.renderExamFooter(id, exam, status, isJoined, myResult, userClass)}
            </div>
        `;
    },

    getExamStatus(now, start, end) {
        if (now < start) return 'Upcoming';
        if (now >= start && now <= end) return 'Live';
        return 'Ended';
    },

    getStatusClass(status) {
        const classes = {
            'Upcoming': 'status-upcoming',
            'Live': 'status-live',
            'Ended': 'status-ended'
        };
        return classes[status] || 'status-ended';
    },

    renderExamHeader(id, exam, status, statusClass) {
        return `
            <div class="exam-header">
                <div class="exam-id">
                    <i class="fas fa-graduation-cap text-primary"></i>
                    <span>${id}</span>
                </div>
                <span class="status-badge ${statusClass}">${status}</span>
            </div>
        `;
    },

    renderExamBody(id, exam, status, myResult, totalParticipants) {
        const scoreSection = myResult ? this.renderScoreSection(myResult) : '';
        const timeSection = this.renderTimeSection(exam);

        return `
            <div class="exam-body">
                <h3 class="exam-title">${exam.title}</h3>
                <div class="exam-tags">
                    <span class="exam-tag">${exam.class}</span>
                    <span class="exam-tag">Duration: ${exam.dur} min</span>
                    <span class="exam-tag">Fee: ${exam.fee > 0 ? '৳'+exam.fee : 'Free'}</span>
                    ${exam.prize > 0 ? `<span class="exam-tag">Prize: ৳${exam.prize}</span>` : ''}
                </div>
                ${scoreSection}
                ${timeSection}
            </div>
        `;
    },

    renderScoreSection(result) {
        return `
            <div class="score-box">
                <div class="score-info">
                    <div class="score-label">আপনার প্রাপ্ত নম্বর</div>
                    <div class="score-value">${result.score} / ${result.total}</div>
                </div>
                <div class="score-status">Joined</div>
            </div>
        `;
    },

    renderTimeSection(exam) {
        const startStr = new Date(exam.start).toLocaleString('en-US', {
            day: 'numeric',
            month: 'short',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });

        const endStr = new Date(exam.end).toLocaleString('en-US', {
            day: 'numeric',
            month: 'short',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });

        return `
            <div class="exam-grid">
                <div class="grid-item">
                    <div class="grid-label">Start Time</div>
                    <div class="grid-value">${startStr}</div>
                </div>
                <div class="grid-item">
                    <div class="grid-label">End Time</div>
                    <div class="grid-value">${endStr}</div>
                </div>
            </div>
        `;
    },

    renderExamFooter(id, exam, status, isJoined, myResult, userClass) {
        let buttons = '';
        
        if (status !== 'Upcoming') {
            buttons += `
                <button class="btn btn-outline btn-sm" onclick="Exams.viewLeaderboard('${id}')">
                    <i class="fas fa-users"></i> List (${Object.values(DB_DATA.results || {}).filter(r => r.eid === id).length})
                </button>
            `;
        }

        if (isJoined) {
            if (status === 'Ended') {
                buttons += `
                    <button class="btn btn-primary btn-sm" onclick="Exams.viewResult('${id}')">
                        <i class="fas fa-eye"></i> উত্তরপত্র
                    </button>
                `;
            } else {
                buttons += `
                    <button class="btn btn-outline btn-sm" disabled>
                        <i class="fas fa-check"></i> Running
                    </button>
                `;
            }
        } else {
            if (status === 'Live' && (exam.class === 'All' || exam.class === userClass)) {
                buttons += `
                    <button class="btn btn-danger btn-sm" onclick="Exams.startExam('${id}')">
                        <i class="fas fa-play"></i> Start Exam
                    </button>
                `;
            }
        }

        return `
            <div class="exam-footer">
                ${buttons}
            </div>
        `;
    },

    async startExam(examId) {
        if (!CURR_USER) return alert("Please login first");

        try {
            const snap = await Database.db.ref('exams/' + examId).once('value');
            const exam = snap.val();
            
            if (!exam) return alert("Exam not found or deleted");

            // Check time
            const now = new Date();
            const start = new Date(exam.start);
            const end = new Date(exam.end);

            if (now < start) return alert("Exam has not started yet!");
            if (now > end) return alert("Exam has ended!");

            // Check class
            const userClass = CURR_USER.class || 'Class 10';
            if (exam.class !== 'All' && exam.class !== userClass) {
                return alert(`This exam is only for ${exam.class}`);
            }

            // Check if already taken
            const resSnap = await Database.db.ref('results').orderByChild('uid').equalTo(CURR_USER.id).once('value');
            let alreadyTaken = false;
            resSnap.forEach(child => {
                if (child.val().eid === examId) alreadyTaken = true;
            });

            if (alreadyTaken) return alert("You have already taken this exam!");

            // Check fee
            if (exam.fee > 0) {
                if (CURR_USER.bal < exam.fee) return alert("Insufficient Balance! Please Deposit.");
                
                if (!confirm(`Exam Fee: ৳${exam.fee}. Do you want to continue?`)) return;
                
                await Database.db.ref('users/' + CURR_USER.id + '/bal').set(CURR_USER.bal - exam.fee);
                CURR_USER.bal -= exam.fee;
                UI.updateUserInfo();
            }

            // Start exam
            if (exam.mode === 'Google') {
                window.open(exam.link, '_blank');
            } else {
                ACTIVE_EXAM = { id: examId, ...exam };
                ExamInterface.start();
            }

        } catch (error) {
            console.error("Start exam error:", error);
            alert("Error starting exam: " + error.message);
        }
    },

    async viewResult(examId) {
        try {
            const examSnap = await Database.db.ref('exams/' + examId).once('value');
            const exam = examSnap.val();
            
            const resSnap = await Database.db.ref('results').once('value');
            const results = resSnap.val();
            
            if (!exam) throw new Error("Exam data not found!");
            if (!results) throw new Error("No results found!");

            const myRes = Object.values(results).find(r => r.eid === examId && r.uid === CURR_USER.id);
            
            if (!myRes) {
                throw new Error("আপনার রেজাল্ট খুঁজে পাওয়া যায়নি।");
            }

            Modal.showResult(exam, myRes);

        } catch (error) {
            console.error("View result error:", error);
            alert("ত্রুটি: " + error.message);
        }
    },

    async viewLeaderboard(examId) {
        try {
            const resSnap = await Database.db.ref('results').orderByChild('eid').equalTo(examId).once('value');
            const results = resSnap.val();
            const users = DB_DATA?.users || {};

            Modal.showLeaderboard(examId, results, users);

        } catch (error) {
            console.error("View leaderboard error:", error);
            alert("Error: " + error.message);
        }
    }
};

// ==================== EXAM INTERFACE MODULE ====================
const ExamInterface = {
    async start() {
        if (!ACTIVE_EXAM) return;
        
        document.getElementById('runExamTitle').innerText = ACTIVE_EXAM.title;
        this.renderQuestions();
        this.renderNavigation();
        
        Modal.showExam();
        this.startTimer((ACTIVE_EXAM.dur || 10) * 60);
        
        if (window.MathJax) {
            setTimeout(() => MathJax.typesetPromise(), 100);
        }
    },

    renderQuestions() {
        const examBody = document.getElementById('examBody');
        examBody.innerHTML = '';
        
        if (ACTIVE_EXAM.questions) {
            ACTIVE_EXAM.questions.forEach((q, i) => {
                let qContent = q.type === 'image' 
                    ? `<img src="${q.val}" class="question-image" alt="Question Image">` 
                    : `<div class="question-content math-content">${q.val}</div>`;

                let optionsHTML = '';
                if (q.opts) {
                    q.opts.forEach((opt, idx) => {
                        optionsHTML += `
                            <label class="option-label" onclick="ExamInterface.markAnswered(${i})">
                                <input type="radio" name="q${i}" value="${idx}" class="option-radio">
                                <div class="option-text math-content">${opt}</div>
                            </label>
                        `;
                    });
                }

                examBody.innerHTML += `
                    <div class="question-card" id="q-card-${i}">
                        <span class="question-number">Question ${i + 1}</span>
                        ${qContent}
                        <div class="options-grid">${optionsHTML}</div>
                    </div>
                `;
            });
        }
    },

    renderNavigation() {
        const navGrid = document.getElementById('examNavGrid');
        navGrid.innerHTML = '';
        
        if (ACTIVE_EXAM.questions) {
            ACTIVE_EXAM.questions.forEach((_, i) => {
                navGrid.innerHTML += `
                    <div class="nav-dot" id="nav-dot-${i}" 
                         onclick="document.getElementById('q-card-${i}').scrollIntoView({behavior:'smooth', block:'center'})">
                        ${i + 1}
                    </div>
                `;
            });
        }
    },

    markAnswered(index) {
        document.getElementById(`nav-dot-${index}`).classList.add('answered');
    },

    startTimer(seconds) {
        if (TIMER_INT) clearInterval(TIMER_INT);
        
        this.updateTimerDisplay(seconds);
        
        TIMER_INT = setInterval(() => {
            seconds--;
            this.updateTimerDisplay(seconds);
            if (seconds <= 0) {
                clearInterval(TIMER_INT);
                this.submit();
            }
        }, 1000);
    },

    updateTimerDisplay(seconds) {
        const minutes = Math.floor(seconds / 60);
        const secs = seconds % 60;
        document.getElementById('timerDisplay').innerText = 
            `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    },

    async submit() {
        if (!ACTIVE_EXAM) return;
        
        if (TIMER_INT) {
            clearInterval(TIMER_INT);
            TIMER_INT = null;
        }
        
        // Calculate score
        let score = 0;
        const total = ACTIVE_EXAM.questions ? ACTIVE_EXAM.questions.length : 0;
        let userAnswers = [];
        
        if (total > 0) {
            ACTIVE_EXAM.questions.forEach((q, i) => {
                const selected = document.querySelector(`input[name="q${i}"]:checked`);
                let userAns = -1;
                if (selected) userAns = parseInt(selected.value);
                userAnswers.push(userAns);
                if (userAns === parseInt(q.ans)) score++;
            });
        }
        
        const percentage = total > 0 ? Math.round((score / total) * 100) : 0;

        // Prepare result data
        const resultData = {
            uid: CURR_USER.id,
            eid: ACTIVE_EXAM.id,
            score: score,
            total: total,
            percentage: percentage,
            userAnswers: userAnswers,
            timestamp: Date.now()
        };

        try {
            // Save result
            await Database.db.ref('results').push(resultData);
            
            // Award gift if applicable
            if (ACTIVE_EXAM.giftAmount > 0) {
                const newBalance = CURR_USER.bal + ACTIVE_EXAM.giftAmount;
                await Database.db.ref('users/' + CURR_USER.id + '/bal').set(newBalance);
                CURR_USER.bal = newBalance;
                
                await Database.db.ref('gifts').push({
                    uid: CURR_USER.id,
                    eid: ACTIVE_EXAM.id,
                    amount: ACTIVE_EXAM.giftAmount,
                    reason: 'Exam Reward',
                    timestamp: Date.now()
                });
            }

            // Update local data
            if (!DB_DATA.results) DB_DATA.results = {};
            const tempKey = "temp_" + Date.now();
            DB_DATA.results[tempKey] = resultData;
            
            if (DB_DATA.users && DB_DATA.users[CURR_USER.id]) {
                DB_DATA.users[CURR_USER.id].bal = CURR_USER.bal;
            }

            alert(`সাবমিট সফল হয়েছে!\nস্কোর: ${score}/${total}`);
            
            Modal.closeAll();
            ACTIVE_EXAM = null;
            
            // Refresh UI
            UI.updateUserInfo();
            setTimeout(() => Exams.renderUserExams(), 100);

        } catch (error) {
            console.error("Submit error:", error);
            alert("Error submitting exam: " + error.message);
        }
    }
};

// ==================== LIBRARY MODULE ====================
const Library = {
    async render() {
        const container = document.getElementById('libList');
        if (!container || !DB_DATA || !DB_DATA.library) return;
        
        container.innerHTML = '';
        const library = DB_DATA.library;
        
        if (Object.keys(library).length === 0) {
            container.innerHTML = `
                <div class="card text-center p-6">
                    <i class="fas fa-book fa-3x text-light mb-4"></i>
                    <p class="text-light">কোনো লাইব্রেরি আইটেম নেই</p>
                </div>
            `;
            return;
        }
        
        Object.values(library).forEach(item => {
            const icon = item.type === 'Video' ? 'fa-video' : 'fa-file-pdf';
            const color = item.type === 'Video' ? 'danger' : 'primary';
            
            container.innerHTML += `
                <div class="card">
                    <div class="flex items-center gap-3">
                        <i class="fas ${icon} fa-2x text-${color}"></i>
                        <div class="flex-1">
                            <h4 class="font-bold">${item.title}</h4>
                            <p class="text-xs text-light">${item.type}</p>
                        </div>
                        <a href="${item.link}" target="_blank" class="btn btn-outline btn-sm">
                            Open
                        </a>
                    </div>
                </div>
            `;
        });
    }
};

// ==================== WALLET MODULE ====================
const Wallet = {
    async renderTransactions() {
        const container = document.getElementById('txHistory');
        if (!container || !DB_DATA || !DB_DATA.txs) return;
        
        container.innerHTML = '';
        const transactions = DB_DATA.txs;
        
        if (Object.keys(transactions).length === 0) {
            container.innerHTML = `
                <div class="card text-center p-6">
                    <i class="fas fa-history fa-3x text-light mb-4"></i>
                    <p class="text-light">কোনো লেনদেন ইতিহাস নেই</p>
                </div>
            `;
            return;
        }
        
        Object.entries(transactions)
            .filter(([, t]) => t.uid === CURR_USER.id)
            .sort(([, a], [, b]) => (b.timestamp || 0) - (a.timestamp || 0))
            .forEach(([id, t]) => {
                const statusClass = t.status === 'Pending' ? 'warning' : 
                                  t.status === 'Approved' ? 'success' : 'danger';
                
                container.innerHTML += `
                    <div class="transaction-card">
                        <div class="transaction-info">
                            <div class="transaction-type">${t.type}</div>
                            <div class="transaction-details">${t.method || ''} ${t.trx ? '| ' + t.trx : ''}</div>
                        </div>
                        <div class="text-right">
                            <div class="transaction-amount">৳${t.amount}</div>
                            <span class="transaction-status bg-${statusClass}-50 text-${statusClass}-700">
                                ${t.status}
                            </span>
                        </div>
                    </div>
                `;
            });
    },

    async requestDeposit() {
        const amount = parseFloat(document.getElementById('depAmt').value);
        const method = document.getElementById('depMethod').value;
        const trx = document.getElementById('depTrx').value.trim();
        
        if (!amount || amount <= 0) return alert("টাকার পরিমাণ দিন");
        if (!trx) return alert("Transaction ID দিন");
        
        const config = DB_DATA?.config || {};
        if (config.minDep && amount < config.minDep) {
            return alert(`সর্বনিম্ন ডিপোজিট: ৳${config.minDep}`);
        }
        
        try {
            await Database.db.ref('txs').push({
                uid: CURR_USER.id,
                type: 'Deposit',
                amount: amount,
                method: method,
                trx: trx,
                status: 'Pending',
                timestamp: Date.now()
            });
            
            alert("ডিপোজিট রিকোয়েস্ট পাঠানো হয়েছে!");
            Modal.closeAll();
            this.renderTransactions();
            
        } catch (error) {
            console.error("Deposit request error:", error);
            alert("Error: " + error.message);
        }
    },

    async requestWithdraw() {
        const amount = parseFloat(document.getElementById('wdAmt').value);
        const method = document.getElementById('wdMethod').value;
        const number = document.getElementById('wdNum').value.trim();
        
        if (!amount || amount <= 0) return alert("টাকার পরিমাণ দিন");
        if (!number) return alert("মোবাইল নম্বর দিন");
        
        if (CURR_USER.bal < amount) return alert("পর্যাপ্ত ব্যালেন্স নেই");
        
        const config = DB_DATA?.config || {};
        if (config.minWd && amount < config.minWd) {
            return alert(`সর্বনিম্ন উত্তোলন: ৳${config.minWd}`);
        }
        
        try {
            await Database.db.ref('txs').push({
                uid: CURR_USER.id,
                type: 'Withdraw',
                amount: amount,
                method: method,
                trx: number,
                status: 'Pending',
                timestamp: Date.now()
            });
            
            alert("উত্তোলন রিকোয়েস্ট পাঠানো হয়েছে!");
            Modal.closeAll();
            this.renderTransactions();
            
        } catch (error) {
            console.error("Withdraw request error:", error);
            alert("Error: " + error.message);
        }
    }
};

// ==================== MESSAGES MODULE ====================
const Messages = {
    async sendUserMessage() {
        const input = document.getElementById('userMsgInput');
        const text = input.value.trim();
        
        if (!text) return alert("মেসেজ লিখুন!");

        const btn = document.querySelector('#view-profile .btn');
        const oldText = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
        btn.disabled = true;

        try {
            const msgData = {
                uid: CURR_USER.id,
                name: CURR_USER.name,
                text: text,
                reply: "",
                time: Date.now()
            };

            await Database.db.ref('msgs').push(msgData);
            
            input.value = '';
            this.renderUserMessages();
            
        } catch (error) {
            console.error("Message error:", error);
            alert("মেসেজ পাঠানো যায়নি!");
        } finally {
            btn.innerHTML = oldText;
            btn.disabled = false;
        }
    },

    renderUserMessages() {
        const container = document.getElementById('userMsgList');
        if (!container || !DB_DATA || !DB_DATA.msgs) return;
        
        container.innerHTML = '';
        const messages = DB_DATA.msgs;
        
        const myMsgs = Object.entries(messages)
            .filter(([, m]) => m.uid === CURR_USER.id)
            .sort(([, a], [, b]) => b.time - a.time);

        myMsgs.forEach(([id, m]) => {
            const timeStr = new Date(m.time).toLocaleString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
                hour12: true
            });

            container.innerHTML += `
                <div class="message-card">
                    <div class="message-header">
                        <span class="message-sender">You</span>
                        <span class="message-time">${timeStr}</span>
                    </div>
                    <div class="message-text">${m.text}</div>
                    ${m.reply ? 
                        `<div class="message-reply">
                            <div class="reply-label">Admin Reply</div>
                            <div class="reply-text">${m.reply}</div>
                        </div>` :
                        `<div class="text-xs text-warning mt-1">
                            <i class="far fa-clock"></i> Waiting for reply
                        </div>`
                    }
                </div>
            `;
        });
    }
};

// ==================== PROFILE MODULE ====================
const Profile = {
    toggleEditSection() {
        const section = document.getElementById('editSection');
        section.classList.toggle('hidden');
    },

    async updateProfile() {
        const name = document.getElementById('editName').value.trim();
        const pass = document.getElementById('editPass').value.trim();
        const fileInput = document.getElementById('editPicFile');
        
        const btn = document.getElementById('btnUpdateProfile');
        const originalText = btn.innerText;
        btn.innerText = "অপেক্ষা করুন...";
        btn.disabled = true;

        try {
            let updates = {};
            let hasChanges = false;
            
            if (name && name !== CURR_USER.name) {
                updates.name = name;
                hasChanges = true;
            }
            
            if (pass && pass !== CURR_USER.pass) {
                updates.pass = pass;
                hasChanges = true;
            }
            
            if (fileInput.files.length > 0) {
                btn.innerText = "ছবি আপলোড হচ্ছে...";
                const imgUrl = await Utils.uploadImage(fileInput.files[0]);
                
                if (imgUrl) {
                    updates.avatar = imgUrl;
                    hasChanges = true;
                } else {
                    throw new Error("ছবি আপলোড ব্যর্থ হয়েছে");
                }
            }

            if (hasChanges) {
                await Database.db.ref('users/' + CURR_USER.id).update(updates);
                CURR_USER = { ...CURR_USER, ...updates };
                
                if (updates.pass && localStorage.getItem('dhumketu_pass')) {
                    localStorage.setItem('dhumketu_pass', updates.pass);
                }

                alert("✅ প্রোফাইল সফলভাবে আপডেট হয়েছে!");
                
                document.getElementById('editName').value = '';
                document.getElementById('editPass').value = '';
                document.getElementById('editPicFile').value = '';
                document.getElementById('editSection').classList.add('hidden');
                
                UI.updateUserInfo();
            }

        } catch (error) {
            console.error("Profile update error:", error);
            alert("Error: " + error.message);
        } finally {
            btn.innerText = originalText;
            btn.disabled = false;
        }
    }
};

// ==================== MODAL MODULE ====================
const Modal = {
    show(modalId) {
        const modal = document.getElementById(`modal-${modalId}`);
        if (modal) {
            modal.classList.remove('hidden');
            document.body.style.overflow = 'hidden';
        }
    },

    closeAll() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.classList.add('hidden');
        });
        document.body.style.overflow = 'auto';
        
        if (TIMER_INT) {
            clearInterval(TIMER_INT);
            TIMER_INT = null;
        }
        
        ACTIVE_EXAM = null;
    },

    showExam() {
        this.show('exam');
    },

    showResult(exam, result) {
        // Implementation for showing result modal
        console.log("Show result modal for:", exam.title);
        alert("Result feature coming soon!");
    },

    showLeaderboard(examId, results, users) {
        // Implementation for showing leaderboard modal
        console.log("Show leaderboard for exam:", examId);
        alert("Leaderboard feature coming soon!");
    }
};

// ==================== UTILITIES MODULE ====================
const Utils = {
    async uploadImage(file) {
        if (!file) return '';
        
        const formData = new FormData();
        formData.append("image", file);
        
        try {
            const response = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_KEY}`, {
                method: "POST",
                body: formData
            });
            
            const data = await response.json();
            return data.data.url;
        } catch (error) {
            console.error('Upload error:', error);
            return '';
        }
    },

    copyToClipboard(text) {
        navigator.clipboard.writeText(text).then(() => {
            alert('Copied to clipboard');
        }).catch(err => {
            console.error('Copy failed:', err);
        });
    },

    formatTime(seconds) {
        const minutes = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
};

// ==================== ADMIN MODULE ====================
const Admin = {
    setupAdminFeatures() {
        document.getElementById('navAdminBtn').classList.remove('hidden');
        console.log("🛠️ Admin features enabled for:", CURR_USER.name);
    },

    switchTab(tab) {
        // Implementation for admin tabs
        console.log("Switch to admin tab:", tab);
        alert("Admin features coming soon!");
    },

    renderDashboard() {
        // Implementation for admin dashboard
        console.log("Render admin dashboard");
    }
};

// ==================== APP MAIN MODULE ====================
const App = {
    async render() {
        if (!CURR_USER) return;
        
        console.log("🎨 Rendering app for:", CURR_USER.name);
        
        try {
            await Database.refreshData();
            
            UI.updateUserInfo();
            UI.renderConfig();
            
            // Initial render based on current view
            const currentView = Navigation.currentView;
            await Navigation.refreshViewData(currentView);
            
        } catch (error) {
            console.error("❌ Render error:", error);
        }
    },

    logoutConfirm() {
        if (confirm('আপনি কি নিশ্চিত যে লগআউট করতে চান?')) {
            this.logout();
        }
    },

    logout() {
        CURR_USER = null;
        localStorage.removeItem('dhumketu_user');
        localStorage.removeItem('dhumketu_pass');
        location.reload();
    }
};

// ==================== GLOBAL EXPORTS ====================
// Make essential functions globally available
window.Auth = Auth;
window.Navigation = Navigation;
window.Posts = Posts;
window.Exams = Exams;
window.ExamInterface = ExamInterface;
window.Modal = Modal;
window.Profile = Profile;
window.Wallet = Wallet;
window.Messages = Messages;
window.Admin = Admin;
window.App = App;

// Initialize MathJax if available
if (window.MathJax) {
    window.MathJax.typesetPromise().catch((err) => console.log('MathJax typeset error:', err));
}

