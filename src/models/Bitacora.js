const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Bitacora = sequelize.define(
  'Bitacora',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    ticketId: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    autorId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    tipo: {
      type: DataTypes.ENUM(
        'Comentario Público',
        'Nota Interna',
        'Cambio de Estado',
        'Solución',
        'Reapertura'
      ),
      allowNull: false,
      defaultValue: 'Comentario Público',
    },
    mensaje: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    estadoAnterior: {
      type: DataTypes.STRING(30),
      allowNull: true,
    },
    estadoNuevo: {
      type: DataTypes.STRING(30),
      allowNull: true,
    },
    fecha: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: 'bitacoras',
    timestamps: false,
  }
);

module.exports = Bitacora;
