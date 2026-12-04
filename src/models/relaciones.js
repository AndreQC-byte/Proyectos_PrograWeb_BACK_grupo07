const sequelize = require('../config/database');

// 1. Modelos de HU-2 (Catálogo de servicios)
const Categoria = require('./Categoria');
const Subcategoria = require('./Subcategoria');
const Ambiente = require('./Ambiente');
const TecnicoCategoria = require('./TecnicoCategoria');

// TODO (Compañeros HU-1, HU-3, HU-5, HU-6): Importar sus modelos aquí: Iniciar las relaciones dentro del index.js o relaciones.js
const Ticket = require('./Ticket');

const Usuario = require('./Usuario');
// const Ticket = require('./Ticket');
// const Bitacora = require('./Bitacora');
// const Encuesta = require('./Encuesta');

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

module.exports = {
  sequelize,
  Categoria,
  Subcategoria,
  Ambiente,
  TecnicoCategoria,
  Usuario,
};
