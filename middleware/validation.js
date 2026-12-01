const { body, param, query, validationResult } = require('express-validator');
const { Op, where, fn, col } = require('sequelize');
const { User, Brand, Car } = require('../models');
const httpError = require('../utils/httpError');
const {
  BODY_TYPES, FUEL_TYPES, TRANSMISSIONS, STATUSES, SORT_FIELDS, MIN_YEAR
} = require('../config/carOptions');

const CURRENT_YEAR = new Date().getFullYear();

// Сообщения о конфликте уникальных данных → статус 409 вместо 400
const MSG = {
  EMAIL_TAKEN: 'Пользователь с таким email уже зарегистрирован',
  VIN_TAKEN: 'Автомобиль с таким VIN уже есть в базе',
  BRAND_TAKEN: 'Марка с таким названием уже существует'
};
const CONFLICT_MESSAGES = new Set(Object.values(MSG));

// 409 — если данные корректны и ошибка только в конфликте уникальности, иначе 400
function statusForErrors(errors) {
  return errors.every((e) => CONFLICT_MESSAGES.has(e.msg)) ? 409 : 400;
}

// id текущей записи при редактировании (чтобы не считать её саму дубликатом)
function currentId(req) {
  return req.params.id ? Number(req.params.id) : null;
}

/* ---------- Регистрация и вход ---------- */

const registerRules = [
  body('name')
    .trim()
    .notEmpty().withMessage('Введите имя')
    .isLength({ min: 2, max: 100 }).withMessage('Имя должно содержать от 2 до 100 символов'),
  body('email')
    .trim()
    .notEmpty().withMessage('Введите email')
    .isEmail().withMessage('Некорректный формат email')
    .toLowerCase()
    .custom(async (email) => {
      const exists = await User.findOne({ where: { email } });
      if (exists) throw new Error(MSG.EMAIL_TAKEN);
      return true;
    }),
  body('password')
    .notEmpty().withMessage('Введите пароль')
    .isLength({ min: 6 }).withMessage('Пароль должен содержать минимум 6 символов'),
  body('confirmPassword')
    .notEmpty().withMessage('Подтвердите пароль')
    .custom((value, { req }) => {
      if (value !== req.body.password) throw new Error('Пароли не совпадают');
      return true;
    })
];

const loginRules = [
  body('email')
    .trim()
    .notEmpty().withMessage('Введите email')
    .isEmail().withMessage('Некорректный формат email')
    .toLowerCase(),
  body('password')
    .notEmpty().withMessage('Введите пароль')
];

/* ---------- Марки ---------- */

const brandRules = [
  body('name')
    .trim()
    .notEmpty().withMessage('Введите название марки')
    .isLength({ min: 2, max: 100 }).withMessage('Название: от 2 до 100 символов')
    .custom(async (name, { req }) => {
      // Сравнение без учёта регистра: «bmw» и «BMW» — одна марка
      const conditions = [where(fn('lower', col('name')), name.toLowerCase())];
      const id = currentId(req);
      if (id) conditions.push({ id: { [Op.ne]: id } });
      if (await Brand.findOne({ where: { [Op.and]: conditions } })) throw new Error(MSG.BRAND_TAKEN);
      return true;
    }),
  body('country')
    .trim()
    .notEmpty().withMessage('Введите страну')
    .isLength({ min: 2, max: 100 }).withMessage('Страна: от 2 до 100 символов'),
  body('foundedYear')
    .trim()
    .notEmpty().withMessage('Введите год основания')
    .isInt({ min: 1800, max: CURRENT_YEAR }).withMessage(`Год основания — целое число от 1800 до ${CURRENT_YEAR}`)
    .toInt(),
  body('warrantyYears')
    .trim()
    .notEmpty().withMessage('Введите срок гарантии')
    .isInt({ min: 0, max: 15 }).withMessage('Гарантия — целое число лет от 0 до 15')
    .toInt(),
  body('description')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 2000 }).withMessage('Описание — не более 2000 символов')
];

/* ---------- Автомобили ---------- */

