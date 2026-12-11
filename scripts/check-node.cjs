// Kiểm tra phiên bản Node TRƯỚC mọi lệnh npm (dev/build/test/lan).
// Lý do: Vite 6 trên Node < 20 chết vì lỗi cú pháp nhưng vẫn trả exit 0 (đã thử với Node 14.16)
// -> `npm run build` trông như "thành công" mà không có bản build nào. File này cố ý viết
// CommonJS + cú pháp cũ để chạy được cả trên Node 12/14 và báo lỗi rõ ràng.
'use strict';

var REQUIRED_MAJOR = 20;
var version = process.versions.node;
var major = parseInt(version.split('.')[0], 10);

if (!(major >= REQUIRED_MAJOR)) {
  console.error('');
  console.error('==================================================================');
  console.error(' LỖI: game này cần Node.js ' + REQUIRED_MAJOR + ' trở lên, máy đang dùng Node ' + version + '.');
  console.error(' (Vite trên Node cũ sẽ hỏng âm thầm mà vẫn báo thành công.)');
  console.error('');
  console.error(' Cách sửa trên Windows (đã cài nvm-windows):');
  console.error('   nvm use 20.19.4        (mở cửa sổ lệnh với quyền Administrator)');
  console.error(' Hoặc trong Git Bash, chỉ cho cửa sổ hiện tại:');
  console.error('   export PATH="/c/Users/<tên>/AppData/Roaming/nvm/v20.19.4:$PATH"');
  console.error(' Kiểm tra lại bằng:  node -v   (phải ra v20.x)');
  console.error('==================================================================');
  console.error('');
  process.exit(1);
}
