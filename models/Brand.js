const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// Марка автомобиля — родительская модель (одна марка → много автомобилей)
const Brand = sequelize.define('Brand', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true
  },
  country: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  foundedYear: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: { min: 1800, max: 2100 }
  },
  warrantyYears: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 3,
    validate: { min: 0, max: 15 }
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'brands'
});

module.exports = Brand;
