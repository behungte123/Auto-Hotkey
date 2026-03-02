// ====== CONSTANTS ======
const STORAGE_PREFIX = "hotkey_v2_";

// ====== STATE ======
let mode = "idle"; // idle | pickElement | bindKey
let activeHotkeyId = null;
let hotkeys = [];
let ignoreMouseUntil = 0;

const currentDomain = window.location.origin;
const storageKey = `${STORAGE_PREFIX}${currentDomain}`;

// ====== LOAD SETTINGS ON PAGE LOAD ======
chrome.storage.local.get([storageKey], (data) => {
    hotkeys = data[storageKey] || [];
    console.log(`✅ [Hotkey] Loaded ${hotkeys.length} hotkeys for ${currentDomain}`);
});

// ====== LISTEN TO MESSAGES FROM POPUP ======
chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === "START_PICK_ELEMENT") {
        activeHotkeyId = msg.hotkeyId;
        mode = "pickElement";
        showHint(`🎯 Click vào element để gán hotkey`);
        highlightElements(true);
    }

    if (msg.type === "START_BIND_KEY") {
        activeHotkeyId = msg.hotkeyId;
        mode = "bindKey";
        ignoreMouseUntil = Date.now() + 300;
        showHint(`⌨️ Bấm phím / chuột để gán  •  ESC để hủy`);
    }

    if (msg.type === "HOTKEY_DELETED") {
        hotkeys = hotkeys.filter(hk => hk.id !== msg.id);
    }

    if (msg.type === "SETTINGS_CLEARED") {
        hotkeys = [];
        mode = "idle";
        activeHotkeyId = null;
        showHint("🗑️ Đã xóa tất cả cài đặt");
    }
});

// ====== HIGHLIGHT ELEMENTS ON HOVER ======
let hoveredElement = null;

function highlightElements(enable) {
    if (enable) {
        document.addEventListener("mouseover", onMouseOver);
        document.addEventListener("mouseout", onMouseOut);
    } else {
        document.removeEventListener("mouseover", onMouseOver);
        document.removeEventListener("mouseout", onMouseOut);
        if (hoveredElement) {
            hoveredElement.style.outline = "";
            hoveredElement = null;
        }
    }
}

function onMouseOver(e) {
    if (mode !== "pickElement") return;
    if (hoveredElement) hoveredElement.style.outline = "";
    hoveredElement = e.target;
    hoveredElement.style.outline = "3px solid #6366f1";
}

function onMouseOut(e) {
    if (mode !== "pickElement") return;
    e.target.style.outline = "";
}

// ====== PICK ELEMENT (click capture) ======
document.addEventListener("click", (e) => {
    if (mode !== "pickElement") return;

    e.preventDefault();
    e.stopPropagation();

    highlightElements(false);

    const selector = generateSelector(e.target);
    const id = activeHotkeyId;

    // Update in-memory list
    let hk = hotkeys.find(h => h.id === id);
    if (hk) {
        hk.selector = selector;
    } else {
        console.warn("[Hotkey] Hotkey not found for id:", id);
        return;
    }

    chrome.storage.local.set({ [storageKey]: hotkeys }, () => {
        chrome.runtime.sendMessage({
            type: "ELEMENT_SELECTED",
            hotkeyId: id,
            selector,
            url: currentDomain
        });
    });

    mode = "idle";
    activeHotkeyId = null;
    ignoreMouseUntil = Date.now() + 300;
    showHint(`✅ Đã chọn element`);
}, true);

// ====== GENERATE SELECTOR ======
function generateSelector(element) {
    if (element.id) return `#${element.id}`;

    if (element.className && typeof element.className === "string") {
        const classes = element.className.trim().split(/\s+/).filter(c => c.length > 0);
        if (classes.length > 0) {
            return element.tagName.toLowerCase() + "." + classes.join(".");
        }
    }

    const parent = element.parentElement;
    if (parent) {
        const index = Array.from(parent.children).indexOf(element) + 1;
        return `${element.tagName.toLowerCase()}:nth-child(${index})`;
    }

    return element.tagName.toLowerCase();
}

// ====== BUILD KEY COMBO STRING ======
function buildKeyCombo(e) {
    const parts = [];
    if (e.ctrlKey) parts.push("Ctrl");
    if (e.altKey) parts.push("Alt");
    if (e.shiftKey) parts.push("Shift");
    if (e.metaKey) parts.push("Meta");
    const modifiers = ["Control", "Alt", "Shift", "Meta"];
    if (!modifiers.includes(e.key)) parts.push(e.key);
    return parts.join("+");
}

