<div align="center">

<img src="128.png" width="180"/>

</div>

## 🔥 Auto Hotkey Extension

Một Chrome Extension giúp tự động hóa thao tác bàn phím (hotkey automation) để tăng tốc workflow khi làm việc hoặc học tập.

---

## 🚀 Giới thiệu

**Auto Hotkey Extension** cho phép người dùng:

* Tạo các phím tắt (hotkey)
* Tự động thực hiện hành động trên website
* Tăng tốc thao tác lặp lại
* Giảm thao tác thủ công

Extension hoạt động trực tiếp trên trình duyệt Chrome thông qua hệ thống background script và content script.

---

## 📂 Cấu trúc Project

```bash
Auto-Hotkey/
│
├── manifest.json      # Cấu hình extension
├── background.js      # Xử lý logic chạy nền
├── content.js         # Inject script vào website
├── popup.html         # Giao diện popup extension
├── popup.js           # Xử lý sự kiện UI
│
├── 16.png             # Icon 16x16
├── 48.png             # Icon 48x48
└── 128.png            # Icon 128x128
```

---

## ⚙️ Cài đặt Extension (Developer Mode)

### 1️⃣ Clone project

```bash
git clone https://github.com/behungte123/Auto-Hotkey.git
```

Hoặc tải ZIP về máy.

---

### 2️⃣ Mở Chrome Extensions

Truy cập:

```bash
chrome://extensions
```

---

### 3️⃣ Bật Developer Mode

Góc trên bên phải → bật **Developer mode**

---

### 4️⃣ Load Extension

👉 Chọn **Load unpacked**

👉 Trỏ tới thư mục project

Xong ✅ Extension sẽ xuất hiện trên thanh Chrome.

---

## 🧠 Cách hoạt động

* `background.js`
  → chạy nền, quản lý sự kiện hotkey.

* `content.js`
  → tương tác trực tiếp với trang web.

* `popup.html + popup.js`
  → giao diện người dùng để bật/tắt chức năng.

---

## ✨ Tính năng

* Hotkey automation
* Script chạy nền
* Tương tác DOM website
* Extension nhẹ, chạy nhanh

---

## 🛠 Công nghệ sử dụng

* JavaScript
* Chrome Extension API
* HTML / CSS

---

## 📌 Kế hoạch phát triển

* [ ] Custom hotkey UI
* [ ] Lưu cấu hình người dùng
* [ ] Profile automation
* [ ] Sync settings

---

## 👨‍💻 Tác giả

**Mạnh Hùng**

GitHub: https://github.com/behungte123

---

## ⭐ Đóng góp

Nếu project hữu ích hãy:

⭐ Star repo để ủng hộ nhé!

---
Made with ❤️ by Mạnh Hùng
