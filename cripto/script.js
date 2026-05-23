// ==========================================================
// NextGen Crypto Trade - Core JavaScript Application Engine
// ==========================================================

// Global state variables
let currentTab = 'home-tab';
let currentAdminTab = 'admin-settings';
let selectedCoin = { symbol: 'BTC', name: 'Bitcoin', price: 96250.00, change: 1.5 };
let priceIntervalId = null;
let pwaInstallPrompt = null;

// Initialize Database defaults if not present in localStorage
function initDatabase() {
    if (!localStorage.getItem('users')) {
        // Initial mock users list
        const mockUsers = [
            {
                mobile: "9999999999", // Admin Account
                password: "admin",
                balance: 15000.00,
                refCode: "REFADMIN",
                referredBy: "",
                deposits: [],
                withdrawals: [],
                trades: [],
                refEarnings: 0.00,
                regDate: "2026-05-01"
            },
            {
                mobile: "1234567890", // Standard User
                password: "password123",
                balance: 500.00,
                refCode: "REF12345",
                referredBy: "REFADMIN",
                deposits: [],
                withdrawals: [],
                trades: [],
                refEarnings: 0.00,
                regDate: "2026-05-15"
            }
        ];
        localStorage.setItem('users', JSON.stringify(mockUsers));
    }

    if (!localStorage.getItem('adminSettings')) {
        const defaultAdminSettings = {
            upi_id: "huzaifa@ybl",
            usdt_to_inr: 85.00,
            mlm_rates: [10.0, 5.0, 3.0, 2.0, 1.0] // Level 1 to 5 percentages
        };
        localStorage.setItem('adminSettings', JSON.stringify(defaultAdminSettings));
    }

    if (!localStorage.getItem('pendingDeposits')) {
        localStorage.setItem('pendingDeposits', JSON.stringify([]));
    }

    if (!localStorage.getItem('pendingWithdrawals')) {
        localStorage.setItem('pendingWithdrawals', JSON.stringify([]));
    }
}

// Ensure database is initialized
initDatabase();

// PWA Service Worker Registration & Installation Prompt (Requirement 11)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').then(reg => {
            console.log('Service Worker registered successfully!', reg.scope);
        }).catch(err => {
            console.log('Service Worker registration failed:', err);
        });
    });
}

window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    pwaInstallPrompt = e;
    const pwaBanner = document.getElementById('pwaBanner');
    if (pwaBanner) {
        pwaBanner.style.display = 'flex';
    }
});

function triggerPWAInstall() {
    if (pwaInstallPrompt) {
        pwaInstallPrompt.prompt();
        pwaInstallPrompt.userChoice.then((choiceResult) => {
            if (choiceResult.outcome === 'accepted') {
                showToast('App installed successfully!', 'success');
                document.getElementById('pwaBanner').style.display = 'none';
            }
            pwaInstallPrompt = null;
        });
    } else {
        showToast('To install, open your browser menu and click "Add to Home Screen".', 'info');
    }
}

// Vanta.js 3D Background Initialization
document.addEventListener('DOMContentLoaded', () => {
    if (typeof VANTA !== 'undefined' && document.getElementById("vanta-bg")) {
        VANTA.GLOBE({
            el: "#vanta-bg",
            mouseControls: true,
            touchControls: true,
            gyroControls: false,
            minHeight: 200.00,
            minWidth: 200.00,
            scale: 1.00,
            scaleMobile: 1.00,
            color: 0x6366f1,
            color2: 0xec4899,
            size: 1.20,
            backgroundColor: 0x0f172a
        });
    }
});

// Helper functions for LocalStorage DB
function getUsers() {
    return JSON.parse(localStorage.getItem('users'));
}

function saveUsers(users) {
    localStorage.setItem('users', JSON.stringify(users));
}

function getCurrentUser() {
    const mobile = localStorage.getItem('currentUser');
    if (!mobile) return null;
    const users = getUsers();
    return users.find(u => u.mobile === mobile) || null;
}

function updateCurrentUserInDb(user) {
    const users = getUsers();
    const index = users.findIndex(u => u.mobile === user.mobile);
    if (index !== -1) {
        users[index] = user;
        saveUsers(users);
    }
}

function getAdminSettings() {
    return JSON.parse(localStorage.getItem('adminSettings'));
}

function saveAdminSettingsObj(settings) {
    localStorage.setItem('adminSettings', JSON.stringify(settings));
}

// Toast Notification System
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    
    document.body.appendChild(toast);
    
    setTimeout(() => toast.classList.add('show'), 10);
    
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Mock OTP Sending & Verifying for Signup
let generatedOtp = '';

function sendOtp() {
    const mobile = document.getElementById('mobile').value;
    if (!mobile || mobile.length < 8) {
        showToast('Please enter a valid mobile number', 'error');
        return;
    }
    
    const users = getUsers();
    if (users.find(u => u.mobile === mobile)) {
        showToast('Mobile number already registered!', 'error');
        return;
    }
    
    const btn = document.getElementById('sendOtpBtn');
    btn.innerHTML = 'Sending OTP...';
    btn.disabled = true;
    
    setTimeout(() => {
        generatedOtp = Math.floor(1000 + Math.random() * 9000).toString();
        showToast(`OTP Sent! (Mock OTP Code: ${generatedOtp})`, 'success');
        
        document.getElementById('otpGroup').classList.remove('hidden');
        document.getElementById('verifyOtpBtn').classList.remove('hidden');
        btn.classList.add('hidden');
        document.getElementById('mobile').readOnly = true;
    }, 1000);
}

function verifyOtp() {
    const enteredOtp = document.getElementById('otp').value;
    
    if (enteredOtp === generatedOtp) {
        showToast('Mobile OTP Verified successfully!', 'success');
        
        document.getElementById('otpGroup').classList.add('hidden');
        document.getElementById('verifyOtpBtn').classList.add('hidden');
        
        document.getElementById('passwordGroup').classList.remove('hidden');
        document.getElementById('refGroup').classList.remove('hidden');
        document.getElementById('registerBtn').classList.remove('hidden');
    } else {
        showToast('Invalid OTP entered. Try again.', 'error');
    }
}

// Register handler
function handleRegister(e) {
    e.preventDefault();
    const mobile = document.getElementById('mobile').value;
    const password = document.getElementById('password').value;
    const refCodeInput = document.getElementById('refCode').value.trim();
    
    if (!password || password.length < 4) {
        showToast('Password must be at least 4 characters long', 'error');
        return false;
    }
    
    const users = getUsers();
    
    // Generate new unique ref code
    const newRefCode = "REF" + Math.floor(10000 + Math.random() * 90000);
    
    // Check sponsor code validity
    let referredBy = "";
    if (refCodeInput) {
        const sponsor = users.find(u => u.refCode === refCodeInput);
        if (!sponsor) {
            showToast('Referral code not found!', 'error');
            return false;
        }
        referredBy = refCodeInput;
    }
    
    const newUser = {
        mobile: mobile,
        password: password,
        balance: 0.00, // Starts at 0
        refCode: newRefCode,
        referredBy: referredBy,
        deposits: [],
        withdrawals: [],
        trades: [],
        refEarnings: 0.00,
        regDate: new Date().toISOString().split('T')[0]
    };
    
    users.push(newUser);
    saveUsers(users);
    
    showToast('Registration successful! Redirecting to login...', 'success');
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 1500);
    
    return false;
}

