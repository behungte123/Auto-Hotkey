// ====== CONSTANTS ======
const STORAGE_PREFIX = "hotkey_v2_";

let currentDomain = "";
let hotkeys = []; // Array of { id, name, selector, type, value }
let storageKey = "";

// ====== INIT ======
chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
    if (!tabs[0]) return;
    const tab = tabs[0];
    try {
        currentDomain = new URL(tab.url).origin;
    } catch (e) { return; }
    storageKey = `${STORAGE_PREFIX}${currentDomain}`;

    document.getElementById("domainBadge").textContent = new URL(currentDomain).hostname;

    loadAndRender();
});

// ====== LOAD & RENDER ======
function loadAndRender() {
    chrome.storage.local.get([storageKey], (data) => {
        hotkeys = data[storageKey] || [];
        renderList();
    });
}

function renderList() {
    const list = document.getElementById("hotkeyList");

    if (hotkeys.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">⌨️</div>
                <div>Chưa có hotkey nào</div>
                <div style="font-size:12px;margin-top:4px;">Nhấn "+ Thêm hotkey mới" để bắt đầu</div>
            </div>`;
        return;
    }

    list.innerHTML = hotkeys.map((hk, idx) => {
        const hasElement = !!hk.selector;
        const hasKey = !!(hk.type && hk.value);
        const isComplete = hasElement && hasKey;
        const dotClass = isComplete ? "complete" : (hasElement || hasKey ? "partial" : "");

        const selectorVal = hk.selector
            ? `<span class="meta-value">${truncate(hk.selector, 22)}</span>`
            : `<span class="meta-value empty">Chưa chọn</span>`;

        const keyVal = (hk.type && hk.value)
            ? `<span class="meta-value">${hk.type === 'keyboard' ? hk.value : '🖱️ ' + getMouseName(hk.value)}</span>`
            : `<span class="meta-value empty">Chưa gán</span>`;

        const statusLabel = isComplete ? "Hoàn chỉnh" : (hasElement ? "Thiếu phím" : "Chưa cấu hình");

        return `
        <div class="hotkey-item" data-id="${hk.id}" id="item-${hk.id}">
            <div class="hotkey-index">${idx + 1}</div>
            <div class="hotkey-info">
                <input class="hotkey-name" type="text" value="${escapeHtml(hk.name)}"
                    placeholder="Đặt tên..." data-id="${hk.id}" title="Nhấp để đổi tên" />
                <div class="hotkey-meta">
                    <div class="meta-row">
                        <span class="meta-label">EL</span>
                        ${selectorVal}
                    </div>
                    <div class="meta-row">
                        <span class="meta-label">KEY</span>
                        ${keyVal}
                    </div>
                    <div class="meta-row" style="margin-top:1px;">
                        <div class="status-dot ${dotClass}"></div>
                        <span style="font-size:10px;color:#94a3b8;">${statusLabel}</span>
                    </div>
                </div>
            </div>
            <div class="hotkey-actions">
                <button class="btn-icon btn-pick" title="Chọn element" data-id="${hk.id}">🎯</button>
                <button class="btn-icon btn-bind${!hasElement ? ' disabled' : ''}"
                    title="Gán phím tắt" data-id="${hk.id}" ${!hasElement ? 'disabled' : ''}>⌨️</button>
                <button class="btn-icon btn-delete" title="Xóa" data-id="${hk.id}">✕</button>
            </div>
        </div>`;
    }).join("");


    // Attach events
    list.querySelectorAll(".btn-pick").forEach(btn => {
        btn.addEventListener("click", () => startPickElement(btn.dataset.id));
    });
    list.querySelectorAll(".btn-bind:not(:disabled)").forEach(btn => {
        btn.addEventListener("click", () => startBindKey(btn.dataset.id));
    });
    list.querySelectorAll(".btn-delete").forEach(btn => {
        btn.addEventListener("click", () => deleteHotkey(btn.dataset.id));
    });
    list.querySelectorAll(".hotkey-name").forEach(input => {
        input.addEventListener("blur", () => renameFn(input.dataset.id, input.value));
        input.addEventListener("keydown", (e) => { if (e.key === "Enter") input.blur(); });
    });
}

// ====== HELPERS ======
function truncate(str, n) {
    return str.length > n ? str.slice(0, n) + "…" : str;
}

function escapeHtml(str) {
    return (str || "").replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function getMouseName(button) {
    return { "0": "Chuột trái", "1": "Chuột giữa", "2": "Chuột phải", "3": "Nút phụ 1", "4": "Nút phụ 2" }[button] || `Mouse ${button}`;
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function saveHotkeys(callback) {
    chrome.storage.local.set({ [storageKey]: hotkeys }, callback);
}

// ====== CRUD ======
document.getElementById("addHotkey").addEventListener("click", () => {
    const newHk = {
        id: generateId(),
        name: `Hotkey ${hotkeys.length + 1}`,
        selector: null,
        type: null,
        value: null
    };
    hotkeys.push(newHk);
    saveHotkeys(() => renderList());
});

function deleteHotkey(id) {
    if (!confirm("Bạn có chắc muốn xóa hotkey này?")) return;
    hotkeys = hotkeys.filter(hk => hk.id !== id);
    saveHotkeys(() => {
        renderList();
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (tabs[0]) chrome.tabs.sendMessage(tabs[0].id, { type: "HOTKEY_DELETED", id });
        });
    });
}

function renameFn(id, newName) {
    const hk = hotkeys.find(h => h.id === id);
    if (hk && newName.trim()) {
        hk.name = newName.trim();
        saveHotkeys(() => { });
    }
}

// ====== PICK ELEMENT ======
async function startPickElement(id) {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const hk = hotkeys.find(h => h.id === id);

    showEditingHint(hk ? hk.name : id);

    chrome.tabs.sendMessage(tab.id, { type: "START_PICK_ELEMENT", hotkeyId: id });
    window.close();
}

// ====== BIND KEY ======
async function startBindKey(id) {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const hk = hotkeys.find(h => h.id === id);

    showEditingHint(hk ? hk.name : id);

    chrome.tabs.sendMessage(tab.id, { type: "START_BIND_KEY", hotkeyId: id });
    window.close();
}

function showEditingHint(name) {
    const hint = document.getElementById("editingHint");
    document.getElementById("editingHintText").textContent = `Đang chỉnh sửa: ${name}`;
    hint.classList.add("show");
}

// ====== CLEAR ALL ======
document.getElementById("clearAll").addEventListener("click", () => {
    if (!confirm("Bạn có chắc muốn xóa TẤT CẢ hotkey cho website này?")) return;
    hotkeys = [];
    saveHotkeys(() => {
        renderList();
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (tabs[0]) chrome.tabs.sendMessage(tabs[0].id, { type: "SETTINGS_CLEARED" });
        });
    });
});

// ====== LISTEN UPDATES FROM CONTENT SCRIPT ======
chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === "ELEMENT_SELECTED") {
        const hk = hotkeys.find(h => h.id === msg.hotkeyId);
        if (hk) {
            hk.selector = msg.selector;
            saveHotkeys(() => renderList());
        }
    }

    if (msg.type === "KEY_BOUND") {
        const hk = hotkeys.find(h => h.id === msg.hotkeyId);
        if (hk) {
            hk.type = msg.keyType;
            hk.value = msg.keyValue;
            saveHotkeys(() => renderList());
        }
    }
});
