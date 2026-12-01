const { fn, col, literal } = require('sequelize');
const { Car, Brand, User } = require('../models');

// GET /statistics — все показатели считаются запросами к PostgreSQL
exports.index = async (req, res, next) => {
  try {
    const include = [{ model: Brand, as: 'brand', attributes: ['id', 'name'] }];

    const [
      totalCars,
      totalBrands,
      totalUsers,
      byStatus,
      byFuel,
      byBrand,
      avgPrice,
      inStockValue,
      avgMileage,
      mostExpensive,
      cheapest,
      newest
    ] = await Promise.all([
      // 1. Общее количество записей
      Car.count(),
      Brand.count(),
      User.count(),
      // 2. Распределение по статусу и по типу топлива
      Car.findAll({
        attributes: ['status', [fn('COUNT', col('id')), 'count']],
        group: ['status'],
        order: [[literal('count'), 'DESC']],
        raw: true
      }),
      Car.findAll({
        attributes: ['fuelType', [fn('COUNT', col('id')), 'count']],
        group: ['fuelType'],
        order: [[literal('count'), 'DESC']],
        raw: true
      }),
      // Количество и средняя цена по маркам
      Brand.findAll({
        attributes: [
          'id', 'name',
          [fn('COUNT', col('cars.id')), 'carCount'],
          [fn('AVG', col('cars.price')), 'avgPrice']
        ],
        include: [{ model: Car, as: 'cars', attributes: [] }],
        group: ['Brand.id'],
        order: [[literal('"carCount"'), 'DESC'], ['name', 'ASC']],
        raw: true
      }),
      // 3. Агрегированные значения
      Car.aggregate('price', 'avg', { plain: true }),
      Car.sum('price', { where: { status: 'В наличии' } }),
      Car.aggregate('mileage', 'avg', { plain: true }),
      // 4. Записи с максимальным и минимальным показателем
      Car.findOne({ order: [['price', 'DESC']], include }),
      Car.findOne({ order: [['price', 'ASC']], include }),
      Car.findOne({ order: [['year', 'DESC'], ['price', 'DESC']], include })
    ]);

    return res.render('statistics', {
      title: 'Статистика',
      stats: {
        totalCars,
        totalBrands,
        totalUsers,
        byStatus,
        byFuel,
        byBrand,
        avgPrice: Number(avgPrice) || 0,
        inStockValue: Number(inStockValue) || 0,
        avgMileage: Number(avgMileage) || 0,
        mostExpensive,
        cheapest,
        newest
      }
    });
  } catch (err) {
    return next(err);
  }
};