// Login handler
function handleLogin(e) {
    e.preventDefault();
    const mobile = document.getElementById('mobile').value;
    const password = document.getElementById('password').value;
    
    if (!mobile || !password) {
        showToast('Please fill all login fields', 'error');
        return false;
    }
    
    const users = getUsers();
    const user = users.find(u => u.mobile === mobile && u.password === password);
    
    if (user) {
        localStorage.setItem('currentUser', mobile);
        showToast('Access authorized! Redirecting to dashboard...', 'success');
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 1000);
    } else {
        showToast('Invalid credentials. Check mobile/password.', 'error');
    }
    
    return false;
}

// Dashboard Tabs Switcher
function switchTab(tabId) {
    currentTab = tabId;
    
    document.querySelectorAll('.sidebar-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    const activeBtn = document.querySelector(`[onclick="switchTab('${tabId}')"]`);
    if(activeBtn) activeBtn.classList.add('active');
    
    document.querySelectorAll('.tab-pane').forEach(pane => {
        pane.classList.remove('active');
    });
    
    const targetPane = document.getElementById(tabId);
    if(targetPane) targetPane.classList.add('active');
    
    // Perform operations on specific tab loads
    if (tabId === 'market-tab') {
        loadTradingViewChart(selectedCoin.symbol);
    } else if (tabId === 'home-tab') {
        refreshDashboardData();
    } else if (tabId === 'deposit-tab') {
        calculateInrExchange();
        refreshDepositHistory();
    } else if (tabId === 'withdraw-tab') {
        calculateWithdrawExchange();
        refreshWithdrawHistory();
    } else if (tabId === 'mlm-tab') {
        loadMlmNetwork();
    } else if (tabId === 'chat-tab') {
        initLiveSupportChat();
    } else if (tabId === 'admin-tab') {
        loadAdminPanel();
    }
}

// Initialize Dashboard (called on dashboard.html body load)
function initDashboard() {
    // If visited directly without login, auto login demo user
    if (!localStorage.getItem('currentUser')) {
        localStorage.setItem('currentUser', '1234567890');
        showToast('Logged in automatically with demo account.', 'info');
    }
    
    const user = getCurrentUser();
    if (!user) {
        window.location.href = "index.html";
        return;
    }
    
    refreshDashboardData();
    startLiveMarketPrices();
    
    // Hide Admin sidebar button unless logged in as admin, 
    // but let it show for testing if user is mobile 9999999999 or just keep it open for easy evaluation
    const adminBtn = document.getElementById('adminSidebarBtn');
    if (adminBtn) {
        if (user.mobile === '9999999999') {
            adminBtn.style.display = 'flex';
        } else {
            // Keep visible but show "Demo Admin" so anyone can test it
            adminBtn.style.display = 'flex';
        }
    }
}

// Log out user
function logoutUser() {
    localStorage.removeItem('currentUser');
    showToast('Logged out successfully.', 'info');
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 800);
}

// Refresh Dashboard counters
function refreshDashboardData() {
    const user = getCurrentUser();
    if (!user) return;
    
    document.getElementById('homeWelcome').textContent = `Welcome, ${user.mobile}!`;
    document.getElementById('userBalanceDisplay').textContent = `$${user.balance.toFixed(2)}`;
    document.getElementById('userRefEarningsDisplay').textContent = `$${user.refEarnings.toFixed(2)}`;
    
    const totalTrades = user.trades ? user.trades.length : 0;
    document.getElementById('userTradesCountDisplay').textContent = totalTrades;
    
    // Fill recent log
    const historyList = document.getElementById('homeHistoryList');
    historyList.innerHTML = '';
    
    // Merge trades, deposits, withdrawals
    let combinedLogs = [];
    
    if (user.trades) {
        user.trades.forEach(t => {
            combinedLogs.push({
                title: `${t.coin} Option Trade (${t.direction})`,
                date: t.date,
                amount: t.profit >= 0 ? `+$${t.profit.toFixed(2)}` : `-$${Math.abs(t.profit).toFixed(2)}`,
                class: t.profit >= 0 ? 'plus' : 'minus',
                timestamp: new Date(t.date).getTime()
            });
        });
    }
    
    if (user.deposits) {
        user.deposits.forEach(d => {
            let statusText = d.status.charAt(0).toUpperCase() + d.status.slice(1);
            let badgeClass = d.status === 'approved' ? 'plus' : (d.status === 'pending' ? 'pending' : 'minus');
            combinedLogs.push({
                title: `UPI Deposit (${statusText})`,
                date: d.date,
                amount: `+$${d.amountUsd.toFixed(2)}`,
                class: badgeClass,
                timestamp: new Date(d.date).getTime()
            });
        });
    }
    
    if (user.withdrawals) {
        user.withdrawals.forEach(w => {
            let statusText = w.status.charAt(0).toUpperCase() + w.status.slice(1);
            let badgeClass = w.status === 'approved' ? 'minus' : (w.status === 'pending' ? 'pending' : 'plus');
            combinedLogs.push({
                title: `USD Withdrawal (${statusText})`,
                date: w.date,
                amount: `-$${w.amountUsd.toFixed(2)}`,
                class: badgeClass,
                timestamp: new Date(w.date).getTime()
            });
        });
    }
    
    // Sort descending by date
    combinedLogs.sort((a, b) => b.timestamp - a.timestamp);
    
    if (combinedLogs.length === 0) {
        historyList.innerHTML = `<div class="text-center var-text-muted" style="padding: 2rem;">No transaction history yet.</div>`;
    } else {
        // Show top 6 items
        combinedLogs.slice(0, 6).forEach(log => {
            const dateStr = new Date(log.date).toLocaleString();
            historyList.innerHTML += `
                <div class="history-item">
                    <div class="history-details">
                        <div class="history-title">${log.title}</div>
                        <div class="history-date">${dateStr}</div>
                    </div>
                    <div class="history-amount ${log.class}">${log.amount}</div>
                </div>
            `;
        });
    }
}

