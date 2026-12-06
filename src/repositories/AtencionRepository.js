const { Op } = require('sequelize');
const RepositoryBase = require('./RepositoryBase');
const {
  Bitacora,
  Ticket,
  Usuario,
  Categoria,
  Subcategoria,
  Ambiente,
} = require('../models/relaciones');

const INCLUDES_TICKET_DETALLE = [
  { model: Usuario, as: 'creador', attributes: ['id', 'nombre', 'email', 'rol'] },
  { model: Usuario, as: 'tecnico', attributes: ['id', 'nombre', 'email', 'rol'] },
  { model: Categoria, as: 'categoria', attributes: ['id', 'nombre'] },
  { model: Subcategoria, as: 'subcategoria', attributes: ['id', 'nombre', 'prioridadDefault', 'tiempoEsperadoHoras'] },
  { model: Ambiente, as: 'ambiente', attributes: ['id', 'codigo', 'sede', 'pabellon', 'nombre'] },
  {
    model: Bitacora,
    as: 'bitacora',
    include: [{ model: Usuario, as: 'autor', attributes: ['id', 'nombre', 'email', 'rol'] }],
  },
];

/**
 * Repositorio para el módulo de Atención y Cierre de Tickets (HU-5).
 * Hereda de RepositoryBase sobre el modelo Bitacora y opera exclusivamente con Sequelize.
 */
class AtencionRepository extends RepositoryBase {
  constructor() {
    super(Bitacora);
  }

  async obtenerTicketPorId(ticketId) {
    return await Ticket.findByPk(ticketId, {
      include: INCLUDES_TICKET_DETALLE,
      order: [[{ model: Bitacora, as: 'bitacora' }, 'fecha', 'ASC']],
    });
  }

  async listarBitacoraPorTicket(ticketId, incluirInternas = true) {
    const where = { ticketId };
    if (!incluirInternas) {
      where.tipo = { [Op.ne]: 'Nota Interna' };
    }

    return await this.findAll({
      where,
      include: [{ model: Usuario, as: 'autor', attributes: ['id', 'nombre', 'email', 'rol'] }],
      order: [['fecha', 'ASC']],
    });
  }

  async crearEntrada({ ticketId, autorId, tipo, mensaje, estadoAnterior = null, estadoNuevo = null }) {
    const creada = await this.create({
      ticketId,
      autorId: Number(autorId),
      tipo,
      mensaje,
      estadoAnterior,
      estadoNuevo,
      fecha: new Date(),
    });

    return await this.findById(creada.id, {
      include: [{ model: Usuario, as: 'autor', attributes: ['id', 'nombre', 'email', 'rol'] }],
    });
  }

  async actualizarTicket(ticketId, campos) {
    const ticket = await Ticket.findByPk(ticketId);
    if (!ticket) return null;
    await ticket.update(campos);
    return await this.obtenerTicketPorId(ticketId);
  }
}

module.exports = new AtencionRepository();
