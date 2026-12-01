// Централизованный обработчик ошибок.
// Пользователь видит только понятное сообщение: без stack trace, SQL и содержимого .env.
// eslint-disable-next-line no-unused-vars
module.exports = (err, req, res, next) => {
  let status = err.status || err.statusCode || 500;
  let message = err.message;

  // Ошибки Sequelize переводим в понятные HTTP-статусы
  if (err.name === 'SequelizeUniqueConstraintError') {
    status = 409;
    message = 'Запись с такими данными уже существует.';
  } else if (err.name === 'SequelizeForeignKeyConstraintError') {
    status = 409;
    message = 'Операция невозможна: с этой записью связаны другие данные.';
  } else if (err.name === 'SequelizeValidationError') {
    status = 400;
    message = 'Некорректные входные данные.';
  }

  if (status >= 500) {
    // Подробности — только в консоль сервера
    console.error('[Ошибка]', err);
    status = 500;
    message = 'Внутренняя ошибка сервера. Попробуйте позже.';
  }

  if (res.headersSent) {
    return next(err);
  }

  if (status === 403) {
    return res.status(403).render('403', { title: 'Доступ запрещён' });
  }
  if (status === 404) {
    return res.status(404).render('404', { title: 'Не найдено', message });
  }

  return res.status(status).render('error', {
    title: `Ошибка ${status}`,
    status,
    message
  });
};
