const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Subcategoria = sequelize.define(
  'Subcategoria',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    categoriaId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    nombre: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    descripcion: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    prioridadDefault: {
      type: DataTypes.ENUM('Baja', 'Media', 'Alta', 'Crítica'),
      allowNull: false,
      defaultValue: 'Media',
    },
    tiempoEsperadoHoras: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 24,
    },
    activo: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    tableName: 'subcategorias',
    timestamps: true,
  }
);

module.exports = Subcategoria;
