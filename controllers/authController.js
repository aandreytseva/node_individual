const bcrypt = require('bcrypt');
const { validationResult } = require('express-validator');
const { User } = require('../models');
const { statusForErrors } = require('../middleware/validation');

const SALT_ROUNDS = 10;

// В сессию кладём только безопасные данные — без пароля и hash
function toSessionUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

// Новая сессия при входе защищает от фиксации сессии
function startSession(req, user) {
  return new Promise((resolve, reject) => {
    const returnTo = req.session.returnTo;
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.user = toSessionUser(user);
      req.session.save((saveErr) => (saveErr ? reject(saveErr) : resolve(returnTo)));
    });
  });
}

// GET /register
exports.showRegister = (req, res) => {
  res.render('auth/register', { title: 'Регистрация', errors: [], old: {} });
};

// POST /register
exports.register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const list = errors.array();
      // Пароль обратно в форму не возвращаем
      return res.status(statusForErrors(list)).render('auth/register', {
        title: 'Регистрация',
        errors: list,
        old: { name: req.body.name, email: req.body.email }
      });
    }

    const { name, email, password } = req.body;
    const hash = await bcrypt.hash(password, SALT_ROUNDS);

    // Роль всегда user: выбрать admin при регистрации нельзя
    const user = await User.create({ name, email, password: hash, role: 'user', lastLogin: new Date() });

    await startSession(req, user);
    req.session.flash = { type: 'success', text: `Добро пожаловать, ${user.name}! Регистрация прошла успешно.` };
    return res.redirect('/profile');
  } catch (err) {
    return next(err);
  }
};

// GET /login
exports.showLogin = (req, res) => {
  res.render('auth/login', { title: 'Вход', errors: [], old: {} });
};

// POST /login
exports.login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).render('auth/login', {
        title: 'Вход',
        errors: errors.array(),
        old: { email: req.body.email }
      });
    }

    const { email, password } = req.body;
    const user = await User.findOne({ where: { email } });
    const passwordOk = user ? await bcrypt.compare(password, user.password) : false;

    if (!passwordOk) {
      return res.status(401).render('auth/login', {
        title: 'Вход',
        errors: [{ msg: 'Неверный email или пароль' }],
        old: { email }
      });
    }

    user.lastLogin = new Date();
    await user.save();

    const returnTo = await startSession(req, user);
    req.session.flash = { type: 'success', text: `Вы вошли как ${user.name}` };
    return res.redirect(returnTo || '/');
  } catch (err) {
    return next(err);
  }
};

// POST /logout — сессия полностью удаляется
exports.logout = (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('autosalon.sid');
    return res.redirect('/login');
  });
};

// GET /profile
exports.profile = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.session.user.id, {
      attributes: ['id', 'name', 'email', 'role', 'createdAt', 'lastLogin']
    });
    if (!user) {
      // Пользователь удалён из базы — завершаем сессию
      return req.session.destroy(() => res.redirect('/login'));
    }
    return res.render('profile', { title: 'Профиль', user });
  } catch (err) {
    return next(err);
  }
};
