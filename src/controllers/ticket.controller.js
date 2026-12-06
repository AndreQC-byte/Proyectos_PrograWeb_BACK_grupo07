const TicketRepository = require('../repositories/TicketRepository');

const repository = new TicketRepository();

const sanitizarTicketParaRol = (ticket, rol) => {
  if (!ticket) return ticket;
  const plano = typeof ticket.toJSON === 'function' ? ticket.toJSON() : { ...ticket };
  if (rol === 'Usuario' && Array.isArray(plano.bitacora)) {
    plano.bitacora = plano.bitacora.filter((b) => b.tipo !== 'Nota Interna');
  }
  return plano;
};

// GET /api/tickets (listado general adaptado al rol del usuario autenticado)
const listarTickets = async (req, res, next) => {
  try {
    const { estado, fechaInicio, fechaFin } = req.query;
    const usuarioId = req.usuario.rol === 'Usuario' ? req.usuario.id : null;

    const tickets = await repository.listarTickets({
      usuarioId,
      estado,
      fechaInicio,
      fechaFin,
    });

    const datos = tickets.map((t) => sanitizarTicketParaRol(t, req.usuario.rol));
    return res.status(200).json({ ok: true, data: datos });
  } catch (err) {
    return next(err);
  }
};

// GET /api/tickets/mis-tickets
const misTickets = async (req, res, next) => {
  try {
    const { estado, fechaInicio, fechaFin } = req.query;
    const tickets = await repository.findMisTickets(req.usuario.id, {
      estado,
      fechaInicio,
      fechaFin,
    });
    const datos = tickets.map((t) => sanitizarTicketParaRol(t, req.usuario.rol));
    return res.status(200).json({ ok: true, data: datos });
  } catch (err) {
    return next(err);
  }
};

// GET /api/tickets/:id
const findOne = async (req, res, next) => {
  try {
    const ticket = await repository.buscarPorId(req.params.id);

    if (!ticket) {
      return res.status(404).json({ ok: false, message: 'El ticket no existe' });
    }

    if (
      req.usuario.rol === 'Usuario' &&
      Number(ticket.usuarioId) !== Number(req.usuario.id)
    ) {
      return res.status(403).json({ ok: false, message: 'No puedes ver un ticket de otro usuario' });
    }

    return res.status(200).json({ ok: true, data: sanitizarTicketParaRol(ticket, req.usuario.rol) });
  } catch (err) {
    return next(err);
  }
};

// PATCH /api/tickets/:id/cancelar
const cancelar = async (req, res, next) => {
  try {
    const ticket = await repository.cancelar(req.params.id, req.usuario.id);
    return res.status(200).json({ ok: true, data: ticket });
  } catch (err) {
    return next(err);
  }
};

// POST /api/tickets
const create = async (req, res, next) => {
  try {
    const { asunto, descripcion, categoriaId, subcategoriaId, ambienteId } = req.body || {};

    // 1. Campos obligatorios
    const campos = { asunto, descripcion, categoriaId, subcategoriaId, ambienteId };
    const faltantes = Object.keys(campos).filter(
      (nombre) =>
        campos[nombre] === undefined ||
        campos[nombre] === null ||
        String(campos[nombre]).trim() === ''
    );
    if (faltantes.length > 0) {
      return res.status(400).json({
        ok: false,
        message: `Faltan campos obligatorios: ${faltantes.join(', ')}`,
      });
    }

    // 2. Los ids deben ser números enteros positivos
    for (const nombre of ['categoriaId', 'subcategoriaId', 'ambienteId']) {
      const valor = Number(campos[nombre]);
      if (!Number.isInteger(valor) || valor <= 0) {
        return res.status(400).json({
          ok: false,
          message: `${nombre} debe ser un número entero válido`,
        });
      }
    }

    // 3. Largo máximo de los textos
    if (String(asunto).trim().length > 200) {
      return res.status(400).json({
        ok: false,
        message: 'El asunto no puede pasar de 200 caracteres',
      });
    }
    if (String(descripcion).trim().length > 500) {
      return res.status(400).json({
        ok: false,
        message: 'La descripción no puede pasar de 500 caracteres',
      });
    }

    const ticket = await repository.crearTicket({
      asunto: String(asunto).trim(),
      descripcion: String(descripcion).trim(),
      categoriaId: Number(categoriaId),
      subcategoriaId: Number(subcategoriaId),
      ambienteId: Number(ambienteId),
      usuarioId: req.usuario.id,
    });

    return res.status(201).json({ ok: true, data: ticket });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  listarTickets,
  misTickets,
  findOne,
  cancelar,
  create,
};
