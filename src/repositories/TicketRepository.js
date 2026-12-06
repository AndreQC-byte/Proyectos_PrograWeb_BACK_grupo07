const { Op } = require('sequelize');
const {
  Ticket,
  Usuario,
  Categoria,
  Subcategoria,
  Ambiente,
  Bitacora,
} = require('../models/relaciones');
const RepositoryBase = require('./RepositoryBase');

const INCLUDES_TICKET = [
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

// Crea un error con un código HTTP. El controlador / errorHandler lo leerá en err.status
const crearError = (status, message) => Object.assign(new Error(message), { status });

const construirFiltroFechas = (fechaInicio, fechaFin) => {
  if (!fechaInicio && !fechaFin) return null;
  const rango = {};
  if (fechaInicio) rango[Op.gte] = new Date(fechaInicio);
  if (fechaFin) {
    const fin = new Date(fechaFin);
    fin.setHours(23, 59, 59, 999);
    rango[Op.lte] = fin;
  }
  return rango;
};

class TicketRepository extends RepositoryBase {
  constructor() {
    super(Ticket);
  }

  // LISTAR TICKETS CON FILTROS OPCIONALES (usado por GET /api/tickets según rol)
  async listarTickets({ usuarioId = null, estado = null, fechaInicio = null, fechaFin = null } = {}) {
    const where = {};
    if (usuarioId) where.usuarioId = Number(usuarioId);
    if (estado) where.estado = estado;

    const rangoFechas = construirFiltroFechas(fechaInicio, fechaFin);
    if (rangoFechas) where.fechaRegistro = rangoFechas;

    return await this.model.findAll({
      where,
      include: INCLUDES_TICKET,
      order: [['fechaRegistro', 'DESC']],
    });
  }

  // BUSCAR TICKETS POR ID DE USUARIO CON FILTROS OPCIONALES
  async findMisTickets(usuarioId, { estado = null, fechaInicio = null, fechaFin = null } = {}) {
    return await this.listarTickets({
      usuarioId,
      estado,
      fechaInicio,
      fechaFin,
    });
  }

  // BUSCAR TICKET POR ID CON RELACIONES
  async buscarPorId(id) {
    return await this.model.findByPk(id, {
      include: INCLUDES_TICKET,
    });
  }

  // CANCELAR TICKET QUE AÚN NO ESTÉ ASIGNADO
  async cancelar(id, usuarioId) {
    const ticket = await this.model.findByPk(id);

    if (!ticket) throw crearError(404, 'El ticket no existe');

    if (Number(ticket.usuarioId) !== Number(usuarioId)) {
      throw crearError(403, 'No puedes cancelar un ticket de otro usuario');
    }

    if (ticket.estado !== 'Abierto' || ticket.tecnicoAsignadoId) {
      throw crearError(409, 'Solo se puede cancelar un ticket abierto que aún no fue asignado');
    }

    ticket.estado = 'Cancelado';
    ticket.fechaCancelacion = new Date();
    await ticket.save();

    return await this.buscarPorId(ticket.id);
  }

  // BUSCAR TICKET EN CURSO CON EL MISMO AMBIENTE Y CATEGORÍA
  async buscarDuplicadoAbierto(ambienteId, categoriaId) {
    return await this.model.findOne({
      where: {
        ambienteId: Number(ambienteId),
        categoriaId: Number(categoriaId),
        estado: { [Op.notIn]: ['Resuelto', 'Cerrado', 'Cancelado'] },
      },
    });
  }

  // SIGUIENTE CÓDIGO: si el último es TCK-2026-00158, devuelve TCK-2026-00159
  async generarCodigo() {
    const prefijo = `TCK-${new Date().getFullYear()}-`;

    const ultimo = await this.model.findOne({
      where: { id: { [Op.like]: `${prefijo}%` } },
      order: [['id', 'DESC']],
    });

    const numero = ultimo ? Number(ultimo.id.slice(-5)) + 1 : 1;
    return prefijo + String(numero).padStart(5, '0');
  }

  // CREAR TICKET
  async crearTicket({ asunto, descripcion, usuarioId, categoriaId, subcategoriaId, ambienteId }) {
    const ambiente = await Ambiente.findByPk(ambienteId);
    if (!ambiente) throw crearError(400, 'El ambiente no existe');
    if (!ambiente.activo) throw crearError(400, 'El ambiente seleccionado no está activo');

    const categoria = await Categoria.findByPk(categoriaId);
    if (!categoria) throw crearError(400, 'La categoría no existe');
    if (!categoria.activo) throw crearError(400, 'La categoría seleccionada no está activa');

    const subcategoria = await Subcategoria.findByPk(subcategoriaId);
    if (!subcategoria) throw crearError(400, 'La subcategoría no existe');

    if (Number(subcategoria.categoriaId) !== Number(categoriaId)) {
      throw crearError(400, 'La subcategoría no pertenece a la categoría elegida');
    }

    if (!subcategoria.activo) {
      throw crearError(400, 'La subcategoría no está activa');
    }

    const duplicado = await this.buscarDuplicadoAbierto(ambienteId, categoriaId);
    if (duplicado) {
      throw crearError(
        409,
        `Ya existe un ticket abierto para este ambiente y categoría (${duplicado.id})`
      );
    }

    const creado = await this.model.create({
      id: await this.generarCodigo(),
      asunto,
      descripcion,
      usuarioId: Number(usuarioId),
      categoriaId: Number(categoriaId),
      subcategoriaId: Number(subcategoriaId),
      ambienteId: Number(ambienteId),
      prioridad: subcategoria.prioridadDefault || 'Media',
      tiempoEsperadoHoras: subcategoria.tiempoEsperadoHoras || 24,
    });

    return await this.buscarPorId(creado.id);
  }
}

module.exports = TicketRepository;
