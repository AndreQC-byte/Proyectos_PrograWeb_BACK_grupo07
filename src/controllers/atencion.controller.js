const atencionRepo = require('../repositories/AtencionRepository');

const TRANSICIONES_VALIDAS = {
  Abierto: ['En atención'],
  Reabierto: ['En atención'],
  'En atención': ['En espera', 'Resuelto'],
  'En espera': ['En atención'],
  Resuelto: [],
  Cerrado: [],
  Cancelado: [],
};

const ESTADOS_CERRABLES = ['En atención', 'Resuelto', 'Reabierto'];
const TIPOS_ENTRADA_PERMITIDOS = ['Comentario Público', 'Nota Interna'];
const DIAS_PLAZO_REAPERTURA = 7;

const hoyEnLima = () =>
  new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });

const verificarAccesoTicket = (ticket, usuario) => {
  if (usuario.rol === 'Supervisor') return true;
  if (usuario.rol === 'Usuario') {
    return Number(ticket.usuarioId) === Number(usuario.id);
  }
  if (usuario.rol === 'Técnico') {
    return (
      !ticket.tecnicoAsignadoId ||
      Number(ticket.tecnicoAsignadoId) === Number(usuario.id)
    );
  }
  return false;
};

// GET /api/atencion/:ticketId/bitacora y GET /api/tickets/:ticketId/bitacora
const obtenerBitacora = async (req, res, next) => {
  try {
    const { ticketId } = req.params;
    const ticket = await atencionRepo.obtenerTicketPorId(ticketId);

    if (!ticket) {
      return res.status(404).json({ ok: false, message: 'Ticket no encontrado.' });
    }

    if (!verificarAccesoTicket(ticket, req.usuario)) {
      return res.status(403).json({
        ok: false,
        message: 'No tienes permiso para ver la bitácora de este ticket.',
      });
    }

    const incluirInternas = req.usuario.rol !== 'Usuario';
    const entradas = await atencionRepo.listarBitacoraPorTicket(ticketId, incluirInternas);

    return res.json({ ok: true, data: entradas });
  } catch (error) {
    return next(error);
  }
};