const carRules = [
  body('brandId')
    .notEmpty().withMessage('Выберите марку')
    .isInt({ min: 1 }).withMessage('Некорректная марка')
    .toInt()
    .custom(async (brandId) => {
      const brand = await Brand.findByPk(brandId);
      if (!brand) throw new Error('Выбранная марка не существует');
      return true;
    }),
  body('model')
    .trim()
    .notEmpty().withMessage('Введите модель')
    .isLength({ max: 100 }).withMessage('Модель — не более 100 символов'),
  body('vin')
    .trim()
    .toUpperCase()
    .notEmpty().withMessage('Введите VIN')
    .matches(/^[A-HJ-NPR-Z0-9]{17}$/).withMessage('VIN — ровно 17 символов: латинские буквы (кроме I, O, Q) и цифры')
    .custom(async (vin, { req }) => {
      const condition = { vin };
      const id = currentId(req);
      if (id) condition.id = { [Op.ne]: id };
      if (await Car.findOne({ where: condition })) throw new Error(MSG.VIN_TAKEN);
      return true;
    }),
  body('year')
    .trim()
    .notEmpty().withMessage('Введите год выпуска')
    .isInt({ min: MIN_YEAR, max: CURRENT_YEAR + 1 }).withMessage(`Год выпуска — от ${MIN_YEAR} до ${CURRENT_YEAR + 1}`)
    .toInt(),
  body('price')
    .trim()
    .notEmpty().withMessage('Введите цену')
    .isFloat({ min: 0, max: 100000000 }).withMessage('Цена — число от 0 до 100 000 000')
    .toFloat(),
  body('mileage')
    .trim()
    .notEmpty().withMessage('Введите пробег (0 для нового автомобиля)')
    .isInt({ min: 0, max: 2000000 }).withMessage('Пробег — целое число от 0 до 2 000 000 км')
    .toInt(),
  body('bodyType').isIn(BODY_TYPES).withMessage('Выберите тип кузова из списка'),
  body('fuelType').isIn(FUEL_TYPES).withMessage('Выберите тип топлива из списка'),
  body('transmission').isIn(TRANSMISSIONS).withMessage('Выберите коробку передач из списка'),
  body('color')
    .trim()
    .notEmpty().withMessage('Введите цвет')
    .isLength({ max: 50 }).withMessage('Цвет — не более 50 символов'),
  body('status').isIn(STATUSES).withMessage('Выберите статус из списка'),
  body('description')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 2000 }).withMessage('Описание — не более 2000 символов')
];

// Параметры поиска/фильтрации/сортировки в списке автомобилей
const carListRules = [
  query('q').optional().trim().isLength({ max: 100 }).withMessage('Поисковый запрос — не более 100 символов'),
  query('brandId').optional({ values: 'falsy' }).isInt({ min: 1 }).withMessage('Некорректная марка'),
  query('bodyType').optional({ values: 'falsy' }).isIn(BODY_TYPES).withMessage('Некорректный тип кузова'),
  query('fuelType').optional({ values: 'falsy' }).isIn(FUEL_TYPES).withMessage('Некорректный тип топлива'),
  query('status').optional({ values: 'falsy' }).isIn(STATUSES).withMessage('Некорректный статус'),
  query('minPrice').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('Минимальная цена — неотрицательное число'),
  query('maxPrice').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('Максимальная цена — неотрицательное число'),
  query('sort').optional({ values: 'falsy' }).isIn(Object.keys(SORT_FIELDS)).withMessage('Некорректное поле сортировки'),
  query('order').optional({ values: 'falsy' }).isIn(['asc', 'desc']).withMessage('Порядок сортировки: asc или desc')
];

// Проверка параметра :id. Некорректный id → 400 в центральный обработчик
const validateId = [
  param('id').isInt({ min: 1 }).withMessage('Некорректный идентификатор записи'),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return next(httpError(400, errors.array()[0].msg));
    }
    return next();
  }
];

module.exports = {
  registerRules,
  loginRules,
  brandRules,
  carRules,
  carListRules,
  validateId,
  statusForErrors
};