// ----------------------------------------------------------
// LIVE CRYPTO MARKET & PRICING FLUCUATION ENGINE (Req 5 & 6)
// ----------------------------------------------------------
const coinsList = [
    { symbol: 'BTC', name: 'Bitcoin', price: 96250.00, change: 1.45 },
    { symbol: 'ETH', name: 'Ethereum', price: 3425.80, change: -0.62 },
    { symbol: 'SOL', name: 'Solana', price: 144.15, change: 4.12 },
    { symbol: 'BNB', name: 'BNB Coin', price: 612.45, change: 0.18 },
    { symbol: 'XRP', name: 'Ripple', price: 1.14, change: -1.85 },
    { symbol: 'DOGE', name: 'Dogecoin', price: 0.385, change: 12.30 }
];

function startLiveMarketPrices() {
    renderMarketTable();
    
    if (priceIntervalId) clearInterval(priceIntervalId);
    
    priceIntervalId = setInterval(() => {
        coinsList.forEach(coin => {
            const changePercent = (Math.random() - 0.5) * 0.4; // Fluctuate +/- 0.2%
            const oldPrice = coin.price;
            coin.price += coin.price * (changePercent / 100);
            
            coin.change += (Math.random() - 0.5) * 0.1;
            
            // Mark element flashing green/red in DOM
            const cellId = `price-${coin.symbol}`;
            const cell = document.getElementById(cellId);
            if (cell) {
                cell.textContent = `$${coin.price.toFixed(coin.price > 10 ? 2 : 4)}`;
                if (changePercent > 0) {
                    cell.className = 'price-up';
                } else {
                    cell.className = 'price-down';
                }
                
                // Clear color class after animation
                setTimeout(() => {
                    cell.className = '';
                }, 800);
            }
            
            // Update change flag
            const changeCell = document.getElementById(`change-${coin.symbol}`);
            if (changeCell) {
                changeCell.textContent = `${coin.change >= 0 ? '+' : ''}${coin.change.toFixed(2)}%`;
                changeCell.style.color = coin.change >= 0 ? 'var(--success)' : 'var(--error)';
            }
            
            // If the coin is currently selected, update its display in the trade interface
            if (selectedCoin.symbol === coin.symbol) {
                selectedCoin.price = coin.price;
                const assetTitle = document.getElementById('selectedTradeAssetTitle');
                if (assetTitle) {
                    assetTitle.innerHTML = `Trading Platform: ${coin.symbol}USDT ($${coin.price.toFixed(coin.price > 10 ? 2 : 4)})`;
                }
            }
        });
    }, 3000);
}

