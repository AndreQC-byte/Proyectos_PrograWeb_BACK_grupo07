const sequelize = require('../config/database');

// 1. Importar modelos aquí conforme se vayan creando:
// const Usuario = require('./Usuario');
// const Ticket = require('./Ticket');

// 2. Definir asociaciones entre modelos aquí:
// Usuario.hasMany(Ticket, { foreignKey: 'usuarioId', as: 'tickets' });
// Ticket.belongsTo(Usuario, { foreignKey: 'usuarioId', as: 'usuario' });

module.exports = {
  sequelize,
  // Usuario,
  // Ticket,
};
