[README.md](https://github.com/user-attachments/files/36490490/README.md)
[README.md](https://github.com/user-attachments/files/35778835/README.md)
# Hệ thống tra cứu văn bản nước ngoài – GitHub + Vercel + Google Sheets

## Cấu hình Admin theo yêu cầu hiện tại

Trong Vercel → Project → Settings → Environment Variables, khai báo:

- `ADMIN_USERNAME` = `Adminchungthuc`
- `ADMIN_PASSWORD` = `B@nco123#`
- `JWT_SECRET` = chuỗi bí mật ngẫu nhiên tối thiểu 32 ký tự

Không ghi ID/mật khẩu vào `index.html` hoặc đưa vào GitHub. Hai giá trị đăng nhập được kiểm tra ở API máy chủ. Có thể sử dụng `ADMIN_PASSWORD_HASH` thay cho `ADMIN_PASSWORD` nếu muốn dùng bcrypt.

## Lưu ý quan trọng về cấu trúc triển khai Vercel

Giải nén ZIP và đưa **toàn bộ nội dung bên trong** lên thư mục gốc của repository GitHub. `index.html`, `package.json`, `vercel.json`, `api/` và `lib/` phải nằm cùng cấp. Trong Vercel, đặt Root Directory là `./` (thư mục gốc repository), không chọn thư mục con khác. Đây là điều kiện để Vercel nhận diện các Serverless Functions trong `api/` và tránh lỗi `/api/data` trả về 404.

Trang chủ đã được chỉnh để kiểm tra phiên và tải dữ liệu ở chế độ im lặng khi khởi động. Nếu API chưa sẵn sàng, trang không bật hộp thoại lỗi khi vừa truy cập. Thông báo yêu cầu Admin chỉ xuất hiện khi người dùng bấm tab **Quản lý dữ liệu**. Việc ẩn thông báo khởi động không thay thế việc cấu hình API: cần kiểm tra `/api/data` sau khi Deploy để xác nhận dữ liệu thực sự tải được.


Bộ mã nguồn này chuyển website từ Google Apps Script HTML Service sang website tĩnh trên Vercel, đồng thời chuyển các thao tác đọc/ghi Google Sheets sang Vercel Serverless Functions.

## 1. Kiến trúc và phân quyền

- `index.html`: giao diện tra cứu, danh mục, OCR và màn hình quản trị.
- `api/data.js`: API đọc dữ liệu công khai từ Google Sheets.
- `api/compare.js`: API đối chiếu và ghi lịch sử tra cứu.
- `api/admin/*`: API quản trị. Mọi thao tác ghi/sửa/ngừng sử dụng đều yêu cầu phiên Admin hợp lệ ở máy chủ.
- `api/upload.js`: tải tệp lên Google Drive; chỉ Admin đã đăng nhập mới sử dụng được.
- `lib/sheets.js`: kết nối Google Sheets bằng tài khoản dịch vụ.
- `lib/auth.js`: xác thực Admin bằng bcrypt và phiên JWT lưu trong cookie `HttpOnly`, `Secure`, `SameSite=Strict`.
- `brandmark.svg`, `favicon.svg`: logo và biểu tượng trình duyệt riêng của website.

Người dùng thông thường chỉ đọc dữ liệu và sử dụng tra cứu/đối chiếu. Mục “Quản lý dữ liệu” luôn hiển thị trên thanh điều hướng. Khi người dùng bấm vào mục này mà chưa đăng nhập, website hiển thị thông báo “Chỉ có admin mới có quyền truy cập” và nút để mở màn hình đăng nhập Admin. Sau khi đăng nhập thành công, website tự chuyển vào màn hình quản lý dữ liệu. Quan trọng hơn, API ghi dữ liệu cũng kiểm tra cookie phiên tại máy chủ; ẩn nút trên trình duyệt không phải là lớp bảo vệ duy nhất.

## 2. Chuẩn bị Google Sheets

### 2.1. Dùng lại bảng tính hiện tại

Nếu bảng tính đang được Apps Script sử dụng đã có đủ bốn trang tính sau thì tiếp tục dùng chính bảng tính đó, không cần tạo bảng mới:

1. `DANH_MUC_VAN_BAN`
2. `QUOC_GIA`
3. `CAN_CU_PHAP_LY`
4. `LICH_SU_TRA_CUU`

Hàng đầu tiên phải có đúng các tên cột và đúng thứ tự dưới đây. Không đổi tên trang tính hoặc tên cột nếu chưa cập nhật tương ứng trong `lib/sheets.js`.

**DANH_MUC_VAN_BAN**

`ID | TEN_VIET_NAM | TEN_NUOC_NGOAI | TU_KHOA | QUOC_GIA | CO_QUAN_CAP | NHOM_CHUNG_THUC | PHAM_VI_APOSTILLE | YEU_CAU_HOP_PHAP_HOA | DIEU_KIEN | TRUONG_HOP_KHONG_CHUNG_THUC | CAN_CU_PHAP_LY | GHI_CHU | TRANG_THAI | NGAY_CAP_NHAT`

**QUOC_GIA**

`ID | QUOC_GIA | QUAN_HE_APOSTILLE | NGAY_HIEU_LUC | NGAY_HET_HIEU_LUC | GHI_CHU | NGUON_THAM_KHAO | TRANG_THAI`

**CAN_CU_PHAP_LY**

`ID | TEN_VAN_BAN | SO_KY_HIEU | DIEU_KHOAN | NGAY_HIEU_LUC | NGAY_HET_HIEU_LUC | DUONG_DAN | GHI_CHU`

**LICH_SU_TRA_CUU**

`THOI_GIAN | NGUOI_TRA_CUU | TEN_GIAY_TO | QUOC_GIA | CO_APOSTILLE | KET_QUA | LY_DO | FILE_DINH_KEM`

Nếu chưa có trang tính, tạo trang tính và nhập hàng tiêu đề theo đúng cấu trúc trên. Không xóa các dòng dữ liệu hiện có. Trước khi chuyển hệ thống, nên sao lưu toàn bộ Google Sheets.


**Lưu ý khi bổ sung cột ngày hết hiệu lực vào Google Sheets hiện có**

Nếu hai trang tính `QUOC_GIA` và `CAN_CU_PHAP_LY` đã có dữ liệu từ trước, cần chèn thêm một cột mới ngay sau cột `NGAY_HIEU_LUC` ở từng trang tính; đặt tên tiêu đề chính xác là `NGAY_HET_HIEU_LUC`. Không ghi đè hoặc xóa các cột/dòng dữ liệu cũ. Đối với bản ghi chưa có ngày hết hiệu lực, để trống ô tương ứng. Sau khi cập nhật tiêu đề và triển khai mã nguồn mới, các trường ngày hết hiệu lực sẽ được đọc, hiển thị, thêm mới và chỉnh sửa cùng bản ghi.

Ngày nhập theo định dạng `dd/MM/yyyy` (ví dụ `31/12/2028`). Trường ngày hết hiệu lực là thông tin do Admin cập nhật; việc bổ sung trường này không tự động thay đổi kết luận đối chiếu hiện hành. Cán bộ cần kiểm tra tình trạng hiệu lực và căn cứ nguồn trước khi sử dụng.

### 2.2. Tạo tài khoản dịch vụ Google

1. Mở Google Cloud Console và tạo/chọn một dự án.
2. Bật **Google Sheets API** và **Google Drive API**.
3. Tạo **Service Account**, tạo khóa JSON và tải tệp JSON về máy.
4. Mở Google Sheets đang sử dụng, chọn **Chia sẻ**, cấp quyền **Người chỉnh sửa** cho địa chỉ email `client_email` trong JSON của Service Account.
5. Nếu muốn dùng chức năng lưu tệp Drive, tạo một thư mục Drive riêng. Chia sẻ thư mục đó với `client_email` của Service Account với quyền phù hợp. Sao chép ID thư mục từ URL để cấu hình `DRIVE_FOLDER_ID`.

Không đưa tệp JSON Service Account lên GitHub, không gửi công khai và không đặt nội dung khóa trong `index.html`.

### 2.3. Lấy Spreadsheet ID

Mở URL Google Sheets có dạng:

`https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/edit`

Sao chép phần `SPREADSHEET_ID` ở giữa `/d/` và `/edit`. Với bảng tính hiện tại do người quản trị cung cấp, ID là `1XraLyjrgpg93RNwRe9nnk-4KCqeuYVB-0K_qJjHoo68`. Mã nguồn đã đặt ID này làm giá trị mặc định; vẫn nên khai báo cùng giá trị trong Vercel Environment Variables để dễ quản lý và thay đổi sau này.

### 2.4. Tổ chức Google Drive làm kho tài liệu nguồn

Tạo một thư mục gốc trong Google Drive, ví dụ `CSDL_GIAY_TO_NUOC_NGOAI`. Chia sẻ thư mục này cho email `client_email` của Service Account với quyền **Người chỉnh sửa**. Sao chép ID của thư mục từ URL và khai báo tại `DRIVE_FOLDER_ID` trên Vercel.

Có thể tạo các thư mục con để cán bộ dễ quản lý thủ công:

```text
CSDL_GIAY_TO_NUOC_NGOAI/
├── 01_VAN_BAN_PHAP_LUAT_VIET_NAM/
├── 02_CONG_UOC_HCCH_APOSTILLE/
├── 03_TAI_LIEU_CO_QUAN_NGOAI_GIAO/
├── 04_MAU_GIAY_TO_THEO_QUOC_GIA/
├── 05_TAI_LIEU_XAC_MINH_CO_QUAN_CAP/
└── 06_HO_SO_THAM_KHAO_NOI_BO/
```

Lưu ý: API tải tệp hiện tại đưa tệp vào **thư mục gốc** được khai báo tại `DRIVE_FOLDER_ID`; các thư mục con ở trên là cách phân loại thủ công, chưa có cơ chế tự chọn thư mục con theo loại tài liệu. Mỗi tệp tải lên qua website được ghi metadata vào tab `05_TAI_LIEU_NGUON` với trạng thái `CHO_RASOAT`. Cán bộ phải kiểm tra, bổ sung nguồn chính thức, ngày hiệu lực và liên kết với quốc gia/văn bản/căn cứ pháp lý trước khi đổi trạng thái thành `Đã phê duyệt`.

**Nguồn tài liệu nên lưu:**
- Văn bản quy phạm pháp luật Việt Nam: bản công bố từ Cơ sở dữ liệu quốc gia về văn bản pháp luật, Công báo điện tử hoặc cơ quan nhà nước có thẩm quyền.
- Công ước Apostille: văn bản Công ước, bảng tình trạng thành viên, ngày có hiệu lực, phản đối/tuyên bố và thông tin cơ quan có thẩm quyền từ HCCH.
- Tài liệu quốc gia nước ngoài: mẫu giấy tờ, hướng dẫn xác minh và thông tin cơ quan cấp từ website chính thức của cơ quan nhà nước/cơ quan đại diện.
- Tài liệu nghiệp vụ: chỉ lưu tài liệu được phép sử dụng, có nguồn gốc và ngày cập nhật rõ ràng.

Không dùng bản scan không rõ nguồn, trang tổng hợp thương mại hoặc tài liệu do người dùng tải lên làm căn cứ pháp lý duy nhất. Bản lưu Drive là tài liệu tham khảo; cần lưu cả URL nguồn chính thức và thông tin hiệu lực trong Google Sheets. Không tải lên hồ sơ có dữ liệu cá nhân/bí mật công tác nếu chưa được cơ quan cho phép.

## 3. Tạo thông tin Admin

Yêu cầu Node.js 20 trở lên.

Tại thư mục dự án, cài thư viện:

```bash
npm install
```

Tạo chuỗi băm mật khẩu Admin bằng bcrypt:

```bash
node scripts/hash-password.js "MatKhauAdminDaiItNhat12KyTu"
```

Sao chép chuỗi kết quả để đặt làm `ADMIN_PASSWORD_HASH`. Không đặt mật khẩu gốc trong mã nguồn hoặc trong GitHub. Dùng mật khẩu dài, riêng biệt và không dùng chung với tài khoản công vụ khác.

Tạo JWT secret ngẫu nhiên:

```bash
openssl rand -base64 48
```

## 4. Cấu hình biến môi trường trên Vercel

Vào **Vercel → Project → Settings → Environment Variables**, thêm các biến sau cho Production (và Preview nếu cần):

| Tên biến | Giá trị |
|---|---|
| `SPREADSHEET_ID` | `1XraLyjrgpg93RNwRe9nnk-4KCqeuYVB-0K_qJjHoo68` |
| `GOOGLE_SERVICE_ACCOUNT_JSON_BASE64` | Toàn bộ JSON Service Account đã mã hóa Base64 thành một dòng |
| `ADMIN_USERNAME` | Tên đăng nhập Admin do đơn vị tự đặt |
| `ADMIN_PASSWORD_HASH` | Chuỗi bcrypt tạo ở mục 3 |
| `JWT_SECRET` | Chuỗi ngẫu nhiên tối thiểu 32 ký tự ở mục 3 |
| `DRIVE_FOLDER_ID` | ID thư mục Drive; chỉ cần nếu dùng chức năng tải tệp lên Drive |

Để mã hóa JSON trên macOS/Linux:

```bash
base64 -i service-account.json | tr -d '\n'
```

Trên Windows PowerShell:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("service-account.json"))
```

Dán kết quả vào `GOOGLE_SERVICE_ACCOUNT_JSON_BASE64`. Không dán JSON vào README, không commit JSON vào repository. Sau khi thêm/sửa biến môi trường, phải **Redeploy** để phiên bản triển khai nhận cấu hình mới.

## 5. Đưa mã nguồn lên GitHub và Vercel

1. Tạo một repository GitHub mới, ví dụ `tra-cuu-van-ban-nuoc-ngoai`.
2. Đưa toàn bộ thư mục dự án lên repository. Cấu trúc tối thiểu:

```text
.
├── index.html
├── brandmark.svg
├── favicon.svg
├── package.json
├── vercel.json
├── README.md
├── api/
│   ├── data.js
│   ├── compare.js
│   ├── upload.js
│   └── admin/
│       ├── login.js
│       ├── logout.js
│       ├── me.js
│       ├── documents.js
│       ├── countries.js
│       └── legal.js
├── lib/
│   ├── auth.js
│   ├── data.js
│   └── sheets.js
└── scripts/
    └── hash-password.js
```

3. Trên Vercel, chọn **Add New → Project**, Import repository GitHub.
4. Framework Preset chọn **Other**; Build Command và Output Directory để trống theo cấu hình mặc định cho static site/serverless functions.
5. Thêm các biến môi trường ở mục 4.
6. Nhấn **Deploy**.
7. Sau khi deploy, mở website và kiểm tra dữ liệu, đăng nhập Admin, thêm thử một bản ghi kiểm tra rồi xác nhận dòng mới xuất hiện trong Google Sheets.

Khi cập nhật mã nguồn về sau: commit/push lên nhánh GitHub đã kết nối. Vercel sẽ tự triển khai lại. Khi chỉ cập nhật dữ liệu, không cần sửa code hay deploy lại.

## 6. Cách cập nhật dữ liệu làm cơ sở tra cứu

### 6.1. Cập nhật qua giao diện Admin

1. Mở website và bấm mục **Quản lý dữ liệu** trên thanh điều hướng.
2. Website hiển thị thông báo **“Chỉ có admin mới có quyền truy cập”**. Chọn **Đăng nhập Admin**.
3. Nhập tên đăng nhập và mật khẩu Admin được cấu hình trong biến môi trường Vercel.
3. Chọn **Quản lý dữ liệu**.
4. Cập nhật một trong các nhóm dữ liệu:
   - **Danh mục văn bản:** tên tiếng Việt, tên nước ngoài, từ khóa, quốc gia, cơ quan cấp, nhóm chứng thực, phạm vi Apostille, yêu cầu hợp pháp hóa, điều kiện, trường hợp không chứng thực, căn cứ pháp lý và ghi chú.
   - **Quốc gia và Apostille:** tên quốc gia, quan hệ áp dụng, ngày hiệu lực, ngày hết hiệu lực, nguồn tham khảo và ghi chú.
   - **Căn cứ pháp lý:** tên văn bản, số ký hiệu, điều khoản, ngày hiệu lực, ngày hết hiệu lực, đường dẫn nguồn và ghi chú.
5. Nhấn nút **Lưu** tương ứng. Hệ thống ghi dữ liệu vào Google Sheets và tải lại dữ liệu mới.
6. Đăng xuất Admin sau khi hoàn tất.

Khi cần ngừng sử dụng bản ghi văn bản/quốc gia, dùng nút **Ngừng**. Hệ thống đánh dấu `INACTIVE`, không xóa dòng dữ liệu khỏi bảng tính. Bản ghi đã ngừng sẽ không còn được đưa vào tra cứu công khai.

### 6.2. Cập nhật trực tiếp trong Google Sheets

Admin có thể cập nhật trực tiếp các trang tính nếu cần nhập hàng loạt. Phải giữ nguyên hàng tiêu đề và cấu trúc cột. Các giá trị quan trọng:

- `TRANG_THAI`: dùng `ACTIVE` để đưa vào tra cứu; `INACTIVE` để loại khỏi tra cứu.
- `NHOM_CHUNG_THUC`: `KHONG_DIEU_KIEN`, `CO_DIEU_KIEN`, `CAN_XAC_MINH`, `KHONG_DUOC_CHUNG_THUC`.
- `PHAM_VI_APOSTILLE`: `TRONG_PHAM_VI`, `NGOAI_PHAM_VI`, `CAN_XAC_MINH`.
- `YEU_CAU_HOP_PHAP_HOA`: `CAN_XAC_MINH`, `CAN_HOP_PHAP_HOA`, `APOSTILLE`, `MIEN`.
- `QUAN_HE_APOSTILLE`: `AP_DUNG`, `KHONG_AP_DUNG`, `CHUA_AP_DUNG`, `CAN_XAC_MINH`.

Để căn cứ pháp lý trong trang tính `04_CAN_CU_PHAP_LY` xuất hiện trong kết quả đối chiếu, trường `CAN_CU_PHAP_LY` của bản ghi giấy tờ cần chứa đúng tên văn bản hoặc số ký hiệu tương ứng. Nếu không tìm thấy bản ghi tương ứng, hệ thống hiển thị nội dung trực tiếp trong trường `CAN_CU_PHAP_LY` của giấy tờ.

Mỗi bản ghi văn bản/quốc gia cần có `ID` duy nhất. Khi nhập trực tiếp, có thể dùng UUID làm ID. Không dùng dấu cách thừa hoặc tự đặt giá trị trạng thái khác các mã quy ước trên. Khi thay đổi trực tiếp trên Sheets, website sẽ nhận dữ liệu mới ở lần tải lại trang hoặc lần gọi API kế tiếp; không cần redeploy.

### 6.3. Quy trình kiểm soát dữ liệu trước khi đưa vào sử dụng

1. Xác định đúng loại giấy tờ, tên gọi khác, quốc gia và cơ quan cấp.
2. Kiểm tra nguồn chính thức, phạm vi áp dụng, ngày hiệu lực và tình trạng văn bản.
3. Ghi rõ căn cứ pháp lý, điều khoản và đường dẫn nguồn để người sử dụng có thể kiểm tra.
4. Nếu chưa đủ cơ sở, đặt trạng thái tương ứng là `CAN_XAC_MINH`; không tự suy đoán.
5. Kiểm tra thử bằng phân hệ đối chiếu sau khi lưu; rà soát kết quả và dữ liệu nguồn.
6. Lưu lịch sử thay đổi/nguồn kiểm chứng theo quy trình nội bộ của đơn vị.

## 7. Logo và favicon

- Logo hiển thị trên đầu trang: `brandmark.svg`.
- Biểu tượng tab trình duyệt: `favicon.svg`.

Muốn thay logo, thay nội dung hai tệp SVG bằng logo được đơn vị phê duyệt, giữ nguyên tên tệp hoặc cập nhật đường dẫn trong `index.html`. Commit/push để Vercel triển khai phiên bản mới. Biểu tượng Vercel ở giao diện quản trị dự án Vercel không phải favicon của website; người truy cập website sẽ thấy favicon riêng sau khi trình duyệt làm mới cache.

## 8. Lưu ý kỹ thuật và bảo mật

- API đọc dữ liệu và đối chiếu là công khai theo yêu cầu vận hành website. API thêm/sửa/ngừng dữ liệu và API tải tệp Drive yêu cầu Admin.
- Không chia sẻ Google Sheets quyền chỉnh sửa cho người dùng thông thường. Chỉ cấp quyền cho Service Account và người quản trị dữ liệu được đơn vị cho phép.
- Cookie Admin là cookie `HttpOnly`, `Secure`, `SameSite=Strict`, hết hạn sau 8 giờ. Khi hết hạn, Admin cần đăng nhập lại.
- Giới hạn tải tệp qua giao diện là 3 MB để phù hợp giới hạn request body của Vercel Functions. Chức năng lưu Drive chỉ dành cho Admin; OCR tại trình duyệt vẫn có thể dùng để nhận diện nội dung.
- Không tải lên hệ thống giấy tờ có dữ liệu cá nhân, bí mật nhà nước, bí mật công tác hoặc dữ liệu mà cơ quan không cho phép xử lý trên nền tảng này. Việc lưu tệp vào Google Drive cần được đơn vị cho phép và cấu hình quyền truy cập phù hợp.
- Nên bật xác thực nhiều yếu tố cho tài khoản Google quản lý bảng tính và tài khoản GitHub/Vercel; hạn chế số người có quyền Admin; thay mật khẩu và `JWT_SECRET` khi có sự cố.
- Bản mã nguồn này chưa tích hợp cơ chế rate limiting đăng nhập ở tầng ứng dụng. Nên bật Vercel Firewall/Rate Limiting hoặc lớp bảo vệ tương đương nếu triển khai cho phạm vi truy cập rộng; theo dõi Runtime Logs để phát hiện đăng nhập bất thường.
- Không đưa khóa Service Account, mật khẩu, `JWT_SECRET` hoặc file `.env` lên GitHub.
- Dữ liệu pháp luật, quan hệ Apostille, điều kiện chứng thực phải được cán bộ có trách nhiệm kiểm tra nguồn chính thức và thời điểm hiệu lực trước khi nhập. Kết quả website chỉ hỗ trợ đối chiếu, không thay thế kiểm tra bản chính, xác minh và quyết định của người có thẩm quyền.

## 9. Xử lý lỗi thường gặp

| Hiện tượng | Kiểm tra |
|---|---|
| API báo thiếu `SPREADSHEET_ID` | Kiểm tra biến môi trường Vercel và Redeploy. |
| `The caller does not have permission` | Chia sẻ Google Sheets cho `client_email` của Service Account với quyền Editor. |
| Không tìm thấy trang tính | Kiểm tra đúng tên các tab theo workbook, đặc biệt `01_QUOC_GIA`, `02_DANH_MUC_VAN_BAN`, `03_DIEU_KIEN_CHUNG_THUC`, `04_CAN_CU_PHAP_LY`, `05_TAI_LIEU_NGUON`, `06_MIEN_HOP_PHAP_HOA` và hàng tiêu đề. |
| Đăng nhập Admin luôn thất bại | Kiểm tra `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`; tạo lại hash nếu cần. |
| Đăng nhập được nhưng bị báo hết phiên | Kiểm tra `JWT_SECRET`, đồng hồ hệ thống và cookie; Redeploy sau khi đổi biến. |
| Lưu Drive thất bại | Bật Google Drive API, đặt `DRIVE_FOLDER_ID` và chia sẻ thư mục cho Service Account. |
| Dữ liệu cập nhật chưa hiển thị | Tải lại trang, kiểm tra `TRANG_THAI` và ID; xem Vercel Runtime Logs. |