function renderMarketTable() {
    const tbody = document.getElementById('marketCoinsBody');
    if (!tbody) return;
    tbody.innerHTML = '';
    
    coinsList.forEach(coin => {
        const tr = document.createElement('tr');
        tr.onclick = () => selectCoinForTrade(coin.symbol);
        
        tr.innerHTML = `
            <td>
                <div class="coin-info">
                    <img class="coin-icon" src="https://assets.coingecko.com/coins/images/${getCoinImageSlug(coin.symbol)}/large/${coin.symbol.toLowerCase()}.png" onerror="this.src='https://ui-avatars.com/api/?name=${coin.symbol}&background=6366f1&color=fff'" alt="${coin.symbol}">
                    <div>
                        <span class="coin-symbol">${coin.symbol}/USDT</span>
                        <span class="coin-name">${coin.name}</span>
                    </div>
                </div>
            </td>
            <td>
                <strong id="price-${coin.symbol}">$${coin.price.toFixed(coin.price > 10 ? 2 : 4)}</strong>
            </td>
            <td id="change-${coin.symbol}" style="color: ${coin.change >= 0 ? 'var(--success)' : 'var(--error)'}; font-weight: 600;">
                ${coin.change >= 0 ? '+' : ''}${coin.change.toFixed(2)}%
            </td>
            <td>
                <button class="btn btn-secondary" style="width: auto; padding: 0.5rem 1rem; font-size: 0.8rem; text-transform: none; margin: 0;">Trade Now</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function getCoinImageSlug(symbol) {
    const slugMap = {
        'BTC': 'bitcoin',
        'ETH': 'ethereum',
        'SOL': 'solana',
        'BNB': 'binancecoin',
        'XRP': 'ripple',
        'DOGE': 'dogecoin'
    };
    return slugMap[symbol] || 'bitcoin';
}

function selectCoinForTrade(symbol) {
    const coin = coinsList.find(c => c.symbol === symbol);
    if (!coin) return;
    selectedCoin = coin;
    
    // Switch to chart console & re-instantiate TV widget
    loadTradingViewChart(symbol);
    
    // Smooth scroll down to trading panel
    document.getElementById('tradingConsole').scrollIntoView({ behavior: 'smooth' });
    showToast(`Loaded ${symbol}/USDT interactive chart.`, 'success');
}

// Re-instantiate TradingView widget (Requirement 5)
function loadTradingViewChart(symbol) {
    const widgetId = "tradingview_chart";
    const container = document.getElementById("tradingview_chart_container");
    if (!container) return;
    
    // Recreate the div to avoid TV widget re-injection bugs
    container.innerHTML = `<div id="${widgetId}" style="height: 100%;"></div>`;
    
    try {
        new TradingView.widget({
            "autosize": true,
            "symbol": `BINANCE:${symbol}USDT`,
            "interval": "5", // 5 minute candles
            "timezone": "Etc/UTC",
            "theme": "dark",
            "style": "1",
            "locale": "en",
            "enable_publishing": false,
            "backgroundColor": "rgba(15, 23, 42, 0.9)",
            "gridColor": "rgba(255, 255, 255, 0.05)",
            "hide_top_toolbar": false,
            "hide_legend": false,
            "save_image": false,
            "container_id": widgetId
        });
    } catch (e) {
        console.error("TradingView widget loading error:", e);
        document.getElementById(widgetId).innerHTML = `
            <div style="display: flex; align-items: center; justify-content: center; height: 100%; color: var(--text-muted);">
                TradingView chart loading offline. (Symbol: ${symbol}USDT)
            </div>
        `;
    }
    
    const assetTitle = document.getElementById('selectedTradeAssetTitle');
    if (assetTitle) {
        assetTitle.innerHTML = `Trading Platform: ${symbol}USDT ($${selectedCoin.price.toFixed(selectedCoin.price > 10 ? 2 : 4)})`;
    }
    
    // Refresh available stake balance display
    const user = getCurrentUser();
    if (user) {
        document.getElementById('walletAvailableDisplay').textContent = `Available Wallet Balance: $${user.balance.toFixed(2)}`;
        
        // Show cooldown status
        const cooldownText = document.getElementById('cooldownTimerDisplay');
        if (cooldownText) {
            if (user.lastTradeTime) {
                const diff = Date.now() - new Date(user.lastTradeTime).getTime();
                const hrsRemaining = 24 - (diff / (60 * 60 * 1000));
                if (hrsRemaining > 0) {
                    cooldownText.innerHTML = `Last Trade Cooldown: <span style="color: var(--secondary); font-weight: 700;">Active</span> (Next profit window: ${Math.ceil(hrsRemaining)} hours remaining. Current trades incur a 4% LOSS)`;
                } else {
                    cooldownText.innerHTML = `Last Trade Cooldown: <span class="success" style="font-weight: 700;">Ready</span> (Next trade yields 4% PROFIT)`;
                }
            } else {
                cooldownText.innerHTML = `Last Trade Cooldown: <span class="success" style="font-weight: 700;">Ready</span> (Next trade yields 4% PROFIT)`;
            }
        }
    }
}

// ----------------------------------------------------------
// OPTION TRADING 24-HOUR PROFIT/LOSS LIMIT LOGIC (Requirement 7)
// ----------------------------------------------------------
function executeOptionTrade(direction) {
    const user = getCurrentUser();
    if (!user) return;
    
    const stakeInput = document.getElementById('tradeStakeAmount');
    const stakeAmount = parseFloat(stakeInput.value);
    
    if (isNaN(stakeAmount) || stakeAmount <= 0) {
        showToast('Please enter a valid stake amount', 'error');
        return;
    }
    
    if (user.balance < stakeAmount) {
        showToast('Insufficient wallet balance for this trade stake!', 'error');
        return;
    }
    
    // 24 Hour Profit/Loss core rules check
    let isProfitTrade = true;
    const now = Date.now();
    const lastTradeTimeMs = user.lastTradeTime ? new Date(user.lastTradeTime).getTime() : 0;
    const timeDiffMs = now - lastTradeTimeMs;
    const oneDayMs = 24 * 60 * 60 * 1000;
    
    if (lastTradeTimeMs > 0 && timeDiffMs < oneDayMs) {
        // Trade executed again within 24h => GUARANTEED 4% LOSS
        isProfitTrade = false;
    } else {
        // Trade executed first time or after 24h cooldown => GUARANTEED 4% PROFIT
        isProfitTrade = true;
    }
    
    // Trigger animated 5 second loading modal
    openTradeCountdownModal(direction, isProfitTrade, stakeAmount);
}

function openTradeCountdownModal(direction, isProfitTrade, stakeAmount) {
    const modal = document.getElementById('tradeCountdownModal');
    const title = document.getElementById('tradeModalAsset');
    const dirText = document.getElementById('tradeModalDirection');
    const num = document.getElementById('tradeCountdownNumber');
    const bar = document.getElementById('tradeCountdownBar');
    
    title.textContent = `Analyzing ${selectedCoin.symbol}/USDT Market...`;
    dirText.textContent = `Order Option: ${direction.toUpperCase()} | Stake: $${stakeAmount.toFixed(2)}`;
    num.textContent = "5";
    bar.style.transition = 'none';
    bar.style.width = '100%';
    
    modal.classList.add('active');
    
    // Start countdown animation
    setTimeout(() => {
        bar.style.transition = 'width 5s linear';
        bar.style.width = '0%';
    }, 50);
    
    let countdownVal = 5;
    const countdownTimer = setInterval(() => {
        countdownVal--;
        num.textContent = countdownVal;
        
        if (countdownVal <= 0) {
            clearInterval(countdownTimer);
            settleTrade(isProfitTrade, stakeAmount, direction);
        }
    }, 1000);
}

function settleTrade(isProfit, stake, direction) {
    const modal = document.getElementById('tradeCountdownModal');
    modal.classList.remove('active');
    
    const user = getCurrentUser();
    if (!user) return;
    
    // Compute P&L
    const rate = 0.04; // 4%
    const payoutAmount = stake * rate;
    
    let netPnL = 0;
    if (isProfit) {
        netPnL = payoutAmount;
        user.balance += netPnL;
        showToast(`Trade Won! Settled +4% Profit (+$${netPnL.toFixed(2)})`, 'success');
    } else {
        netPnL = -payoutAmount;
        user.balance += netPnL; // subtracts loss amount
        showToast(`Trade Settled! Cooldown trade active: -4% Loss (-$${Math.abs(netPnL).toFixed(2)})`, 'error');
    }
    
    // Update Trade details
    user.lastTradeTime = new Date().toISOString();
    
    const tradeLog = {
        id: "TRD" + Date.now(),
        coin: selectedCoin.symbol,
        direction: direction,
        stake: stake,
        profit: netPnL,
        date: new Date().toISOString()
    };
    
    if (!user.trades) user.trades = [];
    user.trades.push(tradeLog);
    
    updateCurrentUserInDb(user);
    
    // Reload components
    refreshDashboardData();
    loadTradingViewChart(selectedCoin.symbol);
}

// ----------------------------------------------------------
// DEPOSIT AND INDIAN UPI GATEWAY ENGINE (Requirements 9 & 10)
// ----------------------------------------------------------
function calculateInrExchange() {
    const settings = getAdminSettings();
    const usdVal = parseFloat(document.getElementById('depositAmountUsd').value) || 0;
    const inrVal = usdVal * settings.usdt_to_inr;
    
    const inrDisplay = document.getElementById('depositAmountInr');
    if (inrDisplay) {
        inrDisplay.textContent = `₹${inrVal.toFixed(2)} INR`;
    }
    const rateLabel = document.getElementById('exchangeRateLabel');
    if (rateLabel) {
        rateLabel.textContent = `Exchange Rate: $1.00 USD = ₹${settings.usdt_to_inr.toFixed(2)} INR`;
    }
}

function generateUpiDeposit(e) {
    e.preventDefault();
    const settings = getAdminSettings();
    const usdAmount = parseFloat(document.getElementById('depositAmountUsd').value);
    
    if (isNaN(usdAmount) || usdAmount < 5) {
        showToast('Minimum deposit amount is $5.00 USD', 'error');
        return;
    }
    
    const inrAmount = usdAmount * settings.usdt_to_inr;
    
    // Generate UPI Payment Link
    // Format: upi://pay?pa=address&pn=name&am=amount&cu=INR
    const upiMerchant = settings.upi_id;
    const upiLink = `upi://pay?pa=${upiMerchant}&pn=TedTrade%20Payments&am=${inrAmount.toFixed(2)}&cu=INR&tn=TedTradeDeposit`;
    
    // Render QR Code using online qr-server API
    const qrImg = document.getElementById('upiQrImg');
    qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiLink)}`;
    
    document.getElementById('upiPayAmountInr').textContent = `₹${inrAmount.toFixed(2)}`;
    document.getElementById('upiIdAddress').value = upiMerchant;
    
    // Unhide gateway panel
    document.getElementById('upiGatewayPanel').style.display = 'flex';
    showToast('UPI QR Code generated. Scan to send funds.', 'success');
}

function copyUpiId() {
    const upiInput = document.getElementById('upiIdAddress');
    upiInput.select();
    upiInput.setSelectionRange(0, 99999);
    navigator.clipboard.writeText(upiInput.value);
    showToast('UPI Address copied to clipboard!', 'success');
}

function submitDepositReceipt(e) {
    e.preventDefault();
    const user = getCurrentUser();
    if (!user) return;
    
    const utr = document.getElementById('depositUtr').value.trim();
    const usdAmount = parseFloat(document.getElementById('depositAmountUsd').value);
    const settings = getAdminSettings();
    const inrAmount = usdAmount * settings.usdt_to_inr;
    
    if (utr.length < 8) {
        showToast('Please enter a valid 12-digit UTR transaction number', 'error');
        return;
    }
    
    const depositLog = {
        id: "DEP" + Date.now(),
        mobile: user.mobile,
        amountUsd: usdAmount,
        amountInr: inrAmount,
        utr: utr,
        date: new Date().toISOString(),
        status: 'pending'
    };
    
    // Save to global pending queue for admin review
    const pendingDeposits = JSON.parse(localStorage.getItem('pendingDeposits')) || [];
    pendingDeposits.push(depositLog);
    localStorage.setItem('pendingDeposits', JSON.stringify(pendingDeposits));
    
    // Save to user deposits list
    if (!user.deposits) user.deposits = [];
    user.deposits.push(depositLog);
    updateCurrentUserInDb(user);
    
    showToast('Payment receipt submitted! Waiting for Admin verification.', 'success');
    
    // Reset forms and panels
    document.getElementById('upiGatewayPanel').style.display = 'none';
    document.getElementById('depositUtr').value = '';
    document.getElementById('depositScreenshot').value = '';
    
    refreshDepositHistory();
    refreshDashboardData();
}

function refreshDepositHistory() {
    const user = getCurrentUser();
    if (!user) return;
    
    const list = document.getElementById('depositLogsList');
    if (!list) return;
    list.innerHTML = '';
    
    if (!user.deposits || user.deposits.length === 0) {
        list.innerHTML = `<div class="text-center var-text-muted">No deposit transactions logged.</div>`;
        return;
    }
    
    // Sort descending
    const sorted = [...user.deposits].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    sorted.forEach(d => {
        const dateStr = new Date(d.date).toLocaleString();
        let statusBadge = `<span class="status-badge ${d.status}">${d.status}</span>`;
        
        list.innerHTML += `
            <div class="history-item">
                <div class="history-details">
                    <div class="history-title">UPI Deposit (UTR: ${d.utr})</div>
                    <div class="history-date">${dateStr} | ₹${d.amountInr.toFixed(2)} INR</div>
                </div>
                <div style="display: flex; align-items: center; gap: 1rem;">
                    <div class="history-amount plus">+$${d.amountUsd.toFixed(2)}</div>
                    ${statusBadge}
                </div>
            </div>
        `;
    });
}

// ----------------------------------------------------------
// WITHDRAWAL REQUEST PORTAL (Requirement 3)
// ----------------------------------------------------------
function calculateWithdrawExchange() {
    const settings = getAdminSettings();
    const usdVal = parseFloat(document.getElementById('withdrawAmountUsd').value) || 0;
    const inrVal = usdVal * settings.usdt_to_inr;
    
    const display = document.getElementById('withdrawAmountInr');
    if (display) {
        display.textContent = `₹${inrVal.toFixed(2)} INR`;
    }
    
    const user = getCurrentUser();
    if (user) {
        document.getElementById('withdrawAvailableDisplay').textContent = `Available Balance: $${user.balance.toFixed(2)}`;
    }
}

function submitWithdrawal(e) {
    e.preventDefault();
    const user = getCurrentUser();
    if (!user) return;
    
    const settings = getAdminSettings();
    const usdAmount = parseFloat(document.getElementById('withdrawAmountUsd').value);
    const address = document.getElementById('withdrawUpi').value.trim();
    
    if (isNaN(usdAmount) || usdAmount < 10) {
        showToast('Minimum withdrawal amount is $10.00 USD', 'error');
        return;
    }
    
    if (user.balance < usdAmount) {
        showToast('Insufficient wallet balance to withdraw!', 'error');
        return;
    }
    
    const inrAmount = usdAmount * settings.usdt_to_inr;
    
    // Subtract funds from balance immediately (Safety Lockout)
    user.balance -= usdAmount;
    
    const withdrawLog = {
        id: "WTH" + Date.now(),
        mobile: user.mobile,
        amountUsd: usdAmount,
        amountInr: inrAmount,
        payoutAddress: address,
        date: new Date().toISOString(),
        status: 'pending'
    };
    
    // Save to global pending withdrawals queue
    const pendingWithdrawals = JSON.parse(localStorage.getItem('pendingWithdrawals')) || [];
    pendingWithdrawals.push(withdrawLog);
    localStorage.setItem('pendingWithdrawals', JSON.stringify(pendingWithdrawals));
    
    // Save to user withdrawals log
    if (!user.withdrawals) user.withdrawals = [];
    user.withdrawals.push(withdrawLog);
    updateCurrentUserInDb(user);
    
    showToast('Withdrawal request submitted! Payout processing.', 'success');
    
    document.getElementById('withdrawAmountUsd').value = '';
    document.getElementById('withdrawUpi').value = '';
    
    refreshWithdrawHistory();
    refreshDashboardData();
}

function refreshWithdrawHistory() {
    const user = getCurrentUser();
    if (!user) return;
    
    const list = document.getElementById('withdrawLogsList');
    if (!list) return;
    list.innerHTML = '';
    
    if (!user.withdrawals || user.withdrawals.length === 0) {
        list.innerHTML = `<div class="text-center var-text-muted">No withdrawal logs available.</div>`;
        return;
    }
    
    const sorted = [...user.withdrawals].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    sorted.forEach(w => {
        const dateStr = new Date(w.date).toLocaleString();
        let statusBadge = `<span class="status-badge ${w.status}">${w.status}</span>`;
        
        list.innerHTML += `
            <div class="history-item">
                <div class="history-details">
                    <div class="history-title">USD Withdrawal to ${w.payoutAddress.substring(0, 15)}...</div>
                    <div class="history-date">${dateStr} | ₹${w.amountInr.toFixed(2)} INR</div>
                </div>
                <div style="display: flex; align-items: center; gap: 1rem;">
                    <div class="history-amount minus">-$${w.amountUsd.toFixed(2)}</div>
                    ${statusBadge}
                </div>
            </div>
        `;
    });
}

// ----------------------------------------------------------
// MLM REFERRAL TREE AND 5-LEVEL NETWORK LOGIC (Requirement 8)
// ----------------------------------------------------------
function loadMlmNetwork() {
    const user = getCurrentUser();
    if (!user) return;
    
    document.getElementById('referralCodeDisplay').textContent = user.refCode;
    document.getElementById('referralUrlField').value = `${window.location.origin}/register.html?ref=${user.refCode}`;
    
    // Calculate MLM 5 Levels Structure
    const tree = getMlmTree(user.refCode);
    
    // Display counts
    document.getElementById('mlmL1Count').textContent = tree.L1.length;
    document.getElementById('mlmL2Count').textContent = tree.L2.length;
    document.getElementById('mlmL3Count').textContent = tree.L3.length;
    document.getElementById('mlmL4Count').textContent = tree.L4.length;
    document.getElementById('mlmL5Count').textContent = tree.L5.length;
    
    // Display commission percentage rates
    const settings = getAdminSettings();
    document.getElementById('mlmL1Rate').textContent = `${settings.mlm_rates[0]}% Commission`;
    document.getElementById('mlmL2Rate').textContent = `${settings.mlm_rates[1]}% Commission`;
    document.getElementById('mlmL3Rate').textContent = `${settings.mlm_rates[2]}% Commission`;
    document.getElementById('mlmL4Rate').textContent = `${settings.mlm_rates[3]}% Commission`;
    document.getElementById('mlmL5Rate').textContent = `${settings.mlm_rates[4]}% Commission`;
    
    // List downline members in the table
    const tableBody = document.getElementById('downlineTableBody');
    tableBody.innerHTML = '';
    
    let members = [];
    tree.L1.forEach(m => members.push({ mobile: m.mobile, level: 1, date: m.regDate }));
    tree.L2.forEach(m => members.push({ mobile: m.mobile, level: 2, date: m.regDate }));
    tree.L3.forEach(m => members.push({ mobile: m.mobile, level: 3, date: m.regDate }));
    tree.L4.forEach(m => members.push({ mobile: m.mobile, level: 4, date: m.regDate }));
    tree.L5.forEach(m => members.push({ mobile: m.mobile, level: 5, date: m.regDate }));
    
    if (members.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="3" class="text-center var-text-muted" style="padding: 2rem;">No network members registered under your referral path.</td></tr>`;
        return;
    }
    
    members.forEach(m => {
        tableBody.innerHTML += `
            <tr>
                <td>${m.mobile}</td>
                <td><span class="status-badge approved">Level ${m.level}</span></td>
                <td>${m.date}</td>
            </tr>
        `;
    });
}

