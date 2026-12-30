# Test

Cần Node 22+ (dùng `node:test`, không cài gì thêm).

```powershell
node --test tests/
```

`tests/load.mjs` nạp các file trong `src/` vào một sandbox (DOM, canvas, localStorage giả) và trả về các biến cần xem.
Mỗi file test một mảng: `brand` (dữ liệu thị trường), `gen` (bộ sinh mẫu), `series` (mẫu cố định), `blur` (làm mờ),
`pref` (tuỳ chọn, thị trường), `strings`/`video` (không còn chuỗi KE), `build` (chạy `py build.py` rồi soi file ra).
