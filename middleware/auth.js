// 401: пользователь не вошёл — показываем форму входа с сообщением.
// Адрес запоминается, чтобы после входа вернуть пользователя обратно.
function renderUnauthorized(req, res) {
  if (req.method === 'GET') {
    req.session.returnTo = req.originalUrl;
  }
  return res.status(401).render('auth/login', {
    title: 'Вход',
    errors: [{ msg: 'Чтобы открыть эту страницу, войдите в систему' }],
    old: {}
  });
}

// Проверка: пользователь вошёл в систему
function isAuthenticated(req, res, next) {
  if (req.session && req.session.user) {
    return next();
  }
  return renderUnauthorized(req, res);
}

// Проверка: пользователь — администратор (проверка на сервере, а не только в EJS)
function isAdmin(req, res, next) {
  if (!req.session || !req.session.user) {
    return renderUnauthorized(req, res);
  }
  if (req.session.user.role !== 'admin') {
    return res.status(403).render('403', { title: 'Доступ запрещён' });
  }
  return next();
}

// Вошедшему пользователю незачем видеть формы входа и регистрации
function isGuest(req, res, next) {
  if (req.session && req.session.user) {
    return res.redirect('/profile');
  }
  return next();
}

module.exports = { isAuthenticated, isAdmin, isGuest };
