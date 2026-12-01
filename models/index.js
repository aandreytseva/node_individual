const sequelize = require('../config/database');
const User = require('./User');
const Brand = require('./Brand');
const Car = require('./Car');

// Связь One-to-Many: одна марка → много автомобилей.
// RESTRICT не даёт удалить марку, у которой ещё есть автомобили.
Brand.hasMany(Car, { foreignKey: { name: 'brandId', allowNull: false }, as: 'cars', onDelete: 'RESTRICT' });
Car.belongsTo(Brand, { foreignKey: { name: 'brandId', allowNull: false }, as: 'brand' });

module.exports = { sequelize, User, Brand, Car };
