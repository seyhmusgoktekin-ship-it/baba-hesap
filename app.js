var supabaseClient = null;
var currentCurrency = 'USD';
var transactions = [];

window.showScreen = function(screenId) {
    document.querySelectorAll('.screen').forEach(function(s) { s.classList.remove('active'); });
    document.getElementById(screenId).classList.add('active');

    if (screenId === 'main-screen') {
        updateBalances();
    }
    if (screenId === 'history-screen') {
        renderHistory();
    }
    if (screenId === 'expense-screen') {
        currentCurrency = 'USD';
        document.getElementById('expense-amount').value = '';
        document.getElementById('expense-desc').value = '';
        resetCurrencyButtons('exp');
    }
    if (screenId === 'deposit-screen') {
        currentCurrency = 'USD';
        document.getElementById('deposit-amount').value = '';
        resetCurrencyButtons('dep');
    }
    if (screenId === 'convert-screen') {
        document.getElementById('convert-amount').value = '';
        document.getElementById('convert-rate').value = '';
        document.getElementById('convert-preview').textContent = 'Tutarı ve kuru girin';
    }
};

function resetCurrencyButtons(prefix) {
    document.getElementById(prefix + '-usd-btn').classList.add('active');
    document.getElementById(prefix + '-tl-btn').classList.remove('active');
}

window.selectCurrency = function(btn, currency) {
    currentCurrency = currency;
    var buttons = btn.parentElement.querySelectorAll('.currency-btn');
    buttons.forEach(function(b) { b.classList.remove('active'); });
    btn.classList.add('active');
};

function getBalance(currency) {
    var total = 0;
    for (var i = 0; i < transactions.length; i++) {
        var t = transactions[i];
        if (t.currency !== currency) continue;
        if (t.type === 'expense') {
            total -= t.amount;
        } else {
            total += t.amount;
        }
    }
    return total;
}

function updateBalances() {
    var usd = getBalance('USD');
    var tl = getBalance('TL');
    document.getElementById('usd-balance').textContent = '$' + formatNum(usd);
    document.getElementById('tl-balance').textContent = '₺' + formatNum(tl);
}

