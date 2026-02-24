// ====== BACKGROUND SERVICE WORKER ======

// Lắng nghe khi extension được cài đặt
chrome.runtime.onInstalled.addListener(() => {
    console.log("Custom Hotkey Extension installed!");
});

// Lắng nghe messages từ content script và popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    // Log để debug
    console.log("Background received:", message);
    
    // Có thể thêm logic xử lý ở đây nếu cần
    return true;
});
