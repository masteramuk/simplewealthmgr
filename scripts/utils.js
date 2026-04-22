const safe = (value) => (Number.isFinite(value) ? value : 0);

const fmt = (value) =>
    'RM ' + safe(Number(value)).toLocaleString('en-MY', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

const fmtK = (value) => {
    const amount = safe(Number(value));
    if (Math.abs(amount) >= 1_000_000) return 'RM ' + (amount / 1_000_000).toFixed(2) + 'M';
    if (Math.abs(amount) >= 1_000) return 'RM ' + (amount / 1_000).toFixed(1) + 'K';
    return fmt(amount);
};

const pct = (numerator, denominator) =>
    denominator === 0 ? '0.0%' : (safe(numerator / denominator * 100)).toFixed(1) + '%';

const $ = (id) => document.getElementById(id);

const set = (id, value) => {
    const el = $(id);
    if (el) el.innerText = value;
};

const escapeHtml = (value) =>
    String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');

const relativeTime = (date) => {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return 'JUST NOW';
    const diffMs = Date.now() - date.getTime();
    const diffMin = Math.max(0, Math.floor(diffMs / 60000));
    if (diffMin < 1) return 'JUST NOW';
    if (diffMin === 1) return '1 MIN AGO';
    if (diffMin < 60) return `${diffMin} MINS AGO`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours === 1) return '1 HOUR AGO';
    return `${diffHours} HOURS AGO`;
};

let toastTimer;
function closeToast() {
    const toastEl = $('toast');
    if (!toastEl) return;
    clearTimeout(toastTimer);
    toastEl.className = '';
}

function toast(message, type = 'success', detail = '') {
    const toastEl = $('toast');
    const messageEl = $('toast-msg');
    const iconEl = $('toast-icon');
    const detailEl = $('toast-detail');
    if (!toastEl || !messageEl || !iconEl || !detailEl) return;

    const icons = {
        success: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"/>',
        error: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M6 18L18 6M6 6l12 12"/>',
        info: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M13 16h-1v-4h-1m1-4h.01M12 2a10 10 0 100 20A10 10 0 0012 2z"/>'
    };

    toastEl.className = 'show ' + type;
    messageEl.innerText = message;
    detailEl.innerText = detail || '';
    detailEl.classList.toggle('hidden', !detail);
    iconEl.innerHTML = icons[type] || icons.info;
    clearTimeout(toastTimer);
    if (type !== 'error') {
        toastTimer = setTimeout(() => {
            closeToast();
        }, 3000);
    }
}

function formatErrorDetail(error) {
    if (!error) return '';
    if (typeof error === 'string') return error;
    return error.stack || error.message || String(error);
}

function errorToast(message, error) {
    toast(message, 'error', formatErrorDetail(error));
}

window.safe = safe;
window.fmt = fmt;
window.fmtK = fmtK;
window.pct = pct;
window.$ = $;
window.set = set;
window.escapeHtml = escapeHtml;
window.relativeTime = relativeTime;
window.toast = toast;
window.closeToast = closeToast;
window.errorToast = errorToast;
