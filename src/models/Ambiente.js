const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Ambiente = sequelize.define(
  'Ambiente',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    codigo: {
      type: DataTypes.STRING(30),
      allowNull: false,
      unique: true,
    },
    sede: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    pabellon: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    nombre: {
      type: DataTypes.STRING(120),
      allowNull: false,
    },
    piso: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    activo: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    tableName: 'ambientes',
    timestamps: true,
  }
);

module.exports = Ambiente;
