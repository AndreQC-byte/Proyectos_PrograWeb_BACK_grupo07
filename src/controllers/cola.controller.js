const colaRepo = require('../repositories/ColaRepository');

const PRIORIDADES_VALIDAS = ['Baja', 'Media', 'Alta', 'Crítica'];
const PESO_PRIORIDAD = { Crítica: 1, Alta: 2, Media: 3, Baja: 4 };
const ESTADOS_ACTIVOS = ['Abierto', 'Reabierto', 'En atención', 'En espera'];
const ESTADOS_TERMINADOS = ['Resuelto', 'Cerrado', 'Cancelado'];

const calcularContadoresCola = (tickets) => {
  const hoyISO = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });

  const activos = tickets.filter((t) => ESTADOS_ACTIVOS.includes(t.estado));
  const sinAsignar = tickets.filter(
    (t) => !t.tecnicoAsignadoId && ['Abierto', 'Reabierto'].includes(t.estado)
  );
  const abiertos = tickets.filter((t) => t.estado === 'Abierto');
  const reabiertos = tickets.filter((t) => t.estado === 'Reabierto');
  const enAtencion = tickets.filter((t) => t.estado === 'En atención');
  const enEspera = tickets.filter((t) => t.estado === 'En espera');
  const resueltosHoy = tickets.filter((t) => {
    if (t.estado === 'Resuelto') return true;
    if (t.estado === 'Cerrado' && t.fechaCierre) {
      const diaCierre = new Date(t.fechaCierre).toLocaleDateString('en-CA', {
        timeZone: 'America/Lima',
      });
      return diaCierre === hoyISO;
    }
    return false;
  });

  return {
    totalEnCola: activos.length,
    sinAsignar: sinAsignar.length,
    abiertos: abiertos.length,
    reabiertos: reabiertos.length,
    enAtencion: enAtencion.length,
    enEspera: enEspera.length,
    resueltosHoy: resueltosHoy.length,
  };
};

const ordenarTickets = (tickets, orden = 'antiguedad') => {
  const copia = [...tickets];
  if (orden === 'prioridad') {
    copia.sort((a, b) => {
      const diffPrio = (PESO_PRIORIDAD[a.prioridad] || 99) - (PESO_PRIORIDAD[b.prioridad] || 99);
      if (diffPrio !== 0) return diffPrio;
      return new Date(a.fechaRegistro) - new Date(b.fechaRegistro);
    });
  } else {
    copia.sort((a, b) => new Date(a.fechaRegistro) - new Date(b.fechaRegistro));
  }
  return copia;
};

