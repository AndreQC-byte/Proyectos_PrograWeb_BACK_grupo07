const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const TecnicoCategoria = sequelize.define(
  'TecnicoCategoria',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    tecnicoId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    categoriaId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    activo: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    tableName: 'tecnicos_categorias',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['tecnicoId', 'categoriaId'],
      },
    ],
  }
);

module.exports = TecnicoCategoria;
