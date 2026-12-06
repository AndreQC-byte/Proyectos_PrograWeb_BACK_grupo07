const sequelize = require('../config/database.js');

// Modelos registrados
const Usuario = require('./Usuario.js');
const Categoria = require('./Categoria.js');
const Subcategoria = require('./Subcategoria.js');
const Ambiente = require('./Ambiente.js');
const TecnicoCategoria = require('./TecnicoCategoria.js');
const Ticket = require('./Ticket.js');
const Bitacora = require('./Bitacora.js');
const Encuesta = require('./Encuesta.js');

// 1. Asociaciones HU-1 (Usuario)
Usuario.hasMany(TecnicoCategoria, { foreignKey: 'tecnicoId', as: 'especialidades' });
TecnicoCategoria.belongsTo(Usuario, { foreignKey: 'tecnicoId', as: 'tecnico' });

Usuario.hasMany(Ticket, { foreignKey: 'usuarioId', as: 'ticketsCreados' });
Ticket.belongsTo(Usuario, { foreignKey: 'usuarioId', as: 'creador' });

Usuario.hasMany(Ticket, { foreignKey: 'tecnicoAsignadoId', as: 'ticketsAsignados' });
Ticket.belongsTo(Usuario, { foreignKey: 'tecnicoAsignadoId', as: 'tecnico' });

Usuario.hasMany(Bitacora, { foreignKey: 'autorId', as: 'entradasBitacora' });
Bitacora.belongsTo(Usuario, { foreignKey: 'autorId', as: 'autor' });

Usuario.hasMany(Encuesta, { foreignKey: 'usuarioId', as: 'encuestas' });
Encuesta.belongsTo(Usuario, { foreignKey: 'usuarioId', as: 'usuario' });

Usuario.hasMany(Encuesta, { foreignKey: 'tecnicoId', as: 'encuestasRecibidas' });
Encuesta.belongsTo(Usuario, { foreignKey: 'tecnicoId', as: 'tecnico' });

// 2. Asociaciones HU-2 (Catálogo de servicios)
Categoria.hasMany(Subcategoria, { foreignKey: 'categoriaId', as: 'subcategorias' });
Subcategoria.belongsTo(Categoria, { foreignKey: 'categoriaId', as: 'categoria' });

Categoria.hasMany(TecnicoCategoria, { foreignKey: 'categoriaId', as: 'tecnicosAsignados' });
TecnicoCategoria.belongsTo(Categoria, { foreignKey: 'categoriaId', as: 'categoria' });

// 3. Asociaciones HU-3 (Ticket con Catálogo)
Categoria.hasMany(Ticket, { foreignKey: 'categoriaId', as: 'tickets' });
Ticket.belongsTo(Categoria, { foreignKey: 'categoriaId', as: 'categoria' });

Subcategoria.hasMany(Ticket, { foreignKey: 'subcategoriaId', as: 'tickets' });
Ticket.belongsTo(Subcategoria, { foreignKey: 'subcategoriaId', as: 'subcategoria' });

Ambiente.hasMany(Ticket, { foreignKey: 'ambienteId', as: 'tickets' });
Ticket.belongsTo(Ambiente, { foreignKey: 'ambienteId', as: 'ambiente' });

// 5. Asociaciones HU-5 (Atención y Bitácora)
Ticket.hasMany(Bitacora, { foreignKey: 'ticketId', as: 'bitacora' });
Bitacora.belongsTo(Ticket, { foreignKey: 'ticketId', as: 'ticket' });

// 6. Asociaciones HU-6 (Encuestas)
Ticket.hasOne(Encuesta, { foreignKey: 'ticketId', as: 'encuesta' });
Encuesta.belongsTo(Ticket, { foreignKey: 'ticketId', as: 'ticket' });

Categoria.hasMany(Encuesta, { foreignKey: 'categoriaId', as: 'encuestas' });
Encuesta.belongsTo(Categoria, { foreignKey: 'categoriaId', as: 'categoria' });

module.exports = {
  sequelize,
  Usuario,
  Categoria,
  Subcategoria,
  Ambiente,
  TecnicoCategoria,
  Ticket,
  Bitacora,
  Encuesta,
};
