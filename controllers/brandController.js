const { Op, fn, col } = require('sequelize');
const { validationResult } = require('express-validator');
const { Brand, Car } = require('../models');
const httpError = require('../utils/httpError');
const { statusForErrors } = require('../middleware/validation');

const BRAND_FIELDS = ['name', 'country', 'foundedYear', 'warrantyYears', 'description'];

function pickBrandData(body) {
  const data = {};
  BRAND_FIELDS.forEach((field) => { data[field] = body[field]; });
  data.description = data.description || null;
  return data;
}

async function findBrandOr404(id) {
  const brand = await Brand.findByPk(id);
  if (!brand) throw httpError(404, 'Марка не найдена.');
  return brand;
}

// GET /brands — список марок с количеством автомобилей
exports.index = async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim().slice(0, 100);
    const where = {};
    if (q) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${q}%` } },
        { country: { [Op.iLike]: `%${q}%` } }
      ];
    }

    const brands = await Brand.findAll({
      where,
      attributes: {
        include: [[fn('COUNT', col('cars.id')), 'carCount']]
      },
      include: [{ model: Car, as: 'cars', attributes: [] }],
      group: ['Brand.id'],
      order: [['name', 'ASC']]
    });

    return res.render('brands/index', { title: 'Марки', brands, q });
  } catch (err) {
    return next(err);
  }
};

// GET /brands/:id — марка и все её автомобили
exports.show = async (req, res, next) => {
  try {
    const brand = await Brand.findByPk(req.params.id, {
      include: [{ model: Car, as: 'cars' }],
      order: [[{ model: Car, as: 'cars' }, 'price', 'ASC']]
    });
    if (!brand) throw httpError(404, 'Марка не найдена.');
    return res.render('brands/details', { title: brand.name, brand });
  } catch (err) {
    return next(err);
  }
};

// GET /brands/new
exports.newForm = (req, res) => {
  res.render('brands/create', { title: 'Новая марка', brand: { warrantyYears: 3 }, errors: [] });
};

// POST /brands
exports.create = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const list = errors.array();
      return res.status(statusForErrors(list)).render('brands/create', {
        title: 'Новая марка', brand: req.body, errors: list
      });
    }
    const brand = await Brand.create(pickBrandData(req.body));
    req.session.flash = { type: 'success', text: `Марка ${brand.name} добавлена` };
    return res.redirect(`/brands/${brand.id}`);
  } catch (err) {
    return next(err);
  }
};

// GET /brands/:id/edit
exports.editForm = async (req, res, next) => {
  try {
    const brand = await findBrandOr404(req.params.id);
    return res.render('brands/edit', {
      title: `Редактирование: ${brand.name}`, brand: brand.get({ plain: true }), errors: []
    });
  } catch (err) {
    return next(err);
  }
};

// POST /brands/:id/edit
exports.update = async (req, res, next) => {
  try {
    const brand = await findBrandOr404(req.params.id);
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const list = errors.array();
      return res.status(statusForErrors(list)).render('brands/edit', {
        title: `Редактирование: ${brand.name}`, brand: { ...req.body, id: brand.id }, errors: list
      });
    }
    await brand.update(pickBrandData(req.body));
    req.session.flash = { type: 'success', text: 'Изменения сохранены' };
    return res.redirect(`/brands/${brand.id}`);
  } catch (err) {
    return next(err);
  }
};

// POST /brands/:id/delete — нельзя удалить марку, у которой есть автомобили (409)
exports.destroy = async (req, res, next) => {
  try {
    const brand = await findBrandOr404(req.params.id);
    const carCount = await Car.count({ where: { brandId: brand.id } });
    if (carCount > 0) {
      throw httpError(409, `Нельзя удалить марку «${brand.name}»: к ней привязано автомобилей — ${carCount}. Сначала удалите их или смените им марку.`);
    }
    await brand.destroy();
    req.session.flash = { type: 'success', text: `Марка ${brand.name} удалена` };
    return res.redirect('/brands');
  } catch (err) {
    return next(err);
  }
};
