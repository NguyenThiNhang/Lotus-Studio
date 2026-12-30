# Test

Cần Node 22+ (dùng `node:test`, không cài gì thêm).

```powershell
node --test tests/
```

`tests/load.mjs` nạp các file trong `src/` vào một sandbox (DOM, canvas, localStorage giả) và trả về các biến cần xem.
Mỗi file test một mảng: `brand` (dữ liệu thị trường), `gen` (bộ sinh mẫu), `series` (mẫu cố định), `blur` (làm mờ),
`pref` (tuỳ chọn, thị trường), `strings`/`video` (không còn chuỗi KE), `build` (chạy `py build.py` rồi soi file ra),
`canvas_tpl` (renderer trang Canva, ghi lại lời gọi ctx qua `ctxrec.mjs`), `tpl_data` (vẽ thử mọi trang trong `tpl/`), `studio_canva` (nhóm Mẫu Canva),
`pptx` (zip + slide XML), `canva_push` (client Gửi vào Canva). Worker: `node --test worker/test/`. Tool Python: `py -m unittest discover -s tools -p "test_*.py"`.