// GET /api/cola (Cola global para Supervisor con contadores y filtros)
const obtenerColaSupervisor = async (req, res, next) => {
  try {
    const { estado, prioridad, categoriaId, ambienteId, soloSinAsignar, orden } = req.query;

    const tickets = await colaRepo.listarCola({
      estado,
      prioridad,
      categoriaId,
      ambienteId,
      soloSinAsignar: soloSinAsignar === 'true',
    });

    const ordenados = ordenarTickets(tickets, orden);
    const contadores = calcularContadoresCola(ordenados);

    res.json({
      ok: true,
      contadores,
      data: ordenados,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/cola/mi-bandeja (Bandeja personal del técnico logueado + disponibles por especialidad)
const obtenerMiBandeja = async (req, res, next) => {
  try {
    const { estado, prioridad, orden } = req.query;
    const tecnicoId = req.usuario.id;

    const [asignados, disponibles] = await Promise.all([
      colaRepo.listarBandejaTecnico(tecnicoId, { estado, prioridad }),
      colaRepo.listarDisponiblesParaTecnico(tecnicoId),
    ]);

    const ordenados = ordenarTickets(asignados, orden || 'prioridad');
    const contadores = {
      abiertos: ordenados.filter((t) => ['Abierto', 'Reabierto'].includes(t.estado)).length,
      enAtencion: ordenados.filter((t) => t.estado === 'En atención').length,
      enEspera: ordenados.filter((t) => t.estado === 'En espera').length,
      resueltos: ordenados.filter((t) => ['Resuelto', 'Cerrado'].includes(t.estado)).length,
      criticos: ordenados.filter((t) => t.prioridad === 'Crítica').length,
      disponiblesParaTomar: disponibles.length,
    };

    res.json({
      ok: true,
      contadores,
      data: ordenados,
      disponibles,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/cola/asignar y PATCH /api/tickets/asignar (Individual y en lote)
const asignarTickets = async (req, res, next) => {
  try {
    const { ticketId, ticketIds, tecnicoId, nota, motivoReasignacion } = req.body;

    const ids = Array.isArray(ticketIds) && ticketIds.length > 0
      ? ticketIds
      : ticketId
      ? [ticketId]
      : [];

    if (ids.length === 0 || !tecnicoId) {
      return res.status(400).json({
        ok: false,
        message: 'Debes indicar al menos un ticket (ticketId o ticketIds) y el tecnicoId.',
      });
    }

    const tecnico = await colaRepo.obtenerTecnicoHabilitado(tecnicoId);
    if (!tecnico) {
      return res.status(404).json({
        ok: false,
        message: 'Técnico no encontrado o no habilitado para asignación.',
      });
    }

    const tickets = await colaRepo.obtenerTicketsPorIds(ids);
    if (tickets.length === 0) {
      return res.status(404).json({ ok: false, message: 'No se encontraron los tickets indicados.' });
    }

    const bloqueados = tickets.filter((t) => ESTADOS_TERMINADOS.includes(t.estado));
    if (bloqueados.length > 0) {
      return res.status(400).json({
        ok: false,
        message: `No se pueden asignar tickets en estado Resuelto, Cerrado o Cancelado (${bloqueados.map((b) => b.id).join(', ')}).`,
      });
    }

    const yaAsignados = tickets.filter((t) => t.tecnicoAsignadoId && Number(t.tecnicoAsignadoId) !== Number(tecnicoId));
    if (yaAsignados.length > 0 && motivoReasignacion !== undefined && !String(motivoReasignacion).trim()) {
      return res.status(400).json({
        ok: false,
        message: 'El motivo de reasignación no puede estar vacío.',
      });
    }

    const notaFinal = [
      nota ? String(nota).trim() : '',
      motivoReasignacion ? `Reasignación: ${String(motivoReasignacion).trim()}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    const actualizados = await colaRepo.actualizarEnLote(
      tickets.map((t) => t.id),
      {
        tecnicoAsignadoId: Number(tecnicoId),
        fechaAsignacion: new Date(),
        ...(notaFinal && { notaAsignacion: notaFinal }),
      }
    );

    res.json({
      ok: true,
      message: `${actualizados.length} ticket(s) asignado(s) a ${tecnico.nombre}.`,
      data: actualizados,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/cola/prioridad y PATCH /api/tickets/prioridad (Individual y en lote)
const cambiarPrioridadTickets = async (req, res, next) => {
  try {
    const { ticketId, ticketIds, nuevaPrioridad, motivo } = req.body;

    const ids = Array.isArray(ticketIds) && ticketIds.length > 0
      ? ticketIds
      : ticketId
      ? [ticketId]
      : [];

    if (ids.length === 0 || !nuevaPrioridad) {
      return res.status(400).json({
        ok: false,
        message: 'Debes indicar ticketIds y nuevaPrioridad.',
      });
    }

    if (!PRIORIDADES_VALIDAS.includes(nuevaPrioridad)) {
      return res.status(400).json({
        ok: false,
        message: `Prioridad inválida. Valores permitidos: ${PRIORIDADES_VALIDAS.join(', ')}.`,
      });
    }

    if (!motivo || !String(motivo).trim()) {
      return res.status(400).json({
        ok: false,
        message: 'El motivo del cambio de prioridad es obligatorio.',
      });
    }

    const tickets = await colaRepo.obtenerTicketsPorIds(ids);
    if (tickets.length === 0) {
      return res.status(404).json({ ok: false, message: 'No se encontraron los tickets indicados.' });
    }

    const bloqueados = tickets.filter((t) => ESTADOS_TERMINADOS.includes(t.estado));
    if (bloqueados.length > 0) {
      return res.status(400).json({
        ok: false,
        message: 'No se puede cambiar la prioridad de tickets cerrados, resueltos o cancelados.',
      });
    }

    const actualizados = await colaRepo.actualizarEnLote(
      tickets.map((t) => t.id),
      {
        prioridad: nuevaPrioridad,
        motivoPrioridad: String(motivo).trim(),
      }
    );

    res.json({
      ok: true,
      message: `Prioridad actualizada a ${nuevaPrioridad} en ${actualizados.length} ticket(s).`,
      data: actualizados,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/cola/devolver y PATCH /api/tickets/devolver (Devolver tickets a la cola sin asignar)
const devolverTicketsACola = async (req, res, next) => {
  try {
    const { ticketId, ticketIds } = req.body;

    const ids = Array.isArray(ticketIds) && ticketIds.length > 0
      ? ticketIds
      : ticketId
      ? [ticketId]
      : [];

    if (ids.length === 0) {
      return res.status(400).json({
        ok: false,
        message: 'Debes indicar al menos un ticket para devolver a la cola.',
      });
    }

    const tickets = await colaRepo.obtenerTicketsPorIds(ids);
    if (tickets.length === 0) {
      return res.status(404).json({ ok: false, message: 'No se encontraron los tickets indicados.' });
    }

    const bloqueados = tickets.filter((t) => ESTADOS_TERMINADOS.includes(t.estado));
    if (bloqueados.length > 0) {
      return res.status(400).json({
        ok: false,
        message: 'No se pueden devolver a cola tickets cerrados, resueltos o cancelados.',
      });
    }

    const actualizados = await colaRepo.actualizarEnLote(
      tickets.map((t) => t.id),
      {
        tecnicoAsignadoId: null,
        fechaAsignacion: null,
        estado: 'Abierto',
      }
    );

    res.json({
      ok: true,
      message: `${actualizados.length} ticket(s) devuelto(s) a la cola general.`,
      data: actualizados,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/cola/:id/autoasignar y PATCH /api/tickets/:id/autoasignar (Técnico toma un ticket de su especialidad)
const autoasignarTicket = async (req, res, next) => {
  try {
    const { id } = req.params;
    const tecnicoId = req.usuario.id;

    const tecnico = await colaRepo.obtenerTecnicoHabilitado(tecnicoId);
    if (!tecnico) {
      return res.status(403).json({
        ok: false,
        message: 'Solo un técnico activo puede autoasignarse tickets.',
      });
    }

    const ticket = await colaRepo.obtenerTicketConDetalle(id);
    if (!ticket) {
      return res.status(404).json({ ok: false, message: 'Ticket no encontrado.' });
    }

    if (ticket.tecnicoAsignadoId) {
      return res.status(409).json({
        ok: false,
        message: 'Este ticket ya se encuentra asignado a un técnico.',
      });
    }

    if (!['Abierto', 'Reabierto'].includes(ticket.estado)) {
      return res.status(400).json({
        ok: false,
        message: 'Solo se pueden autoasignar tickets en estado Abierto o Reabierto.',
      });
    }

    const especialidadesIds = (tecnico.especialidades || []).map((e) => Number(e.categoriaId));
    if (especialidadesIds.length > 0 && !especialidadesIds.includes(Number(ticket.categoriaId))) {
      return res.status(403).json({
        ok: false,
        message: 'No tienes habilitada la especialidad correspondiente a la categoría de este ticket.',
      });
    }

    const [actualizado] = await colaRepo.actualizarEnLote([ticket.id], {
      tecnicoAsignadoId: Number(tecnicoId),
      fechaAsignacion: new Date(),
    });

    res.json({
      ok: true,
      message: `Ticket ${ticket.id} asignado correctamente a tu bandeja.`,
      data: actualizado,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  obtenerColaSupervisor,
  obtenerMiBandeja,
  asignarTickets,
  cambiarPrioridadTickets,
  devolverTicketsACola,
  autoasignarTicket,
};
