const encuestaRepo = require('../repositories/EncuestaRepository.js');

const HORAS_PLAZO_EDICION = 48;

const crearEncuesta = async (req, res, next) => {
  try {
    const { ticketId, calificacion, comentario } = req.body;
    const usuarioId = req.usuario.id;

    if (!ticketId || calificacion === undefined) {
      return res.status(400).json({
        ok: false,
        message: 'ticketId y calificacion son obligatorios.',
      });
    }

    const puntaje = Number(calificacion);
    if (!Number.isInteger(puntaje) || puntaje < 1 || puntaje > 5) {
      return res.status(400).json({
        ok: false,
        message: 'La calificación debe ser un número entero entre 1 y 5.',
      });
    }

    const ticket = await encuestaRepo.obtenerTicketPorId(ticketId);
    if (!ticket) {
      return res.status(404).json({ ok: false, message: 'Ticket no encontrado.' });
    }

    if (Number(ticket.usuarioId) !== Number(usuarioId)) {
      return res.status(403).json({
        ok: false,
        message: 'Solo el usuario creador del ticket puede responder la encuesta.',
      });
    }

    if (ticket.estado !== 'Cerrado') {
      return res.status(400).json({
        ok: false,
        message: 'Solo se puede responder la encuesta cuando el ticket está Cerrado.',
      });
    }

    const yaExiste = await encuestaRepo.buscarPorTicket(ticketId);
    if (yaExiste) {
      return res.status(409).json({
        ok: false,
        message: 'Este ticket ya tiene una encuesta registrada.',
      });
    }

    const fechaLimiteEdicion = new Date(Date.now() + HORAS_PLAZO_EDICION * 60 * 60 * 1000);

    const nueva = await encuestaRepo.create({
      ticketId,
      usuarioId,
      tecnicoId: ticket.tecnicoAsignadoId || null,
      categoriaId: ticket.categoriaId || null,
      calificacion: puntaje,
      comentario: comentario ? comentario.trim() : null,
      fechaLimiteEdicion,
    });

    res.status(201).json({ ok: true, data: nueva });
  } catch (error) {
    next(error);
  }
};

const actualizarEncuesta = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { calificacion, comentario } = req.body;
    const usuarioId = req.usuario.id;

    const encuesta = await encuestaRepo.findById(id);
    if (!encuesta) {
      return res.status(404).json({ ok: false, message: 'Encuesta no encontrada.' });
    }

    if (encuesta.usuarioId !== usuarioId) {
      return res.status(403).json({
        ok: false,
        message: 'No tienes permiso para editar esta encuesta.',
      });
    }

    if (new Date() > new Date(encuesta.fechaLimiteEdicion)) {
      return res.status(400).json({
        ok: false,
        message: 'El plazo para editar esta encuesta ha expirado.',
      });
    }

    if (calificacion !== undefined) {
      const puntaje = Number(calificacion);
      if (!Number.isInteger(puntaje) || puntaje < 1 || puntaje > 5) {
        return res.status(400).json({
          ok: false,
          message: 'La calificación debe ser un número entero entre 1 y 5.',
        });
      }
    }

    const actualizada = await encuestaRepo.update(id, {
      ...(calificacion !== undefined && { calificacion: Number(calificacion) }),
      ...(comentario !== undefined && { comentario: comentario ? comentario.trim() : null }),
    });

    res.json({ ok: true, data: actualizada });
  } catch (error) {
    next(error);
  }
};

const listarMisEncuestas = async (req, res, next) => {
  try {
    const encuestas = await encuestaRepo.listarPorUsuario(req.usuario.id);
    res.json({ ok: true, data: encuestas });
  } catch (error) {
    next(error);
  }
};

const obtenerMetricasSatisfaccion = async (req, res, next) => {
  try {
    const { fechaInicio, fechaFin } = req.query;
    const metricas = await encuestaRepo.obtenerMetricas({ fechaInicio, fechaFin });
    res.json({ ok: true, data: metricas });
  } catch (error) {
    next(error);
  }
};

const listarComentarios = async (req, res, next) => {
  try {
    const { fechaInicio, fechaFin, calificacion } = req.query;
    const comentarios = await encuestaRepo.listarComentarios({ fechaInicio, fechaFin, calificacion });
    res.json({ ok: true, data: comentarios });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  crearEncuesta,
  actualizarEncuesta,
  listarMisEncuestas,
  obtenerMetricasSatisfaccion,
  listarComentarios,
};