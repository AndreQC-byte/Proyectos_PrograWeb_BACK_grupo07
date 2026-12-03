const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Ticket = sequelize.define('ticket', {
    id: {
        type: DataTypes.STRING(20),
        primaryKey: true
    },
    asunto: {
        type: DataTypes.STRING,
        allowNull: false
    },
    descripcion: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    usuarioId: {
        type: DataTypes.STRING,
        allowNull: false
    },
    categoriaId: {
        type: DataTypes.STRING,
        allowNull: false
    },
    subcategoriaId: {
        type: DataTypes.STRING,
        allowNull: false
    },
    ambienteId: {
        type: DataTypes.STRING,
        allowNull: false
    },
    tecnicoAsignadoId: {
        type: DataTypes.STRING,
        allowNull: true
    },
    prioridad: {
        type: DataTypes.STRING,
        allowNull: false
    },
    estado: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'Abierto'
    },
    fechaRegistro: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    },
    fechaAsignacion: {
        type: DataTypes.DATE,
        allowNull: true
    },
    tiempoEsperadoHoras: {
        type: DataTypes.INTEGER,
        allowNull: false
    }
}, {
    tableName: 'tickets',
    timestamps: false
});

module.exports = Ticket;