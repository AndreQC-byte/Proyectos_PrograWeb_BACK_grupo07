const sequelize = require('../config/database.js');

// 1. Modelos de HU-2 (Catálogo de servicios)
const Categoria = require('./Categoria.js');
const Subcategoria = require('./Subcategoria.js');
const Ambiente = require('./Ambiente.js');
const TecnicoCategoria = require('./TecnicoCategoria.js');

// TODO (Compañeros HU-1, HU-3, HU-5, HU-6): Importar sus modelos aquí: Iniciar las relaciones dentro del index.js o relaciones.js
const Ticket = require('./Ticket.js');
const Encuesta = require('./Encuesta.js');
const Usuario = require('./Usuario.js');
// const Bitacora = require('./Bitacora');

// 1. Asociaciones HU-1 para los demas modulos
Usuario.hasMany(TecnicoCategoria, {foreignKey: 'tecnicoId', as: 'especialidades'});
TecnicoCategoria.belongsTo(Usuario, {foreignKey: 'usuarioId', as: 'tecnico'});

Usuario.hasMany(Ticket, {foreignKey: 'usuarioId', as: 'ticketsCreados'});
Ticket.belongsTo(Usuario, {foreignKey: 'usuarioId', as: 'creador'});

Usuario.hasMany(Ticket, {foreignKey: 'tecnicoId', as: 'ticketsAsignados'});
Ticket.belongsTo(Usuario, {foreignKey: 'tecnicoId', as: 'tecnico'});

Usuario.hasMany(Encuesta, {foreignKey: 'usuarioId', as: 'encuestas'});
Encuesta.belongsTo(Usuario, {foreignKey: 'usuarioId', as: 'usuario'});

// 2. Asociaciones de HU-2
Categoria.hasMany(Subcategoria, { foreignKey: 'categoriaId', as: 'subcategorias' });
Subcategoria.belongsTo(Categoria, { foreignKey: 'categoriaId', as: 'categoria' });

Categoria.hasMany(TecnicoCategoria, { foreignKey: 'categoriaId', as: 'tecnicosAsignados' });
TecnicoCategoria.belongsTo(Categoria, { foreignKey: 'categoriaId', as: 'categoria' });

// TODO (Compañeros): Declarar asociaciones con Usuario, Ticket, Bitacora y Encuesta aquí.

Categoria.hasMany(Ticket, { foreignKey: 'categoriaId', as: 'tickets' });
Ticket.belongsTo(Categoria, { foreignKey: 'categoriaId', as: 'categoria'});

Subcategoria.hasMany(Ticket, { foreignKey: 'subcategoriaId', as: 'tickets' });
Ticket.belongsTo(Subcategoria, { foreignKey: 'subcategoriaId', as: 'subcategoria'});

Ambiente.hasMany(Ticket, { foreignKey: 'ambienteId', as: 'tickets' });
Ticket.belongsTo(Ambiente, { foreignKey: 'ambienteId', as: 'ambiente'});

// 6. Asociaciones de HU_6 (Encuestas)
Ticket.hasOne(Encuesta, {foreignKey: 'ticketId', as: 'encuesta'});
Encuesta.belongsTo(Ticket, {foreignKey: 'ticketId', as: 'ticket'});

Categoria.hasMany(Encuesta, {foreignKey: 'categoriaId', as: 'encuestas'});
Encuesta.belongsTo(Categoria,{foreignKey: 'categoriaId', as: 'categoria'});

module.exports = {
  sequelize,
  Categoria,
  Subcategoria,
  Ambiente,
  TecnicoCategoria,Encuesta,Usuario,Ticket
};
