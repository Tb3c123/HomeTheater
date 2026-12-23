import './styles/tokens.css';
import './styles/base.css';

// Khung tạm của Giai đoạn 1; giao diện thật sẽ dựng ở giai đoạn sau.
const app = document.getElementById('app');
if (app) {
  const title = document.createElement('h1');
  title.textContent = 'Home Theater';
  const note = document.createElement('p');
  note.textContent = 'Đang xây dựng giao diện.';
  app.append(title, note);
}