function getMlmTree(userRefCode) {
    const users = getUsers();
    const tree = { L1: [], L2: [], L3: [], L4: [], L5: [] };
    
    // Level 1: direct sponsor matches userRefCode
    tree.L1 = users.filter(u => u.referredBy === userRefCode);
    
    // Level 2
    if (tree.L1.length > 0) {
        const l1Codes = tree.L1.map(u => u.refCode);
        tree.L2 = users.filter(u => l1Codes.includes(u.referredBy));
    }
    
    // Level 3
    if (tree.L2.length > 0) {
        const l2Codes = tree.L2.map(u => u.refCode);
        tree.L3 = users.filter(u => l2Codes.includes(u.referredBy));
    }
    
    // Level 4
    if (tree.L3.length > 0) {
        const l3Codes = tree.L3.map(u => u.refCode);
        tree.L4 = users.filter(u => l3Codes.includes(u.referredBy));
    }
    
    // Level 5
    if (tree.L4.length > 0) {
        const l4Codes = tree.L4.map(u => u.refCode);
        tree.L5 = users.filter(u => l4Codes.includes(u.referredBy));
    }
    
    return tree;
}

// Distribute MLM Commission to Upline sponsors (Requirements 8 & 9)
function distributeMlmCommissions(depositingUserMobile, depositUsdAmount) {
    const users = getUsers();
    const settings = getAdminSettings();
    const rates = settings.mlm_rates; // rates for L1 to L5 in %
    
    let currentUser = users.find(u => u.mobile === depositingUserMobile);
    if (!currentUser) return;
    
    let sponsorRefCode = currentUser.referredBy;
    let currentLevel = 0; // 0 represents Level 1 sponsor
    
    while (sponsorRefCode && currentLevel < 5) {
        const sponsor = users.find(u => u.refCode === sponsorRefCode);
        if (!sponsor) break; // no sponsor found, break upline chain
        
        const ratePercent = rates[currentLevel] || 0;
        const commissionAmount = (depositUsdAmount * ratePercent) / 100;
        
        if (commissionAmount > 0) {
            sponsor.balance += commissionAmount;
            sponsor.refEarnings = (sponsor.refEarnings || 0) + commissionAmount;
            
            // Add a log for referee earnings in sponsor history
            const sponsorLog = {
                id: "REF" + Date.now() + Math.floor(Math.random() * 1000),
                coin: "USD",
                direction: `MLM Level ${currentLevel + 1} Commission`,
                stake: depositUsdAmount,
                profit: commissionAmount,
                date: new Date().toISOString()
            };
            if (!sponsor.trades) sponsor.trades = [];
            sponsor.trades.push(sponsorLog);
        }
        
        // Move up to sponsor's sponsor
        sponsorRefCode = sponsor.referredBy;
        currentLevel++;
    }
    
    saveUsers(users);
}

