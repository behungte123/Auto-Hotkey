// ====== BIẾN TOÀN CỤC ======
let mode = "idle"; // idle | pickElement | bindKey
let ignoreMouseUntil = 0;
let currentSelector = null;
let currentHotkeyType = null;
let currentHotkeyValue = null;

let currentDomain = window.location.origin;

// ====== LOAD CÀI ĐẶT KHI TRANG TẢI ======
const storageKey = `hotkey_domain_${currentDomain}`;

console.log("🔍 Loading settings for domain:", currentDomain);
console.log("🔑 Storage key:", storageKey);

chrome.storage.local.get([storageKey], (data) => {
    console.log("📦 Loaded data:", data);
    
    if (data[storageKey]) {
        const settings = data[storageKey];
        currentSelector = settings.selector;
        currentHotkeyType = settings.type;
        currentHotkeyValue = settings.value;
        
        console.log("✅ Settings loaded:", {
            selector: currentSelector,
            type: currentHotkeyType,
            value: currentHotkeyValue
        });
    } else {
        console.log("ℹ️ No settings found for this domain");
    }
});

// ====== NHẬN LỆNH TỪ POPUP ======
chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === "START_PICK_ELEMENT") {
        mode = "pickElement";
        showHint(`👆 Click vào element`);
        highlightElements(true);
    }

    if (msg.type === "START_BIND_KEY") {
        mode = "bindKey";
        ignoreMouseUntil = Date.now() + 300;
        showHint(`⌨️ Bấm phím/chuột - ESC để hủy`);
    }

    if (msg.type === "SETTINGS_CLEARED") {
        currentSelector = null;
        currentHotkeyType = null;
        currentHotkeyValue = null;
        showHint("🗑️ Đã xóa cài đặt");
    }
});

// ====== HIGHLIGHT ELEMENTS KHI HOVER ======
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
    hoveredElement = e.target;
    hoveredElement.style.outline = "3px solid #4CAF50";
}

function onMouseOut(e) {
    if (mode !== "pickElement") return;
    e.target.style.outline = "";
}

// ====== PICK ELEMENT ======
document.addEventListener("click", (e) => {
    if (mode !== "pickElement") return;

    e.preventDefault();
    e.stopPropagation();

    highlightElements(false);

    const selector = generateSelector(e.target);

    // Lưu vào domain key
    chrome.storage.local.get([storageKey], (data) => {
        const settings = data[storageKey] || {};
        settings.selector = selector;
        
        chrome.storage.local.set({ 
            [storageKey]: settings
        }, () => {
            console.log("✅ Đã lưu selector:", selector, "key:", storageKey);
            
            // Verify
            chrome.storage.local.get([storageKey], (verifyData) => {
                console.log("📦 Verify data:", verifyData);
            });
        });
    });

    chrome.runtime.sendMessage({
        type: "ELEMENT_SELECTED",
        selector: selector,
        url: currentDomain
    });

    currentSelector = selector;

    mode = "idle";
    ignoreMouseUntil = Date.now() + 300;
    showHint(`✅ Đã chọn element`);
}, true);

// ====== GENERATE SELECTOR ======
function generateSelector(element) {
    // Ưu tiên ID
    if (element.id) {
        return `#${element.id}`;
    }

    // Class name
    if (element.className && typeof element.className === 'string') {
        const classes = element.className.trim().split(/\s+/).filter(c => c.length > 0);
        if (classes.length > 0) {
            return element.tagName.toLowerCase() + '.' + classes.join('.');
        }
    }

    // Tag name + nth-child
    const parent = element.parentElement;
    if (parent) {
        const children = Array.from(parent.children);
        const index = children.indexOf(element) + 1;
        return `${element.tagName.toLowerCase()}:nth-child(${index})`;
    }

    return element.tagName.toLowerCase();
}

