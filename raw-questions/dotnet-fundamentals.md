Title: C# & .NET Fundamentals (Đề mẫu)
Description: Bộ câu hỏi ôn tập nền tảng về C#, CLR, LINQ, Async/Await và ASP.NET Core.
Category: .NET Core / C#
Difficulty: Trung bình
DurationMinutes: 15

---

Câu 1: Kết quả in ra màn hình của đoạn code C# sau là gì?
```csharp
int a = 5;
object b = a; // Boxing
a = 10;
Console.WriteLine($"{a} - {b}");
```
A. 10 - 10
B. 5 - 5
C. 10 - 5
D. Lỗi runtime InvalidCastException
Đáp án: C
Giải thích: Biến `b` lưu bản sao giá trị `5` được boxing trên heap. Khi `a` thay đổi thành `10`, giá trị trong `b` vẫn là `5`.

---

Câu 2: Trong ASP.NET Core Dependency Injection, vòng đời (lifetime) nào tạo một instance mới cho mỗi HTTP request và dùng chung trong suốt request đó?
A. AddTransient
B. AddScoped
C. AddSingleton
D. AddStatic
Đáp án: B
Giải thích: `AddScoped` tạo một instance duy nhất cho mỗi scope (mặc định là mỗi HTTP request trong ASP.NET Core).

---

Câu 3: Đầu ra của truy vấn LINQ sử dụng Deferred Execution dưới đây là gì?
```csharp
var numbers = new List<int> { 1, 2, 3 };
var query = numbers.Where(n => n > 1);
numbers.Add(4);

Console.WriteLine(string.Join(", ", query));
```
A. 2, 3
B. 2, 3, 4
C. 1, 2, 3, 4
D. Lỗi Collection was modified
Đáp án: B
Giải thích: `Where` thực thi theo cơ chế Deferred Execution — truy vấn chỉ thực sự chạy khi được duyệt trong `string.Join`, lúc này `numbers` đã có thêm phần tử `4`.

---

Câu 4: Phát biểu nào đúng về `record` trong C# 9 trở lên?
A. `record` luôn là kiểu giá trị (value type) giống `struct`
B. Hai instance `record` có cùng giá trị các thuộc tính sẽ bằng nhau khi so sánh bằng `==`
C. `record` không thể kế thừa từ một `record` khác
D. `record` không hỗ trợ biểu thức `with`
Đáp án: B
Giải thích: `record` mặc định là reference type nhưng có value-based equality (so sánh theo giá trị các thuộc tính) và hỗ trợ non-destructive mutation qua từ khóa `with`.

---

Câu 5: Khi sử dụng `async`/`await` trong C#, kiểu trả về nào nên tránh dùng cho các phương thức bất đồng bộ thông thường (ngoại trừ event handler)?
A. Task
B. Task<T>
C. ValueTask<T>
D. void
Đáp án: D
Giải thích: Phương thức `async void` không thể được `await` và exception ném ra bên trong không thể bắt bằng `try/catch` ở caller, dễ làm crash tiến trình.
