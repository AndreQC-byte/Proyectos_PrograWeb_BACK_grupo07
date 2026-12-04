const { Op, fn, col } = require('sequelize');
const RepositoryBase = require('./RepositoryBase');
const models = require('../models/relaciones');

const { Encuesta, Categoria } = models;

class EncuestaRepository extends RepositoryBase {
  constructor() {
    super(Encuesta);
  }

  async buscarPorTicket(ticketId) {
    return await this.findOne({ where: { ticketId } });
  }

  async obtenerTicketPorId(ticketId) {
    const Ticket = models.Ticket;
    if (!Ticket) return null;
    return await Ticket.findByPk(ticketId);
  }

  async listarPorUsuario(usuarioId) {
    return await this.findAll({
      where: { usuarioId },
      include: [
        ...(models.Ticket
          ? [{ model: models.Ticket, as: 'ticket', attributes: ['id', 'asunto', 'estado', 'fechaCierre', 'tecnicoAsignadoId', 'categoriaId'] }]
          : []),
        { model: Categoria, as: 'categoria', attributes: ['id', 'nombre'] },
      ],
      order: [['createdAt', 'DESC']],
    });
  }

  _construirFiltroFechas(fechaInicio, fechaFin) {
    if (!fechaInicio && !fechaFin) return {};
    const rango = {};
    if (fechaInicio) rango[Op.gte] = new Date(fechaInicio);
    if (fechaFin) {
      const fin = new Date(fechaFin);
      fin.setHours(23, 59, 59, 999);
      rango[Op.lte] = fin;
    }
    return { createdAt: rango };
  }

  async obtenerMetricas({ fechaInicio, fechaFin }) {
    const where = this._construirFiltroFechas(fechaInicio, fechaFin);

    const resumenGeneral = await Encuesta.findOne({
      where,
      attributes: [
        [fn('COUNT', col('id')), 'totalEncuestas'],
        [fn('ROUND', fn('AVG', col('calificacion')), 2), 'promedioGeneral'],
      ],
      raw: true,
    });

    const porTecnico = await Encuesta.findAll({
      where: { ...where, tecnicoId: { [Op.ne]: null } },
      attributes: [
        'tecnicoId',
        [fn('COUNT', col('id')), 'totalEncuestas'],
        [fn('ROUND', fn('AVG', col('calificacion')), 2), 'promedio'],
      ],
      group: ['tecnicoId'],
      raw: true,
    });

    const porCategoria = await Encuesta.findAll({
      where: { ...where, categoriaId: { [Op.ne]: null } },
      attributes: [
        'categoriaId',
        [fn('COUNT', col('Encuesta.id')), 'totalEncuestas'],
        [fn('ROUND', fn('AVG', col('calificacion')), 2), 'promedio'],
      ],
      include: [{ model: Categoria, as: 'categoria', attributes: ['nombre'] }],
      group: ['Encuesta.categoriaId', 'categoria.id'],
      raw: true,
    });

    return { resumenGeneral, porTecnico, porCategoria };
  }

  async listarComentarios({ fechaInicio, fechaFin, calificacion }) {
    const where = {
      ...this._construirFiltroFechas(fechaInicio, fechaFin),
      comentario: { [Op.ne]: null },
    };
    if (calificacion) where.calificacion = Number(calificacion);

    return await this.findAll({
      where,
      include: [{ model: Categoria, as: 'categoria', attributes: ['id', 'nombre'] }],
      order: [['createdAt', 'DESC']],
    });
  }
}

module.exports = new EncuestaRepository();