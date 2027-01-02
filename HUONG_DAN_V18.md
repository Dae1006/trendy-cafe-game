# Trendy Cafe V18: quán rộng hơn, xếp đồ, khách quen

Gói này gồm luôn V15, V16, V17. Save cũ dùng tiếp được.

## 1. Đưa lên repo

```
node trendy_v18.mjs "C:\duong\dan\trendy-cafe-game" --push
```

File này tự chép đủ file, kiểm tra từng file, commit, push, rồi kiểm tra lại trang đang chạy. **Không mở file game ra viết lại, không tạo bản "stub".** Mỗi file đều cần đủ nội dung.

Kiểm tra bất cứ lúc nào: `node tools/verify.mjs` (trong máy) và `node tools/verify.mjs --live` (trên mạng). Khi cố ý sửa game, chạy `node tools/verify.mjs --accept` rồi mới commit.

## 2. Cho OpenClaw tự cập nhật mỗi ngày

Cần: Node 18 trở lên, git đã đăng nhập GitHub, mô hình đang chạy (Ollama, LM Studio hoặc máy chủ kiểu OpenAI), OpenClaw đang chạy.

Mở PowerShell trong thư mục repo:

```
node tools/setup_openclaw.mjs
```

Muốn bot nhắn kết quả vào Telegram mỗi sáng thì thay bằng:

```
node tools/setup_openclaw.mjs --channel telegram --to SO_CHAT_ID
```

Lệnh này kiểm tra máy, cài skill `trendy-cafe-news` cho bot, rồi đặt lịch 6:10, 9:10, 12:10 và 18:10. Lần đầu trong ngày chạy được sẽ viết chuyện và đẩy lên, các lần sau im lặng. Sáng máy tắt thì trưa nó tự bù.

Thử ngay: `node tools/daily.mjs --push`

Máy có nhiều mô hình thì chọn mô hình giỏi tiếng Việt nhất, rồi khởi động lại OpenClaw:

```
setx LLM_MODEL "ten-mo-hinh"
```

Xem mã lịch: `openclaw cron list`. Chạy thử: `openclaw cron run MA`. Xem kết quả: `openclaw cron runs --id MA`. Gỡ: `openclaw cron remove MA`.

### Ra lệnh cho bot

| Nhắn | Bot chạy |
|---|---|
| "Hôm nay game có chuyện gì?" | `node tools/update_news.mjs --list` |
| "Bỏ chuyện số 2" | `node tools/daily.mjs --remove 2 --push` |
| "Viết lại bộ chuyện hôm nay" | `node tools/daily.mjs --force --push` |

### Mỗi lần chạy, công cụ làm gì

1. Đọc RSS của VnExpress, Tuổi Trẻ, Thanh Niên và Google Trends Việt Nam, chỉ lấy tin trong 48 giờ.
2. Loại tin buồn, bạo lực, chính trị, đồn đoán, đời tư (danh sách `BANNED` trong `events/news_rules.js`).
3. AI chọn 2 tin Việt Nam, 2 tin thế giới, 1 tin mạng xã hội, rồi kể lại mỗi tin trong 2 câu kèm câu hỏi.
4. Đối chiếu với bài gốc: có con số hoặc tên riêng lạ là bắt viết lại, 3 lần không được thì bỏ tin đó.
5. Link, tên báo, giờ đăng lấy thẳng từ RSS, AI không được viết.
6. Đủ 3 chuyện mới đăng. Không đủ thì giữ bộ cũ. Bộ cũ quá 3 ngày thì game tự cất đi.

Bước 4 bắt được số và tên bịa, **không bắt được mọi kiểu hiểu sai**. Hai tuần đầu nên liếc qua danh sách mỗi sáng, thấy chuyện nào lệch thì nhắn bot bỏ.

## 3. Mặt bằng quán

Cảnh quán nằm trong `cafe_scene_v18.js`, bảng `ROOMS` ở mục 2b. Mỗi loại quán một dòng:

| Trường | Nghĩa |
|---|---|
| `n` | Cạnh quán tính bằng ô (9, 11, 13, 15) |
| `tables` | Bàn: `[x, y, số ghế]` |
| `slots` | Chỗ bày đồ: `[x, y, khu]` |
| `rugs` | Thảm đánh dấu khu |
| `feat` | Vật cố định: đài phun nước, cây, đèn đường |

`x` chạy về bên phải phía trước, `y` chạy về bên trái phía trước. Quầy bar chiếm dải `x` 3 đến 9, `y` dưới 2.

Sau khi dời bàn hoặc chỗ bày đồ, mở game, dán `scene_check.js` vào console. Mục "lối đi" phải đạt: mọi ghế đều có đường tới cửa khi bày kín đồ.

Đồ thuộc khu nào thì xem `ZONE_OF`. Món mới thêm vào `TREND_ART` như trước, không cần chọn chỗ.

## 4. Khách và tương tác

Nằm trong `gameplay_v18.js`:

- `TUNE`: tỉ lệ khách quen ghé, số tim mỗi bậc, tiền tip khi khách ngắm đồ, mức lợi của độ hài hòa.
- `TALK`: câu nói theo loại khách. Thêm câu vào mảng là xong.
- `F`: danh sách khách quen. Thêm người mới vào cuối, đừng đổi `id` cũ vì save ghi theo `id`.
- `NAME`: tên tiếng Việt của đồ trang trí.

## 5. Chỉnh độ khó của 30 ngày sống sót

Sửa ở đầu `life_rules_v17.js`: `CAPITAL` (vốn), `LIVING` (tiền sống mỗi ngày), `WAGE` (lương một người mỗi ngày), bảng `LOC` (mặt bằng). Thêm chuyện mới: chép một mục trong `EVENTS`.

Số liệu là mô phỏng, không phải lời khuyên kinh doanh. Giữ dòng ghi chú này trong game.