// ====== BIND KEYBOARD ======
document.addEventListener("keydown", (e) => {
    if (mode !== "bindKey") {
        // Kiểm tra hotkey đã gán
        if (currentHotkeyType === "keyboard" && e.key === currentHotkeyValue) {
            triggerHotkey();
        }
        return;
    }

    e.preventDefault();

    // ESC để hủy
    if (e.key === "Escape") {
        mode = "idle";
        showHint("❌ Đã hủy");
        return;
    }

    // Lưu vào domain key
    chrome.storage.local.get([storageKey], (data) => {
        const settings = data[storageKey] || {};
        settings.type = "keyboard";
        settings.value = e.key;
        
        chrome.storage.local.set({ 
            [storageKey]: settings
        }, () => {
            console.log("✅ Đã lưu keyboard:", e.key, "key:", storageKey);
            
            // Verify
            chrome.storage.local.get([storageKey], (verifyData) => {
                console.log("📦 Verify keyboard data:", verifyData);
            });
        });
    });

    chrome.runtime.sendMessage({
        type: "KEY_BOUND",
        keyType: "keyboard",
        keyValue: e.key,
        url: currentDomain
    });

    currentHotkeyType = "keyboard";
    currentHotkeyValue = e.key;

    mode = "idle";
    showHint(`✅ Đã gán phím: ${e.key}`);
});

// ====== BIND MOUSE ======
document.addEventListener("mousedown", (e) => {
    if (Date.now() < ignoreMouseUntil) {
        return;
    }

    if (mode !== "bindKey") {
        // Kiểm tra hotkey đã gán
        if (currentHotkeyType === "mouse" && String(e.button) === currentHotkeyValue) {
            e.preventDefault();
            triggerHotkey();
        }
        return;
    }

    // Không cho chuột trái
    if (e.button === 0) {
        showHint("⚠️ Không được gán chuột trái!");
        return;
    }

    e.preventDefault();

    // Lưu vào domain key
    chrome.storage.local.get([storageKey], (data) => {
        const settings = data[storageKey] || {};
        settings.type = "mouse";
        settings.value = String(e.button);
        
        chrome.storage.local.set({ 
            [storageKey]: settings
        }, () => {
            console.log("✅ Đã lưu mouse:", e.button, "key:", storageKey);
            
            // Verify
            chrome.storage.local.get([storageKey], (verifyData) => {
                console.log("📦 Verify mouse data:", verifyData);
            });
        });
    });

    chrome.runtime.sendMessage({
        type: "KEY_BOUND",
        keyType: "mouse",
        keyValue: String(e.button),
        url: currentDomain
    });

    currentHotkeyType = "mouse";
    currentHotkeyValue = String(e.button);

    mode = "idle";
    
    const mouseName = {
        "1": "giữa",
        "2": "phải",
        "3": "phụ 1",
        "4": "phụ 2"
    }[String(e.button)] || e.button;
    
    showHint(`✅ Đã gán chuột ${mouseName}`);
}, true);

// ====== TRIGGER HOTKEY ======
function triggerHotkey() {
    if (!currentSelector) return;

    const element = document.querySelector(currentSelector);
    
    if (!element) {
        showHint("❌ Không tìm thấy element!");
        return;
    }

    // Tạo hiệu ứng flash
    const originalOutline = element.style.outline;
    element.style.outline = "3px solid #FF5722";
    setTimeout(() => {
        element.style.outline = originalOutline;
    }, 300);

    // Click vào element
    element.click();
}

// ====== UI HINT ======
function showHint(text, duration = 1500) {
    let hint = document.getElementById("__hotkey_hint");
    if (!hint) {
        hint = document.createElement("div");
        hint.id = "__hotkey_hint";
        hint.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            z-index: 2147483647;
            background: #111;
            color: #fff;
            padding: 12px 16px;
            border-radius: 8px;
            font-size: 14px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            animation: slideIn 0.3s ease;
        `;
        document.body.appendChild(hint);
    }
    hint.textContent = text;
    
    clearTimeout(hint.timer);
    hint.timer = setTimeout(() => hint.remove(), duration);
}
