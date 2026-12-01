const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { BODY_TYPES, FUEL_TYPES, TRANSMISSIONS, STATUSES } = require('../config/carOptions');

// Автомобиль — основная (дочерняя) модель, принадлежит одной марке
const Car = sequelize.define('Car', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  model: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  vin: {
    type: DataTypes.STRING(17),
    allowNull: false,
    unique: true
  },
  year: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  price: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    validate: { min: 0 }
  },
  mileage: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    validate: { min: 0 }
  },
  bodyType: {
    type: DataTypes.STRING(30),
    allowNull: false,
    validate: { isIn: [BODY_TYPES] }
  },
  fuelType: {
    type: DataTypes.STRING(30),
    allowNull: false,
    validate: { isIn: [FUEL_TYPES] }
  },
  transmission: {
    type: DataTypes.STRING(30),
    allowNull: false,
    validate: { isIn: [TRANSMISSIONS] }
  },
  color: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  status: {
    type: DataTypes.STRING(30),
    allowNull: false,
    defaultValue: 'В наличии',
    validate: { isIn: [STATUSES] }
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'cars'
});

module.exports = Car;