function formatNum(n) {
    return n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

window.saveExpense = function() {
    var amountEl = document.getElementById('expense-amount');
    var descEl = document.getElementById('expense-desc');
    var amount = parseFloat(amountEl.value);

    if (!amount || amount <= 0) {
        amountEl.style.borderColor = '#e94560';
        setTimeout(function() { amountEl.style.borderColor = '#333'; }, 1500);
        return;
    }

    var t = {
        id: Date.now(),
        amount: amount,
        currency: currentCurrency,
        description: descEl.value.trim() || 'Harcama',
        type: 'expense',
        created_at: new Date().toISOString()
    };

    saveTransaction(t);
    showToast(t);
};

window.saveDeposit = function() {
    var amountEl = document.getElementById('deposit-amount');
    var amount = parseFloat(amountEl.value);

    if (!amount || amount <= 0) {
        amountEl.style.borderColor = '#e94560';
        setTimeout(function() { amountEl.style.borderColor = '#333'; }, 1500);
        return;
    }

    var t = {
        id: Date.now(),
        amount: amount,
        currency: currentCurrency,
        description: 'Para eklendi',
        type: 'deposit',
        created_at: new Date().toISOString()
    };

    saveTransaction(t);
    showToast(t);
};

window.updateConvertPreview = function() {
    var amount = parseFloat(document.getElementById('convert-amount').value);
    var rate = parseFloat(document.getElementById('convert-rate').value);
    var preview = document.getElementById('convert-preview');

    if (amount > 0 && rate > 0) {
        var tlAmount = amount * rate;
        preview.innerHTML = '<div class="highlight">$' + formatNum(amount) + ' → ₺' + formatNum(tlAmount) + '</div>';
    } else {
        preview.textContent = 'Tutarı ve kuru girin';
    }
};

window.saveConvert = function() {
    var amountEl = document.getElementById('convert-amount');
    var rateEl = document.getElementById('convert-rate');
    var amount = parseFloat(amountEl.value);
    var rate = parseFloat(rateEl.value);

    if (!amount || amount <= 0) {
        amountEl.style.borderColor = '#e94560';
        setTimeout(function() { amountEl.style.borderColor = '#333'; }, 1500);
        return;
    }
    if (!rate || rate <= 0) {
        rateEl.style.borderColor = '#e94560';
        setTimeout(function() { rateEl.style.borderColor = '#333'; }, 1500);
        return;
    }

    var usdBalance = getBalance('USD');
    if (amount > usdBalance) {
        amountEl.style.borderColor = '#e94560';
        document.getElementById('convert-preview').innerHTML = '<div style="color:#e94560;font-size:22px;">Yetersiz dolar bakiyesi!</div>';
        setTimeout(function() { amountEl.style.borderColor = '#333'; }, 2000);
        return;
    }

    var tlAmount = amount * rate;

    var t1 = {
        id: Date.now(),
        amount: amount,
        currency: 'USD',
        description: 'Döviz çevirme (kur: ' + rate + ')',
        type: 'expense',
        created_at: new Date().toISOString()
    };

    var t2 = {
        id: Date.now() + 1,
        amount: tlAmount,
        currency: 'TL',
        description: 'Döviz çevirme ($' + formatNum(amount) + ')',
        type: 'deposit',
        created_at: new Date().toISOString()
    };

    saveTransaction(t1);
    saveTransaction(t2);

    var toastT = { currency: 'USD', type: 'convert', amount: amount };
    var toast = document.getElementById('success-toast');
    var toastText = document.getElementById('toast-text');
    var toastBalance = document.getElementById('toast-balance');

    toastText.textContent = '$' + formatNum(amount) + ' → ₺' + formatNum(tlAmount);
    toastText.style.color = '#e2b93b';

    var usd = getBalance('USD');
    var tl = getBalance('TL');
    toastBalance.innerHTML =
        '<div class="usd-text">Kalan: $' + formatNum(usd) + '</div>' +
        '<div class="tl-text">Kalan: ₺' + formatNum(tl) + '</div>';

    toast.classList.add('show');
    setTimeout(function() {
        toast.classList.remove('show');
        window.showScreen('main-screen');
    }, 2500);
};

function saveTransaction(t) {
    transactions.push(t);

    if (supabaseClient) {
        var data = {
            amount: t.amount,
            currency: t.currency,
            description: t.description,
            type: t.type,
            created_at: t.created_at
        };
        supabaseClient.from('transactions').insert([data]);
    }
    saveToLocal();
}

window.deleteTransaction = function(id) {
    var idx = -1;
    for (var i = 0; i < transactions.length; i++) {
        if (transactions[i].id === id) { idx = i; break; }
    }
    if (idx === -1) return;

    if (supabaseClient) {
        supabaseClient.from('transactions').delete().eq('created_at', transactions[idx].created_at);
    }

    transactions.splice(idx, 1);
    saveToLocal();
    renderHistory();
    updateBalances();
};

function showToast(t) {
    var toast = document.getElementById('success-toast');
    var toastText = document.getElementById('toast-text');
    var toastBalance = document.getElementById('toast-balance');

    var symbol = t.currency === 'USD' ? '$' : '₺';
    var sign = t.type === 'expense' ? '−' : '+';

    toastText.textContent = sign + symbol + formatNum(t.amount);
    toastText.style.color = t.type === 'expense' ? '#e94560' : '#4ecca3';

    var usd = getBalance('USD');
    var tl = getBalance('TL');
    toastBalance.innerHTML =
        '<div class="usd-text">Kalan: $' + formatNum(usd) + '</div>' +
        '<div class="tl-text">Kalan: ₺' + formatNum(tl) + '</div>';

    toast.classList.add('show');

    setTimeout(function() {
        toast.classList.remove('show');
        window.showScreen('main-screen');
    }, 2500);
}

function renderHistory() {
    var list = document.getElementById('history-list');

    if (transactions.length === 0) {
        list.innerHTML = '<div class="history-empty">Henüz işlem yok</div>';
        return;
    }

    var sorted = transactions.slice().sort(function(a, b) {
        return new Date(b.created_at) - new Date(a.created_at);
    });

    var html = '';
    for (var i = 0; i < sorted.length; i++) {
        var t = sorted[i];
        var symbol = t.currency === 'USD' ? '$' : '₺';
        var sign = t.type === 'expense' ? '−' : '+';
        var cls = t.type === 'expense' ? 'expense' : 'deposit';
        var date = new Date(t.created_at);
        var dateStr = date.toLocaleDateString('tr-TR', {
            day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'
        });

        html += '<div class="history-item">' +
            '<div class="history-item-left">' +
            '<div class="history-item-desc">' + escapeHtml(t.description) + '</div>' +
            '<div class="history-item-date">' + dateStr + '</div>' +
            '</div>' +
            '<div class="history-item-amount ' + cls + '">' + sign + symbol + formatNum(t.amount) + '</div>' +
            '<button class="history-item-delete" onclick="deleteTransaction(' + t.id + ')">Sil</button>' +
            '</div>';
    }
    list.innerHTML = html;
}

function escapeHtml(str) {
    var d = document.createElement('div');
    d.textContent = str;
    return d.innerHTML;
}

function saveToLocal() {
    try {
        localStorage.setItem('baba_hesap_transactions', JSON.stringify(transactions));
    } catch(e) {}
}

function loadFromLocal() {
    try {
        var data = localStorage.getItem('baba_hesap_transactions');
        if (data) {
            transactions = JSON.parse(data);
        }
    } catch(e) {}
}

function initApp() {
    try {
        if (typeof SUPABASE_URL !== 'undefined' && SUPABASE_URL !== 'BURAYA_SUPABASE_URL' && window.supabase) {
            supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
            supabaseClient.from('transactions')
                .select('*')
                .order('created_at', { ascending: true })
                .then(function(result) {
                    if (result.data && result.data.length > 0) {
                        transactions = result.data;
                        saveToLocal();
                    } else {
                        loadFromLocal();
                    }
                    updateBalances();
                })
                .catch(function() {
                    loadFromLocal();
                    updateBalances();
                });
        } else {
            loadFromLocal();
            updateBalances();
        }
    } catch(e) {
        loadFromLocal();
        updateBalances();
    }
}

if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(function() {});
}

initApp();
