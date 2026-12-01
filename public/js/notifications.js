// Клиент Socket.IO: показывает уведомление о новом автомобиле без перезагрузки страницы
(function () {
  if (typeof io === 'undefined') return;

  const socket = io();
  const container = document.getElementById('notifications');
  const AUTO_HIDE_MS = 8000;

  function formatDate(iso) {
    return new Date(iso).toLocaleString('ru-RU', { dateStyle: 'medium', timeStyle: 'short' });
  }

  function removeToast(toast) {
    toast.classList.add('toast-hide');
    setTimeout(() => toast.remove(), 300);
  }

  function showToast(data) {
    const toast = document.createElement('div');
    toast.className = 'toast';

    // textContent — защита от XSS: данные не вставляются как HTML
    const head = document.createElement('div');
    head.className = 'toast-head';
    head.textContent = 'Новый автомобиль в каталоге';

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'toast-close';
    close.setAttribute('aria-label', 'Закрыть');
    close.textContent = '×';
    close.addEventListener('click', () => removeToast(toast));
    head.appendChild(close);

    const link = document.createElement('a');
    link.href = `/cars/${data.id}`;
    link.className = 'toast-title';
    link.textContent = data.title;

    const meta = document.createElement('div');
    meta.className = 'toast-meta';
    meta.textContent = `Добавил: ${data.admin} · ${formatDate(data.createdAt)}`;

    toast.append(head, link, meta);
    container.appendChild(toast);

    setTimeout(() => removeToast(toast), AUTO_HIDE_MS);
  }

  socket.on('car:created', showToast);
})();
