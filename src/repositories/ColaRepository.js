const { Op } = require('sequelize');
const RepositoryBase = require('./RepositoryBase');
const {
  Ticket,
  Usuario,
  Categoria,
  Subcategoria,
  Ambiente,
  TecnicoCategoria,
} = require('../models/relaciones');

const INCLUDES_TICKET_COLA = [
  { model: Usuario, as: 'creador', attributes: ['id', 'nombre', 'email', 'rol'] },
  { model: Usuario, as: 'tecnico', attributes: ['id', 'nombre', 'email', 'rol'] },
  { model: Categoria, as: 'categoria', attributes: ['id', 'nombre'] },
  { model: Subcategoria, as: 'subcategoria', attributes: ['id', 'nombre', 'prioridadDefault', 'tiempoEsperadoHoras'] },
  { model: Ambiente, as: 'ambiente', attributes: ['id', 'codigo', 'sede', 'pabellon', 'nombre'] },
];

/**
 * Repositorio para el módulo de Cola y Asignación (HU-4).
 * Hereda de RepositoryBase sobre el modelo Ticket y opera con Sequelize nativo.
 */
class ColaRepository extends RepositoryBase {
  constructor() {
    super(Ticket);
  }

  async listarCola(filtros = {}) {
    const where = {};

    if (filtros.estado) {
      where.estado = filtros.estado;
    }
    if (filtros.prioridad) {
      where.prioridad = filtros.prioridad;
    }
    if (filtros.categoriaId) {
      where.categoriaId = Number(filtros.categoriaId);
    }
    if (filtros.ambienteId) {
      where.ambienteId = Number(filtros.ambienteId);
    }
    if (filtros.soloSinAsignar) {
      where.tecnicoAsignadoId = null;
      where.estado = { [Op.in]: ['Abierto', 'Reabierto'] };
    }

    return await this.findAll({
      where,
      include: INCLUDES_TICKET_COLA,
      order: [['fechaRegistro', 'ASC']],
    });
  }

  async listarBandejaTecnico(tecnicoId, filtros = {}) {
    const where = {
      tecnicoAsignadoId: Number(tecnicoId),
    };

    if (filtros.estado) {
      where.estado = filtros.estado;
    }
    if (filtros.prioridad) {
      where.prioridad = filtros.prioridad;
    }

    return await this.findAll({
      where,
      include: INCLUDES_TICKET_COLA,
      order: [['fechaRegistro', 'ASC']],
    });
  }

  async listarDisponiblesParaTecnico(tecnicoId) {
    const especialidades = await TecnicoCategoria.findAll({
      where: { tecnicoId: Number(tecnicoId), activo: true },
      attributes: ['categoriaId'],
    });
    const categoriaIds = especialidades.map((e) => e.categoriaId);
    if (categoriaIds.length === 0) return [];

    return await this.findAll({
      where: {
        tecnicoAsignadoId: null,
        estado: { [Op.in]: ['Abierto', 'Reabierto'] },
        categoriaId: { [Op.in]: categoriaIds },
      },
      include: INCLUDES_TICKET_COLA,
      order: [['fechaRegistro', 'ASC']],
    });
  }

  async obtenerTecnicoHabilitado(tecnicoId) {
    return await Usuario.findOne({
      where: { id: Number(tecnicoId), rol: 'Técnico', activo: true },
      attributes: ['id', 'nombre', 'email', 'rol', 'activo'],
      include: [
        {
          model: TecnicoCategoria,
          as: 'especialidades',
          where: { activo: true },
          required: false,
          attributes: ['categoriaId'],
        },
      ],
    });
  }

  async obtenerTicketsPorIds(ticketIds) {
    return await this.findAll({
      where: { id: { [Op.in]: ticketIds } },
      include: INCLUDES_TICKET_COLA,
    });
  }

  async actualizarEnLote(ticketIds, campos) {
    await Ticket.update(campos, {
      where: { id: { [Op.in]: ticketIds } },
    });
    return await this.obtenerTicketsPorIds(ticketIds);
  }

  async obtenerTicketConDetalle(ticketId) {
    return await this.findById(ticketId, {
      include: INCLUDES_TICKET_COLA,
    });
  }
}

module.exports = new ColaRepository();
