const { Car, Brand } = require('../models');

// GET / — главная страница: несколько последних автомобилей в наличии
exports.index = async (req, res, next) => {
  try {
    const [latestCars, carCount, brandCount] = await Promise.all([
      Car.findAll({
        where: { status: 'В наличии' },
        include: [{ model: Brand, as: 'brand', attributes: ['id', 'name'] }],
        order: [['createdAt', 'DESC'], ['id', 'DESC']],
        limit: 6
      }),
      Car.count({ where: { status: 'В наличии' } }),
      Brand.count()
    ]);
    return res.render('index', { title: 'Главная', latestCars, carCount, brandCount });
  } catch (err) {
    return next(err);
  }
};
