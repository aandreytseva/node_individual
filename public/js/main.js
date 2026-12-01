// Подтверждение удаления: формы с атрибутом data-confirm
document.addEventListener('submit', (event) => {
  const form = event.target;
  const message = form.getAttribute('data-confirm');
  if (message && !window.confirm(message)) {
    event.preventDefault();
  }
});

// Flash-сообщения скрываются через 5 секунд
document.querySelectorAll('.alert-success').forEach((el) => {
  setTimeout(() => { el.style.display = 'none'; }, 5000);
});
