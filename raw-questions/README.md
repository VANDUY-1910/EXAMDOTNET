# Thư mục câu hỏi gốc (`raw-questions/`)

Đặt các file câu hỏi gốc (`.docx`, `.pdf`, `.md`, `.txt`, hoặc `.json`) vào thư mục này, sau đó chạy lệnh:

```bash
npm run parse
```

Script `scripts/parse-questions.js` sẽ tự động chuyển đổi các file trong thư mục này thành các file JSON đề thi trong `src/data/tests/` và cập nhật `src/data/tests-index.json` để hiển thị trên ứng dụng web.

## Định dạng `.md` / `.txt` được hỗ trợ

```markdown
Title: Tên đề thi
Description: Mô tả ngắn về đề thi
Category: C# / .NET Core
Difficulty: Cơ bản
DurationMinutes: 15

---

Câu 1: Kết quả của đoạn code C# sau là gì?
```csharp
var list = new List<int> { 1, 2, 3 };
Console.WriteLine(list.Count);
```
A. 2
B. 3
C. 4
D. Lỗi biên dịch
Đáp án: B
Giải thích: List có 3 phần tử nên thuộc tính Count trả về 3.
```