// POST /api/atencion/:ticketId/bitacora y POST /api/tickets/:ticketId/bitacora
const agregarEntradaBitacora = async (req, res, next) => {
  try {
    const { ticketId } = req.params;
    const { tipo, mensaje } = req.body || {};

    if (!mensaje || !String(mensaje).trim()) {
      return res.status(400).json({
        ok: false,
        message: 'El mensaje de la bitácora es obligatorio.',
      });
    }

    const tipoFinal = tipo || 'Comentario Público';
    if (!TIPOS_ENTRADA_PERMITIDOS.includes(tipoFinal)) {
      return res.status(400).json({
        ok: false,
        message: `Tipo de entrada inválido. Permitidos: ${TIPOS_ENTRADA_PERMITIDOS.join(', ')}.`,
      });
    }

    if (tipoFinal === 'Nota Interna' && req.usuario.rol === 'Usuario') {
      return res.status(403).json({
        ok: false,
        message: 'Solo los técnicos y supervisores pueden registrar notas internas.',
      });
    }

    const ticket = await atencionRepo.obtenerTicketPorId(ticketId);
    if (!ticket) {
      return res.status(404).json({ ok: false, message: 'Ticket no encontrado.' });
    }

    if (!verificarAccesoTicket(ticket, req.usuario)) {
      return res.status(403).json({
        ok: false,
        message: 'No tienes permiso para comentar en este ticket.',
      });
    }

    if (['Cerrado', 'Cancelado'].includes(ticket.estado)) {
      return res.status(400).json({
        ok: false,
        message: `No se pueden agregar entradas a un ticket en estado ${ticket.estado}.`,
      });
    }

    const entrada = await atencionRepo.crearEntrada({
      ticketId: ticket.id,
      autorId: req.usuario.id,
      tipo: tipoFinal,
      mensaje: String(mensaje).trim(),
    });

    return res.status(201).json({ ok: true, data: entrada });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/atencion/:ticketId/estado y PATCH /api/tickets/:ticketId/estado
const cambiarEstado = async (req, res, next) => {
  try {
    const { ticketId } = req.params;
    const { estado: nuevoEstado, motivo, fechaRetorno, solucion } = req.body || {};

    if (!nuevoEstado) {
      return res.status(400).json({ ok: false, message: 'El nuevo estado es obligatorio.' });
    }

    const ticket = await atencionRepo.obtenerTicketPorId(ticketId);
    if (!ticket) {
      return res.status(404).json({ ok: false, message: 'Ticket no encontrado.' });
    }

    if (
      req.usuario.rol === 'Técnico' &&
      ticket.tecnicoAsignadoId &&
      Number(ticket.tecnicoAsignadoId) !== Number(req.usuario.id)
    ) {
      return res.status(403).json({
        ok: false,
        message: 'Solo el técnico asignado o un supervisor puede cambiar el estado de este ticket.',
      });
    }

    const permitidos = TRANSICIONES_VALIDAS[ticket.estado] || [];
    if (!permitidos.includes(nuevoEstado)) {
      return res.status(400).json({
        ok: false,
        message: `Transición no permitida de "${ticket.estado}" a "${nuevoEstado}". Permitidos: ${
          permitidos.length ? permitidos.join(', ') : 'ninguno'
        }.`,
      });
    }

    if (nuevoEstado === 'En espera') {
      if (!motivo || !String(motivo).trim()) {
        return res.status(400).json({
          ok: false,
          message: 'El motivo es obligatorio al pasar un ticket a "En espera".',
        });
      }
      if (fechaRetorno && String(fechaRetorno) < hoyEnLima()) {
        return res.status(400).json({
          ok: false,
          message: 'La fecha estimada de retorno no puede ser anterior a hoy.',
        });
      }
    }

    const estadoAnterior = ticket.estado;
    const camposTicket = { estado: nuevoEstado };

    if (nuevoEstado === 'En espera') {
      camposTicket.motivoEspera = String(motivo).trim();
      camposTicket.fechaEstimadaRetorno = fechaRetorno ? String(fechaRetorno) : null;
    } else if (nuevoEstado === 'En atención') {
      if (!ticket.tecnicoAsignadoId && req.usuario.rol === 'Técnico') {
        camposTicket.tecnicoAsignadoId = Number(req.usuario.id);
        camposTicket.fechaAsignacion = new Date();
      }
    } else if (nuevoEstado === 'Resuelto' && solucion && String(solucion).trim()) {
      camposTicket.solucion = String(solucion).trim();
    }

    let mensajeBitacora = `Estado cambiado de "${estadoAnterior}" a "${nuevoEstado}".`;
    if (nuevoEstado === 'En espera') {
      mensajeBitacora += ` Motivo: ${String(motivo).trim()}`;
      if (fechaRetorno) mensajeBitacora += ` (Retorno estimado: ${fechaRetorno})`;
    } else if (nuevoEstado === 'Resuelto' && solucion && String(solucion).trim()) {
      mensajeBitacora += ` Solución preliminar: ${String(solucion).trim()}`;
    }

    await atencionRepo.crearEntrada({
      ticketId: ticket.id,
      autorId: req.usuario.id,
      tipo: 'Cambio de Estado',
      mensaje: mensajeBitacora,
      estadoAnterior,
      estadoNuevo: nuevoEstado,
    });

    const actualizado = await atencionRepo.actualizarTicket(ticket.id, camposTicket);

    return res.json({
      ok: true,
      message: `Ticket ${ticket.id} actualizado a "${nuevoEstado}".`,
      data: actualizado,
    });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/atencion/:ticketId/cerrar y PATCH /api/tickets/:ticketId/cerrar
const cerrarTicket = async (req, res, next) => {
  try {
    const { ticketId } = req.params;
    const { solucion } = req.body || {};

    if (!solucion || !String(solucion).trim()) {
      return res.status(400).json({
        ok: false,
        message: 'La solución aplicada es obligatoria para cerrar el ticket.',
      });
    }

    const ticket = await atencionRepo.obtenerTicketPorId(ticketId);
    if (!ticket) {
      return res.status(404).json({ ok: false, message: 'Ticket no encontrado.' });
    }

    if (
      req.usuario.rol === 'Técnico' &&
      ticket.tecnicoAsignadoId &&
      Number(ticket.tecnicoAsignadoId) !== Number(req.usuario.id)
    ) {
      return res.status(403).json({
        ok: false,
        message: 'Solo el técnico asignado o un supervisor puede cerrar este ticket.',
      });
    }

    if (!ESTADOS_CERRABLES.includes(ticket.estado)) {
      return res.status(400).json({
        ok: false,
        message: `No se puede cerrar un ticket en estado "${ticket.estado}". Debe estar en: ${ESTADOS_CERRABLES.join(', ')}.`,
      });
    }

    const estadoAnterior = ticket.estado;
    const solucionLimpia = String(solucion).trim();

    await atencionRepo.crearEntrada({
      ticketId: ticket.id,
      autorId: req.usuario.id,
      tipo: 'Solución',
      mensaje: `Ticket cerrado. Solución aplicada: ${solucionLimpia}`,
      estadoAnterior,
      estadoNuevo: 'Cerrado',
    });

    const cerrado = await atencionRepo.actualizarTicket(ticket.id, {
      estado: 'Cerrado',
      solucion: solucionLimpia,
      fechaCierre: new Date(),
    });

    return res.json({
      ok: true,
      message: `Ticket ${ticket.id} cerrado correctamente.`,
      data: cerrado,
    });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/atencion/:ticketId/reabrir y PATCH /api/tickets/:ticketId/reabrir
const reabrirTicket = async (req, res, next) => {
  try {
    const { ticketId } = req.params;
    const { motivo } = req.body || {};

    if (!motivo || !String(motivo).trim()) {
      return res.status(400).json({
        ok: false,
        message: 'El motivo de reapertura es obligatorio.',
      });
    }

    const ticket = await atencionRepo.obtenerTicketPorId(ticketId);
    if (!ticket) {
      return res.status(404).json({ ok: false, message: 'Ticket no encontrado.' });
    }

    if (
      req.usuario.rol === 'Usuario' &&
      Number(ticket.usuarioId) !== Number(req.usuario.id)
    ) {
      return res.status(403).json({
        ok: false,
        message: 'Solo el usuario creador del ticket o un supervisor puede reabrirlo.',
      });
    }

    if (!['Cerrado', 'Resuelto'].includes(ticket.estado)) {
      return res.status(400).json({
        ok: false,
        message: 'Solo se pueden reabrir tickets en estado Resuelto o Cerrado.',
      });
    }

    if (ticket.fechaCierre) {
      const limite = new Date(ticket.fechaCierre).getTime() + DIAS_PLAZO_REAPERTURA * 24 * 60 * 60 * 1000;
      if (Date.now() > limite) {
        return res.status(400).json({
          ok: false,
          message: `El plazo de ${DIAS_PLAZO_REAPERTURA} días para reabrir este ticket ha expirado.`,
        });
      }
    }

    const estadoAnterior = ticket.estado;
    const motivoLimpio = String(motivo).trim();

    await atencionRepo.crearEntrada({
      ticketId: ticket.id,
      autorId: req.usuario.id,
      tipo: 'Reapertura',
      mensaje: `Ticket reabierto. Motivo: ${motivoLimpio}`,
      estadoAnterior,
      estadoNuevo: 'Reabierto',
    });

    const reabierto = await atencionRepo.actualizarTicket(ticket.id, {
      estado: 'Reabierto',
      motivoReapertura: motivoLimpio,
      fechaCierre: null,
    });

    return res.json({
      ok: true,
      message: `Ticket ${ticket.id} reabierto correctamente.`,
      data: reabierto,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  obtenerBitacora,
  agregarEntradaBitacora,
  cambiarEstado,
  cerrarTicket,
  reabrirTicket,
};