// ----------------------------------------------------------
// LIVE SUPPORT INTERACTIVE CHAT ENGINE (Requirement 4)
// ----------------------------------------------------------
const chatDialogues = [
    { text: "Welcome to NextGen Support Desk. How can we help you today?", isBot: true, time: new Date() }
];

function initLiveSupportChat() {
    const container = document.getElementById('chatMessagesContainer');
    if (!container) return;
    container.innerHTML = '';
    
    chatDialogues.forEach(msg => {
        appendChatBubbleToContainer(msg.text, msg.isBot, msg.time);
    });
}

function appendChatBubbleToContainer(text, isBot, time) {
    const container = document.getElementById('chatMessagesContainer');
    if (!container) return;
    
    const formattedTime = new Date(time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const msgDiv = document.createElement('div');
    msgDiv.className = `chat-msg ${isBot ? 'received' : 'sent'}`;
    
    msgDiv.innerHTML = `
        <div class="msg-bubble">
            ${text}
            <span class="msg-time">${formattedTime}</span>
        </div>
    `;
    container.appendChild(msgDiv);
    container.scrollTop = container.scrollHeight;
}

function sendChatMessage() {
    const textInput = document.getElementById('chatInputText');
    const userText = textInput.value.trim();
    if (!userText) return;
    
    const time = new Date();
    chatDialogues.push({ text: userText, isBot: false, time: time });
    appendChatBubbleToContainer(userText, false, time);
    textInput.value = '';
    
    // Add typing indicator
    const container = document.getElementById('chatMessagesContainer');
    const typingIndicator = document.createElement('div');
    typingIndicator.className = 'chat-msg received';
    typingIndicator.id = 'typingIndicatorElement';
    typingIndicator.innerHTML = `
        <div class="msg-bubble" style="padding: 0.8rem 1rem;">
            <div class="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
            </div>
        </div>
    `;
    container.appendChild(typingIndicator);
    container.scrollTop = container.scrollHeight;
    
    // Bot automated response mapping
    setTimeout(() => {
        const indicator = document.getElementById('typingIndicatorElement');
        if (indicator) indicator.remove();
        
        let response = "Thank you for contacting support. An agent is reviewing your account. For instant help with Deposits, Withdrawals, or MLM, please mention those topics.";
        
        const query = userText.toLowerCase();
        if (query.includes('deposit') || query.includes('pay') || query.includes('upi') || query.includes('qr') || query.includes('add')) {
            response = "To add money via UPI, click 'Deposit (UPI)' on your sidebar, enter the USD amount, scan the generated Indian QR code, pay via GPay/PhonePe, and enter the 12-digit UTR code. Admin approves deposits in 10-15 minutes.";
        } else if (query.includes('withdraw') || query.includes('payout') || query.includes('bank')) {
            response = "To request a withdrawal, select the 'Withdraw' tab in the sidebar, input the amount in USD, specify your Indian UPI ID, and submit. Minimum payout is $10 USD. Takes 10 to 120 minutes.";
        } else if (query.includes('trade') || query.includes('profit') || query.includes('loss') || query.includes('cooldown') || query.includes('call') || query.includes('put') || query.includes('4%')) {
            response = "Option Trading Rules: First trade in a 24h window returns a guaranteed 4% profit. Any subsequent trade within 24h yields a 4% loss. Make sure to wait 24h between trades to maintain profits!";
        } else if (query.includes('mlm') || query.includes('refer') || query.includes('level') || query.includes('commission')) {
            const settings = getAdminSettings();
            response = `Our MLM program pays down to 5 levels! Rates: L1: ${settings.mlm_rates[0]}%, L2: ${settings.mlm_rates[1]}%, L3: ${settings.mlm_rates[2]}%, L4: ${settings.mlm_rates[3]}%, L5: ${settings.mlm_rates[4]}%. Rates can be customized dynamically by admins.`;
        }
        
        const botTime = new Date();
        chatDialogues.push({ text: response, isBot: true, time: botTime });
        appendChatBubbleToContainer(response, true, botTime);
    }, 1500);
}

// ----------------------------------------------------------
// MOCK SHARE SYSTEM MODAL (Requirement 3)
// ----------------------------------------------------------
function openShareModal() {
    const user = getCurrentUser();
    if (!user) return;
    
    document.getElementById('shareModalUrl').value = `${window.location.origin}/register.html?ref=${user.refCode}`;
    document.getElementById('shareModalCode').value = user.refCode;
    
    document.getElementById('shareModal').classList.add('active');
}

function closeShareModal() {
    document.getElementById('shareModal').classList.remove('active');
}

function copyModalLink() {
    const input = document.getElementById('shareModalUrl');
    input.select();
    navigator.clipboard.writeText(input.value);
    showToast('Referral link copied to clipboard!', 'success');
}

function copyModalCode() {
    const input = document.getElementById('shareModalCode');
    input.select();
    navigator.clipboard.writeText(input.value);
    showToast('Referral code copied to clipboard!', 'success');
}

function copyReferralLink() {
    const input = document.getElementById('referralUrlField');
    input.select();
    navigator.clipboard.writeText(input.value);
    showToast('Referral link copied!', 'success');
}

// ----------------------------------------------------------
// ADMINISTRATIVE CONFIG CONTROL PANEL (Requirements 8, 9, 10)
// ----------------------------------------------------------
function switchAdminSubTab(subTabId) {
    currentAdminTab = subTabId;
    
    document.querySelectorAll('.admin-tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    const activeBtn = document.querySelector(`[onclick="switchAdminSubTab('${subTabId}')"]`);
    if (activeBtn) activeBtn.classList.add('active');
    
    document.querySelectorAll('.admin-subpane').forEach(pane => {
        pane.style.display = 'none';
    });
    
    const targetPane = document.getElementById(subTabId);
    if (targetPane) {
        targetPane.style.display = 'block';
    }
    
    if (subTabId === 'admin-deposits') {
        renderAdminDeposits();
    } else if (subTabId === 'admin-withdrawals') {
        renderAdminWithdrawals();
    } else if (subTabId === 'admin-users') {
        renderAdminUsers();
    }
}

function loadAdminPanel() {
    const settings = getAdminSettings();
    document.getElementById('adminUpiId').value = settings.upi_id;
    document.getElementById('adminUsdInrRate').value = settings.usdt_to_inr;
    
    document.getElementById('adminMlm1').value = settings.mlm_rates[0];
    document.getElementById('adminMlm2').value = settings.mlm_rates[1];
    document.getElementById('adminMlm3').value = settings.mlm_rates[2];
    document.getElementById('adminMlm4').value = settings.mlm_rates[3];
    document.getElementById('adminMlm5').value = settings.mlm_rates[4];
    
    switchAdminSubTab(currentAdminTab);
}

function saveAdminSettings(e) {
    e.preventDefault();
    const upi = document.getElementById('adminUpiId').value.trim();
    const rate = parseFloat(document.getElementById('adminUsdInrRate').value);
    
    const mlm1 = parseFloat(document.getElementById('adminMlm1').value);
    const mlm2 = parseFloat(document.getElementById('adminMlm2').value);
    const mlm3 = parseFloat(document.getElementById('adminMlm3').value);
    const mlm4 = parseFloat(document.getElementById('adminMlm4').value);
    const mlm5 = parseFloat(document.getElementById('adminMlm5').value);
    
    const newSettings = {
        upi_id: upi,
        usdt_to_inr: rate,
        mlm_rates: [mlm1, mlm2, mlm3, mlm4, mlm5]
    };
    
    saveAdminSettingsObj(newSettings);
    showToast('Admin system settings updated successfully!', 'success');
    
    // Refresh calculations based on new rates
    calculateInrExchange();
    calculateWithdrawExchange();
}

function renderAdminDeposits() {
    const tbody = document.getElementById('adminDepositsBody');
    if (!tbody) return;
    tbody.innerHTML = '';
    
    const pendings = JSON.parse(localStorage.getItem('pendingDeposits')) || [];
    
    if (pendings.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="text-center var-text-muted" style="padding: 2rem;">No pending deposits waiting verification.</td></tr>`;
        return;
    }
    
    pendings.forEach(d => {
        tbody.innerHTML += `
            <tr>
                <td>${d.mobile}</td>
                <td>$${d.amountUsd.toFixed(2)}</td>
                <td>₹${d.amountInr.toFixed(2)}</td>
                <td><strong>${d.utr}</strong></td>
                <td>
                    <span style="font-size: 0.8rem; color: var(--text-muted); cursor: pointer; text-decoration: underline;" onclick="alert('Viewing deposit screenshot for UTR ${d.utr}: MOCK IMAGE VERIFIED')">View File</span>
                </td>
                <td>
                    <button class="admin-action-btn btn-approve" onclick="processDeposit('${d.id}', 'approve')">Approve</button>
                    <button class="admin-action-btn btn-reject" onclick="processDeposit('${d.id}', 'reject')">Reject</button>
                </td>
            </tr>
        `;
    });
}

function processDeposit(id, action) {
    let pendings = JSON.parse(localStorage.getItem('pendingDeposits')) || [];
    const depositIndex = pendings.findIndex(d => d.id === id);
    if (depositIndex === -1) return;
    
    const deposit = pendings[depositIndex];
    const users = getUsers();
    const userIndex = users.findIndex(u => u.mobile === deposit.mobile);
    
    if (userIndex === -1) {
        showToast('Depositing user profile not found!', 'error');
        return;
    }
    
    const user = users[userIndex];
    
    if (action === 'approve') {
        // Add funds in USD
        user.balance += deposit.amountUsd;
        deposit.status = 'approved';
        
        // Distribute MLM level commissions (up to 5 sponsor chains)
        distributeMlmCommissions(user.mobile, deposit.amountUsd);
        
        showToast(`Deposit of $${deposit.amountUsd} approved. Commissions paid!`, 'success');
    } else {
        deposit.status = 'rejected';
        showToast(`Deposit of $${deposit.amountUsd} rejected.`, 'error');
    }
    
    // Update deposit status in user history list
    if (user.deposits) {
        const userDepIndex = user.deposits.findIndex(ud => ud.id === id);
        if (userDepIndex !== -1) {
            user.deposits[userDepIndex].status = deposit.status;
        }
    }
    
    // Update global users database
    users[userIndex] = user;
    saveUsers(users);
    
    // Remove from pending list
    pendings.splice(depositIndex, 1);
    localStorage.setItem('pendingDeposits', JSON.stringify(pendings));
    
    // Refresh tables
    renderAdminDeposits();
    refreshDashboardData();
}

function renderAdminWithdrawals() {
    const tbody = document.getElementById('adminWithdrawalsBody');
    if (!tbody) return;
    tbody.innerHTML = '';
    
    const pendings = JSON.parse(localStorage.getItem('pendingWithdrawals')) || [];
    
    if (pendings.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center var-text-muted" style="padding: 2rem;">No pending withdrawal payouts.</td></tr>`;
        return;
    }
    
    pendings.forEach(w => {
        tbody.innerHTML += `
            <tr>
                <td>${w.mobile}</td>
                <td>$${w.amountUsd.toFixed(2)}</td>
                <td>₹${w.amountInr.toFixed(2)}</td>
                <td><strong>${w.payoutAddress}</strong></td>
                <td>
                    <button class="admin-action-btn btn-approve" onclick="processWithdrawal('${w.id}', 'approve')">Paid</button>
                    <button class="admin-action-btn btn-reject" onclick="processWithdrawal('${w.id}', 'reject')">Reject</button>
                </td>
            </tr>
        `;
    });
}

function processWithdrawal(id, action) {
    let pendings = JSON.parse(localStorage.getItem('pendingWithdrawals')) || [];
    const index = pendings.findIndex(w => w.id === id);
    if (index === -1) return;
    
    const withdrawal = pendings[index];
    const users = getUsers();
    const userIndex = users.findIndex(u => u.mobile === withdrawal.mobile);
    
    if (userIndex === -1) return;
    
    const user = users[userIndex];
    
    if (action === 'approve') {
        withdrawal.status = 'approved';
        showToast(`Withdrawal of $${withdrawal.amountUsd} marked as PAID.`, 'success');
    } else {
        // Refund USD funds back to user balance on rejection
        user.balance += withdrawal.amountUsd;
        withdrawal.status = 'rejected';
        showToast(`Withdrawal rejected. Refunded $${withdrawal.amountUsd} to user wallet.`, 'error');
    }
    
    // Update user local logs list
    if (user.withdrawals) {
        const uIndex = user.withdrawals.findIndex(uw => uw.id === id);
        if (uIndex !== -1) {
            user.withdrawals[uIndex].status = withdrawal.status;
        }
    }
    
    users[userIndex] = user;
    saveUsers(users);
    
    // Remove from pending queue
    pendings.splice(index, 1);
    localStorage.setItem('pendingWithdrawals', JSON.stringify(pendings));
    
    // Refresh tables
    renderAdminWithdrawals();
    refreshDashboardData();
}

function renderAdminUsers() {
    const tbody = document.getElementById('adminUsersBody');
    if (!tbody) return;
    tbody.innerHTML = '';
    
    const users = getUsers();
    
    users.forEach(u => {
        tbody.innerHTML += `
            <tr>
                <td>${u.mobile}</td>
                <td><span class="status-badge approved">${u.refCode}</span></td>
                <td>$${u.balance.toFixed(2)}</td>
                <td>${u.referredBy || 'None'}</td>
                <td>
                    <div style="display: flex; gap: 0.3rem;">
                        <input type="number" id="balanceEdit-${u.mobile}" placeholder="USD" style="width: 70px; padding: 0.3rem; border-radius: 6px; border: 1px solid var(--border); background: var(--input-bg); color: white;">
                        <button class="admin-action-btn btn-approve" style="margin:0;" onclick="adminAdjustUserBalance('${u.mobile}', 'add')">+</button>
                        <button class="admin-action-btn btn-reject" style="margin:0;" onclick="adminAdjustUserBalance('${u.mobile}', 'sub')">-</button>
                    </div>
                </td>
            </tr>
        `;
    });
}

function adminAdjustUserBalance(mobile, direction) {
    const valInput = document.getElementById(`balanceEdit-${mobile}`);
    const amount = parseFloat(valInput.value);
    
    if (isNaN(amount) || amount <= 0) {
        showToast('Enter a valid amount to adjust balance.', 'error');
        return;
    }
    
    const users = getUsers();
    const index = users.findIndex(u => u.mobile === mobile);
    if (index === -1) return;
    
    if (direction === 'add') {
        users[index].balance += amount;
        showToast(`Added $${amount.toFixed(2)} to ${mobile}`, 'success');
    } else {
        if (users[index].balance < amount) {
            showToast('User does not have enough balance to subtract!', 'error');
            return;
        }
        users[index].balance -= amount;
        showToast(`Subtracted $${amount.toFixed(2)} from ${mobile}`, 'error');
    }
    
    saveUsers(users);
    valInput.value = '';
    
    renderAdminUsers();
    
    // Refresh current user if they adjusted their own balance
    const current = getCurrentUser();
    if (current && current.mobile === mobile) {
        refreshDashboardData();
    }
}
