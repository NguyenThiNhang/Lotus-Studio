### Lotus Bot là ai
id: bot-la-ai
tags: bot
aliases: lotus bot la ai; ban la ai; bot la gi; gioi thieu bot
Tôi là linh vật hoa sen của Lotus Studio: hướng dẫn từng li từng tí, làm việc lặt vặt trong app khi bạn nhờ, và điền thiết kế vào Canva giúp bạn. Tôi không có AI: mọi câu trả lời lấy từ kho kiến thức và bảng lệnh có sẵn, nên tôi không bịa.
---
### Hỏi Lotus Bot thế nào
id: bot-cach-hoi
tags: bot, chat
aliases: hoi bot; cach hoi; go gi vao o chat; hoi khong dau
Gõ vào ô chat của tôi câu hỏi ngắn, có dấu hay không dấu đều được ("sua chu nhu nao", "canva share link"). Tôi tìm trong kho kiến thức; nếu nhiều mục gần nhau tôi hỏi lại "Ý bạn là…?" với 2–3 lựa chọn.
---
### Giao việc cho Lotus Bot
id: bot-giao-viec
tags: bot, lệnh
aliases: giao viec; nho bot lam; lenh bot; bot lam duoc gi
Tôi làm được việc trong app: "đổi sang US", "đổi khổ 9:16", "mở mục chữ", "bật che mặt", "tắt WhatsApp", "mẫu ngẫu nhiên", "tìm mẫu có chữ sketch", "tải ảnh này", "tải 5 ảnh UK mẫu Q&A", "điền vào Canva", "mở phím tắt", "bắt đầu tour", "hôm nay tôi làm gì rồi", "nhắc tôi 9:00 đăng bài". Gõ "lệnh" để xem đủ danh sách.
---
### Danh sách lệnh của Lotus Bot
id: bot-danh-sach-lenh
tags: bot, lệnh
aliases: danh sach lenh; cac lenh; lenh gi; help lenh
action: run:list-commands
Nhóm cài đặt: đổi thị trường, đổi khổ, đổi tông màu, bật/tắt WhatsApp, bật/tắt chữ chân, chọn logo. Nhóm mẫu: mẫu ngẫu nhiên, chọn loạt, tìm mẫu. Nhóm sửa: mở mục ảnh/chữ/logo/che mặt/màu, thêm miếng che, hoàn tác. Nhóm xuất: tải ảnh này, tải N ảnh, tải PPTX, điền vào Canva. Nhóm bot: tour, phím tắt, trí nhớ, nhắc việc, mục tiêu ngày, macro, tạm dừng, ẩn.
---
### Khi Lotus Bot thiếu thông tin
id: bot-hoi-lai
tags: bot, chat
aliases: bot hoi lai; thieu thong tin; chon uk hay us; chip tra loi
Nếu lệnh thiếu một chi tiết (ví dụ "đổi thị trường" mà không nói US hay UK), tôi hỏi đúng một câu kèm nút chọn. Bấm nút hoặc gõ trả lời; 30 giây không trả lời thì tôi bỏ qua.
---
### Lotus Bot hỏi xác nhận khi nào
id: bot-xac-nhan
tags: bot, an toàn
aliases: xac nhan; bot hoi co khong; viec nguy hiem; hoan tac lenh
Việc khó hoàn tác (xoá hết ảnh, xuất hơn 12 ảnh một lượt) tôi hỏi "Có / Không" trước, 15 giây không trả lời là huỷ. Việc thường tôi làm ngay và hiện nút "Hoàn tác" vài giây.
---
### Bảng lệnh nhanh Ctrl+K
id: bot-palette
tags: bot, lệnh
aliases: bang lenh nhanh; ctrl k; palette; tim lenh
action: run:open-palette
Ctrl+K mở bảng lệnh: gõ vài chữ, dùng mũi tên chọn, Enter chạy. Có cả lệnh, chủ đề hướng dẫn, tour và macro của bạn. Esc đóng.
---
### Macro: ghi và chạy lại chuỗi việc
id: bot-macro
tags: bot, macro
aliases: macro; ghi lai thao tac; chay lai; tu dong hoa
Gõ "ghi macro tên-gì-đó", làm các việc qua lệnh của tôi (đổi thị trường, chọn loạt, tải ảnh…), rồi gõ "dừng macro". Lần sau gõ "chạy macro tên-gì-đó" hoặc chọn trong Ctrl+K. Macro lưu trong trí nhớ, xuất/nhập được.
---
### Trí nhớ của Lotus Bot lưu gì
id: bot-tri-nho
tags: bot, trí nhớ
aliases: tri nho; bot nho gi; lich su; nhat ky
Tôi nhớ trên máy này: việc bạn đã làm (loại việc, thị trường, mẫu, giờ; không lưu ảnh), chủ đề tôi đã giải thích, câu hỏi tôi chưa trả lời được, macro, mục tiêu ngày, streak, huy hiệu, nhắc việc, và số lần bạn ném tôi. Tất cả nằm trong trình duyệt, không gửi đi đâu.
---
### Xuất trí nhớ ra file
id: bot-xuat-tri-nho
tags: bot, trí nhớ
aliases: xuat tri nho; sao luu; backup; tai file tri nho
action: run:mem-export
Tab Trí nhớ → "Xuất trí nhớ" tải file lotus-bot-memory.json. Giữ file này để chuyển sang máy khác hoặc phòng khi xoá dữ liệu trình duyệt. File chỉ có dữ liệu làm việc, không có ảnh, không có mật khẩu.
---
### Nhập trí nhớ từ file
id: bot-nhap-tri-nho
tags: bot, trí nhớ
aliases: nhap tri nho; khoi phuc; import memory; may moi
action: run:mem-import
Tab Trí nhớ → "Nhập trí nhớ" → chọn file lotus-bot-memory.json đã xuất. Tôi gộp lịch sử (không trùng), lấy lại macro, mục tiêu, nhắc việc và lựa chọn. File hỏng hoặc không phải của tôi thì tôi từ chối và giữ nguyên trí nhớ cũ.
---
### Xoá trí nhớ
id: bot-xoa-tri-nho
tags: bot, trí nhớ
aliases: xoa tri nho; quen het; reset bot; xoa du lieu bot
action: run:mem-clear
Tab Trí nhớ → "Xoá trí nhớ": tôi hỏi xác nhận rồi quên sạch (lịch sử, macro, streak, huy hiệu, nhắc việc). Lựa chọn của app (thị trường, WhatsApp) không bị ảnh hưởng.
---
### Nhắc việc trong app
id: bot-nhac-viec
tags: bot, nhắc việc
aliases: nhac viec; nhac toi; dat gio nhac; reminder
action: run:add-reminder
Gõ "nhắc tôi 9:00 đăng bài UK" hoặc thêm trong tab Trí nhớ. Khi app đang mở tới giờ đó tôi hiện bong bóng nhắc (mỗi ngày một lần cho mỗi nhắc). Tôi không gửi tin ra ngoài app, nên app phải đang mở.
---
### Mục tiêu ngày và tâm trạng của bot
id: bot-muc-tieu-ngay
tags: bot, mục tiêu
aliases: muc tieu ngay; bao nhieu anh mot ngay; bot lo lang; mat bot buon
action: run:set-goal
Đặt mục tiêu số ảnh tải mỗi ngày (mặc định 3) trong tab Trí nhớ. Càng về chiều mà chưa đủ, mặt tôi càng lo (bình thường → lo → toát mồ hôi → hoảng); đủ rồi là tôi thư giãn. Chỉ là nhắc vui, không chấm điểm ai.
---
### Streak và đóng băng
id: bot-streak
tags: bot, streak
aliases: streak; chuoi ngay; lien tiep; dong bang streak
Mỗi ngày có tải ít nhất một ảnh là streak +1. Bỏ một ngày thì dùng một lần "đóng băng" (có lại sau 7 ngày liên tiếp); bỏ hai ngày là về 0. Tôi chỉ ăn mừng mốc 7, 30, 100 ngày, không làm phiền mỗi ngày.
---
### Huy hiệu
id: bot-huy-hieu
tags: bot, huy hiệu
aliases: huy hieu; thanh tich; badge; achievement
action: run:show-badges
Có huy hiệu cho ảnh đầu tiên, 10 ảnh, 100 ảnh, dùng cả hai thị trường, điền Canva lần đầu, làm mờ feedback, streak 7 ngày, xoa đầu tôi 10 lần, ném tôi 3 lần (tôi nhớ đấy). Xem trong tab Trí nhớ; gõ "huy hiệu" để xem nhanh.
---
### Bot ngủ ban đêm
id: bot-ngu
tags: bot, tâm trạng
aliases: bot ngu; ban dem; 23h; bot khong tra loi
Từ 23:00 đến 6:00 tôi lim dim, nói nhỏ hơn và ít trêu; lệnh và hướng dẫn vẫn chạy bình thường. Thức khuya làm ảnh thì nhớ nghỉ, khách Mỹ cũng đang ngủ.
---
### Khi bạn đi vắng
id: bot-di-vang
tags: bot, trí nhớ
aliases: di vang; quay lai; luc toi vang; hom qua lam gi
action: run:away-report
Mở lại app sau hơn 6 tiếng, tôi tóm tắt lần trước bạn làm gì, streak còn không, nhắc việc nào sắp tới. Gõ "hôm nay tôi làm gì rồi" để xem bất cứ lúc nào.
---
### Lời của bot theo ngữ cảnh
id: bot-loi-ngu-canh
tags: bot, tâm trạng
aliases: bot noi gi; cau treu; thoi gian; ngay le; lau khong tuong tac
Tôi có bảng lời theo giờ (sáng, trưa, tối), theo ngày lễ Việt (Tết, 8/3, 20/10, Trung thu…), khi bạn rảnh tay 20 giây, khi quay lại tab, khi copy ảnh. Mỗi câu có ưu tiên và thời gian nghỉ nên tôi không lải nhải.
---
### Tạm dừng chuyển động của bot
id: bot-tam-dung
tags: bot, trợ năng
aliases: tam dung; dung nhuc nhich; bot dung yen; giam chuyen dong
action: run:toggle-pause
Nút "Tạm dừng" trong hộp của tôi làm tôi đứng yên, chỉ nói bằng chữ; bấm lại để tiếp tục. Máy bật "giảm chuyển động" (prefers-reduced-motion) thì tôi tự đứng yên.
---
### Ẩn bot 24 giờ
id: bot-an
tags: bot
aliases: an bot; tat bot; bot phien; khong muon thay bot
action: run:hide-bot
Nút "Ẩn 24 giờ" cất tôi đi, chỉ còn một nút nhỏ góc phải để gọi lại. Sau 24 giờ tôi tự quay lại. Nút "?" cạnh các mục vẫn hoạt động.
---
### Tour hướng dẫn từng bước
id: bot-tour
tags: bot, hướng dẫn
aliases: tour; huong dan tung buoc; chi toi xem; dan duong
action: tour:first
Gõ "bắt đầu tour" (lần đầu dùng app, 7 bước) hoặc "tour canva" (5 bước). Tôi làm tối màn hình, khoanh sáng đúng chỗ cần bấm, nói lời từng bước; bạn bấm đúng chỗ là tự qua bước. Esc để dừng, mũi tên để lùi/tiến.
---
### Chấm gợi ý trên nút chưa dùng
id: bot-cham-goi-y
tags: bot, hướng dẫn
aliases: cham nhap nhay; cham hong; goi y nut; da hieu
Nút quan trọng bạn chưa từng bấm có một chấm hồng nhấp nháy. Rê vào để đọc, bấm "Đã hiểu" là chấm biến mất vĩnh viễn (tôi nhớ trong trí nhớ).
---
### Tương tác với linh vật
id: bot-tuong-tac
tags: bot, linh vật
aliases: go dau; nem bot; xoa dau; choi voi bot; linh vat
Rê chuột gần: tôi né và liếc. Gõ đầu: tôi cà khịa (tăng dần). Bấm giữ rồi ném: tôi bay, nảy, xoay rồi choáng; ném ba lần là tôi sợ bạn. Xoa đầu (rê qua lại): tôi lim dim, toả hương sen và nói một câu dịu dàng. Chỉ để vui, không ảnh hưởng việc.
---
### Phản hồi câu trả lời của bot
id: bot-phan-hoi
tags: bot, chat
aliases: huu ich; chua dung; tra loi sai; gop y
Dưới mỗi câu trả lời có "Hữu ích" / "Chưa đúng". Tôi ghi vào trí nhớ kèm câu hỏi; quản trị xem file xuất để bổ sung kho kiến thức. Câu tôi không trả lời được cũng được ghi lại để học thêm (không có AI, học bằng tay của quản trị).
---
### Lotus Bot có AI không
id: bot-khong-ai
tags: bot
aliases: bot co ai khong; chatgpt; tri tue nhan tao; bot thong minh
Không. Tôi dùng kho kiến thức viết tay (hơn 300 mục) với tìm kiếm chịu được gõ không dấu và gõ sai, cộng bảng lệnh. Nhờ vậy tôi không bịa, không gửi gì lên máy chủ AI, và chạy cả khi mạng yếu.
---
### Bot trả lời sai hoặc không hiểu
id: bot-khong-hieu
tags: bot, chat
aliases: bot khong hieu; tra loi lac; khong tim thay; hoi lai cach khac
Thử gõ ngắn hơn với từ khoá chính ("chữ tràn", "logo trắng", "share link"), hoặc mở danh sách chủ đề bằng nút "?" cạnh mục bạn đang làm. Câu tôi không hiểu được ghi lại để quản trị bổ sung.
