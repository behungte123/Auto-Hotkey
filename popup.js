// ====== DOM ELEMENTS ======
const pickElementBtn = document.getElementById("pickElement");
const bindKeyBtn = document.getElementById("bindKey");
const clearAllBtn = document.getElementById("clearAll");
const elementStatus = document.getElementById("elementStatus");
const keyStatus = document.getElementById("keyStatus");

let currentDomain = "";

// ====== LOAD TRẠNG THÁI ======
chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
    if (!tabs[0]) return;
    
    const tab = tabs[0];
    currentDomain = new URL(tab.url).origin;
    
    console.log("🌐 Domain:", currentDomain);
    
    loadStatus();
});

function loadStatus() {
    const storageKey = `hotkey_domain_${currentDomain}`;
    
    console.log("🔍 Loading with key:", storageKey);
    
    chrome.storage.local.get([storageKey], (data) => {
        // Reset UI
        elementStatus.textContent = "Chưa chọn element";
        elementStatus.classList.remove("active");
        keyStatus.textContent = "Chưa gán phím";
        keyStatus.classList.remove("active");
        pickElementBtn.textContent = "🎯 Chọn element trên trang";
        bindKeyBtn.disabled = true;
        
        if (data[storageKey]) {
            const settings = data[storageKey];
            
            if (settings.selector) {
                elementStatus.textContent = `✅ ${settings.selector}`;
                elementStatus.classList.add("active");
                pickElementBtn.textContent = "🔄 Chọn lại element";
                bindKeyBtn.disabled = false;
            }

            if (settings.type && settings.value) {
                bindKeyBtn.disabled = false;
                if (settings.type === "keyboard") {
                    keyStatus.textContent = `⌨️ Phím: ${settings.value}`;
                } else {
                    const mouseName = getMouseButtonName(settings.value);
                    keyStatus.textContent = `🖱️ ${mouseName}`;
                }
                keyStatus.classList.add("active");
            }
        }
        
        // Hiển thị domain
        const existing = document.querySelector('.url-hint');
        if (existing) existing.remove();
        
        if (currentDomain) {
            const hint = document.createElement("div");
            hint.className = "url-hint";
            hint.style.cssText = `
                font-size: 11px;
                color: #999;
                margin-top: 10px;
                text-align: center;
                padding: 5px;
                background: #f5f5f5;
                border-radius: 4px;
            `;
            
            const domain = new URL(currentDomain).hostname;
            hint.textContent = `🌐 Áp dụng cho: ${domain}`;
            
            document.body.appendChild(hint);
        }
    });
}

function getMouseButtonName(button) {
    const names = {
        "0": "Chuột trái",
        "1": "Chuột giữa",
        "2": "Chuột phải",
        "3": "Nút phụ 1",
        "4": "Nút phụ 2"
    };
    return names[button] || `Mouse ${button}`;
}

// ====== CHỌN ELEMENT ======
pickElementBtn.addEventListener("click", async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    chrome.tabs.sendMessage(tab.id, { 
        type: "START_PICK_ELEMENT"
    });
    
    window.close();
});

// ====== GÁN PHÍM ======
bindKeyBtn.addEventListener("click", async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    chrome.tabs.sendMessage(tab.id, { 
        type: "START_BIND_KEY"
    });
    
    window.close();
});

// ====== XÓA CÀI ĐẶT ======
clearAllBtn.addEventListener("click", () => {
    if (confirm(`Bạn có chắc muốn xóa cài đặt cho website này?`)) {
        const storageKey = `hotkey_domain_${currentDomain}`;
        
        chrome.storage.local.remove([storageKey], () => {
            elementStatus.textContent = "Chưa chọn element";
            elementStatus.classList.remove("active");
            keyStatus.textContent = "Chưa gán phím";
            keyStatus.classList.remove("active");
            pickElementBtn.textContent = "🎯 Chọn element trên trang";
            bindKeyBtn.disabled = true;
            
            // Thông báo cho content script reload
            chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                if (tabs[0]) {
                    chrome.tabs.sendMessage(tabs[0].id, { type: "SETTINGS_CLEARED" });
                }
            });
        });
    }
});

// ====== LẮNG NGHE CẬP NHẬT ======
chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === "ELEMENT_SELECTED") {
        elementStatus.textContent = `✅ ${msg.selector}`;
        elementStatus.classList.add("active");
        pickElementBtn.textContent = "🔄 Chọn lại element";
        bindKeyBtn.disabled = false;
    }

    if (msg.type === "KEY_BOUND") {
        if (msg.keyType === "keyboard") {
            keyStatus.textContent = `⌨️ Phím: ${msg.keyValue}`;
        } else {
            const mouseName = getMouseButtonName(msg.keyValue);
            keyStatus.textContent = `🖱️ ${mouseName}`;
        }
        keyStatus.classList.add("active");
    }
});