// ====== KEYBOARD HANDLER ======
document.addEventListener("keydown", (e) => {
    // --- BIND MODE: capture next key ---
    if (mode === "bindKey") {
        e.preventDefault();

        if (e.key === "Escape") {
            mode = "idle";
            activeHotkeyId = null;
            showHint("❌ Đã hủy");
            return;
        }

        // Don't bind a lone modifier key
        const modifiers = ["Control", "Alt", "Shift", "Meta"];
        if (modifiers.includes(e.key)) return;

        const id = activeHotkeyId;
        const keyValue = buildKeyCombo(e);

        let hk = hotkeys.find(h => h.id === id);
        if (hk) {
            hk.type = "keyboard";
            hk.value = keyValue;
        }
        chrome.storage.local.set({ [storageKey]: hotkeys }, () => {
            chrome.runtime.sendMessage({
                type: "KEY_BOUND",
                hotkeyId: id,
                keyType: "keyboard",
                keyValue,
                url: currentDomain
            });
        });

        mode = "idle";
        activeHotkeyId = null;
        showHint(`✅ Đã gán: ${keyValue}`);
        return;
    }

    // --- IDLE MODE: fire matching hotkeys ---
    if (mode === "idle") {
        const currentCombo = buildKeyCombo(e);
        let fired = false;
        hotkeys.forEach(hk => {
            if (hk.type === "keyboard" && hk.value === currentCombo && hk.selector) {
                triggerElement(hk.selector);
                fired = true;
            }
        });
        // Block default action if we fired something
        if (fired) e.preventDefault();
    }
});

// ====== MOUSE HANDLER ======
document.addEventListener("mousedown", (e) => {
    if (Date.now() < ignoreMouseUntil) return;

    // --- BIND MODE: capture mouse button ---
    if (mode === "bindKey") {
        if (e.button === 0) {
            showHint("⚠️ Không được gán chuột trái!");
            return;
        }
        e.preventDefault();

        const id = activeHotkeyId;
        const keyValue = String(e.button);

        let hk = hotkeys.find(h => h.id === id);
        if (hk) {
            hk.type = "mouse";
            hk.value = keyValue;
        }
        chrome.storage.local.set({ [storageKey]: hotkeys }, () => {
            chrome.runtime.sendMessage({
                type: "KEY_BOUND",
                hotkeyId: id,
                keyType: "mouse",
                keyValue,
                url: currentDomain
            });
        });

        mode = "idle";
        activeHotkeyId = null;
        const mouseName = { "1": "giữa", "2": "phải", "3": "phụ 1", "4": "phụ 2" }[keyValue] || keyValue;
        showHint(`✅ Đã gán chuột ${mouseName}`);
        return;
    }

    // --- IDLE MODE: fire matching mouse hotkeys (not left click) ---
    if (mode === "idle" && e.button !== 0) {
        let fired = false;
        hotkeys.forEach(hk => {
            if (hk.type === "mouse" && hk.value === String(e.button) && hk.selector) {
                e.preventDefault();
                triggerElement(hk.selector);
                fired = true;
            }
        });
    }
}, true);

// ====== TRIGGER ELEMENT ======
function triggerElement(selector) {
    const element = document.querySelector(selector);
    if (!element) {
        showHint("❌ Không tìm thấy element!");
        return;
    }
    const orig = element.style.outline;
    element.style.outline = "3px solid #6366f1";
    setTimeout(() => { element.style.outline = orig; }, 300);
    element.click();
}

// ====== UI HINT ======
function showHint(text, duration = 1800) {
    let hint = document.getElementById("__hotkey_hint");
    if (!hint) {
        hint = document.createElement("div");
        hint.id = "__hotkey_hint";
        hint.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            z-index: 2147483647;
            background: #1e1b4b;
            color: #fff;
            padding: 12px 16px;
            border-radius: 10px;
            font-size: 14px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            box-shadow: 0 8px 20px rgba(99,102,241,0.3);
            border-left: 3px solid #6366f1;
            opacity: 1;
            transition: opacity 0.3s;
        `;
        document.body.appendChild(hint);
    }
    hint.textContent = text;
    hint.style.opacity = "1";
    clearTimeout(hint._timer);
    hint._timer = setTimeout(() => {
        hint.style.opacity = "0";
        setTimeout(() => { if (hint.parentNode) hint.remove(); }, 300);
    }, duration);
}
