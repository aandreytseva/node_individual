const { Op } = require('sequelize');
const { validationResult } = require('express-validator');
const { Car, Brand } = require('../models');
const httpError = require('../utils/httpError');
const { statusForErrors } = require('../middleware/validation');
const options = require('../config/carOptions');

// Поля, которые разрешено принимать из формы (защита от подмены лишних полей)
const CAR_FIELDS = ['brandId', 'model', 'vin', 'year', 'price', 'mileage',
  'bodyType', 'fuelType', 'transmission', 'color', 'status', 'description'];

function pickCarData(body) {
  const data = {};
  CAR_FIELDS.forEach((field) => { data[field] = body[field]; });
  data.description = data.description || null;
  return data;
}

// Экранирование % и _ для поиска через ILIKE
function escapeLike(text) {
  return text.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

// Отрисовка формы создания/редактирования вместе со списком марок
async function renderForm(res, view, locals, status = 200) {
  const brands = await Brand.findAll({ order: [['name', 'ASC']] });
  return res.status(status).render(view, { brands, options, errors: [], ...locals });
}

async function findCarOr404(id) {
  const car = await Car.findByPk(id, { include: [{ model: Brand, as: 'brand' }] });
  if (!car) throw httpError(404, 'Автомобиль не найден.');
  return car;
}

// GET /cars — список с поиском, фильтрами и сортировкой (всё на уровне Sequelize)
exports.index = async (req, res, next) => {
  try {
    const validation = validationResult(req);
    const errors = validation.array();
    const invalid = new Set(errors.map((e) => e.path));
    // Некорректные параметры игнорируем, остальные применяем
    const q = (key) => (invalid.has(key) ? '' : String(req.query[key] || '').trim());

    const filters = {
      q: q('q'),
      brandId: q('brandId'),
      bodyType: q('bodyType'),
      fuelType: q('fuelType'),
      status: q('status'),
      minPrice: q('minPrice'),
      maxPrice: q('maxPrice'),
      sort: q('sort') || 'createdAt',
      order: q('order') || 'desc'
    };

    const where = {};

    // Поиск без учёта регистра: модель, VIN, цвет или название марки
    if (filters.q) {
      const pattern = `%${escapeLike(filters.q)}%`;
      where[Op.or] = [
        { model: { [Op.iLike]: pattern } },
        { vin: { [Op.iLike]: pattern } },
        { color: { [Op.iLike]: pattern } },
        { '$brand.name$': { [Op.iLike]: pattern } }
      ];
    }

    // Фильтры
    if (filters.brandId) where.brandId = Number(filters.brandId);
    if (filters.bodyType) where.bodyType = filters.bodyType;
    if (filters.fuelType) where.fuelType = filters.fuelType;
    if (filters.status) where.status = filters.status;
    if (filters.minPrice || filters.maxPrice) {
      where.price = {};
      if (filters.minPrice) where.price[Op.gte] = Number(filters.minPrice);
      if (filters.maxPrice) where.price[Op.lte] = Number(filters.maxPrice);
    }

    // Сортировка в двух направлениях
    const order = [[filters.sort, filters.order.toUpperCase()]];
    if (filters.sort !== 'id') order.push(['id', 'ASC']);

    const [cars, brands] = await Promise.all([
      Car.findAll({ where, order, include: [{ model: Brand, as: 'brand', attributes: ['id', 'name'] }] }),
      Brand.findAll({ order: [['name', 'ASC']], attributes: ['id', 'name'] })
    ]);

    return res.status(errors.length ? 400 : 200).render('cars/index', {
      title: 'Автомобили',
      cars,
      brands,
      filters,
      options,
      errors
    });
  } catch (err) {
    return next(err);
  }
};

// GET /cars/:id
exports.show = async (req, res, next) => {
  try {
    const car = await findCarOr404(req.params.id);
    return res.render('cars/details', { title: `${car.brand.name} ${car.model}`, car });
  } catch (err) {
    return next(err);
  }
};

// GET /cars/new
exports.newForm = async (req, res, next) => {
  try {
    return await renderForm(res, 'cars/create', {
      title: 'Новый автомобиль',
      car: { status: 'В наличии', mileage: 0, brandId: req.query.brandId }
    });
  } catch (err) {
    return next(err);
  }
};

// POST /cars
exports.create = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const list = errors.array();
      return await renderForm(res, 'cars/create', {
        title: 'Новый автомобиль',
        car: req.body,
        errors: list
      }, statusForErrors(list));
    }

    const car = await Car.create(pickCarData(req.body));
    const brand = await Brand.findByPk(car.brandId);

    // Socket.IO: уведомляем всех подключённых пользователей без перезагрузки страницы
    req.app.get('io').emit('car:created', {
      id: car.id,
      title: `${brand.name} ${car.model} (${car.year})`,
      admin: req.session.user.name,
      createdAt: car.createdAt.toISOString()
    });

    req.session.flash = { type: 'success', text: `Автомобиль ${brand.name} ${car.model} добавлен` };
    return res.redirect(`/cars/${car.id}`);
  } catch (err) {
    return next(err);
  }
};

// GET /cars/:id/edit
exports.editForm = async (req, res, next) => {
  try {
    const car = await findCarOr404(req.params.id);
    return await renderForm(res, 'cars/edit', {
      title: `Редактирование: ${car.brand.name} ${car.model}`,
      car: car.get({ plain: true })
    });
  } catch (err) {
    return next(err);
  }
};

// POST /cars/:id/edit
exports.update = async (req, res, next) => {
  try {
    const car = await findCarOr404(req.params.id);
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const list = errors.array();
      return await renderForm(res, 'cars/edit', {
        title: `Редактирование: ${car.brand.name} ${car.model}`,
        car: { ...req.body, id: car.id },
        errors: list
      }, statusForErrors(list));
    }

    await car.update(pickCarData(req.body));
    req.session.flash = { type: 'success', text: 'Изменения сохранены' };
    return res.redirect(`/cars/${car.id}`);
  } catch (err) {
    return next(err);
  }
};

// POST /cars/:id/delete
exports.destroy = async (req, res, next) => {
  try {
    const car = await findCarOr404(req.params.id);
    const name = `${car.brand.name} ${car.model}`;
    await car.destroy();
    req.session.flash = { type: 'success', text: `Автомобиль ${name} удалён` };
    return res.redirect('/cars');
  } catch (err) {
    return next(err);
  }
};
