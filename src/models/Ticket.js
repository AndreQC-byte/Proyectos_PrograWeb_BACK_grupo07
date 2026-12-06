const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Ticket = sequelize.define(
  'Ticket',
  {
    id: {
      type: DataTypes.STRING(20),
      primaryKey: true,
    },
    asunto: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    descripcion: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    usuarioId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    categoriaId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    subcategoriaId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    ambienteId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    tecnicoAsignadoId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    prioridad: {
      type: DataTypes.ENUM('Baja', 'Media', 'Alta', 'Crítica'),
      allowNull: false,
      defaultValue: 'Media',
    },
    estado: {
      type: DataTypes.STRING(30),
      allowNull: false,
      defaultValue: 'Abierto',
    },
    fechaRegistro: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    fechaAsignacion: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    fechaCierre: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    fechaCancelacion: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    tiempoEsperadoHoras: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 24,
    },
    notaAsignacion: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    motivoPrioridad: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    motivoEspera: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    fechaEstimadaRetorno: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    solucion: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    motivoReapertura: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: 'tickets',
    timestamps: false,
  }
);

module.exports = Ticket;