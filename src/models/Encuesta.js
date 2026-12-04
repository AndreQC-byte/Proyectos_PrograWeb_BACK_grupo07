const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Encuesta = sequelize.define(
  'Encuesta',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    ticketId: {
      type: DataTypes.STRING(20),
      allowNull: false,
      unique: true,
    },
    usuarioId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    tecnicoId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    categoriaId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    calificacion: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 1,
        max: 5,
      },
    },
    comentario: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    fechaLimiteEdicion: {
      type: DataTypes.DATE,
      allowNull: false,
    },
  },
  {
    tableName: 'encuestas',
    timestamps: true,
  }
);

module.exports = Encuesta;