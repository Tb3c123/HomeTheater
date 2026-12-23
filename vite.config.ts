import { defineConfig } from 'vite';

export default defineConfig({
  // Đường dẫn tương đối để đặt được ở thư mục con trên máy chủ tĩnh.
  base: './',
  // Trình duyệt TV thường cũ: hạ cú pháp thấp hơn mặc định của Vite.
  build: { target: 'es2019', cssTarget: 'chrome68' },
});
