const TicketRepository = require('../repositories/TicketRepository');

const repository = new TicketRepository();

//ERROR COMO RESPUESTA
const responderError = (res, err) => {
    if (err.status) return res.status(err.status).json({ message: err.message });
    console.error(err);
    return res.status(500).json({ message: 'Error interno del servidor' });
};

//GET ALL
const misTickets = async (req, res) => {
    try {
        const tickets = await repository.findMisTickets(req.usuario.id);
        return res.status(200).json(tickets);
    } catch (err) {
        return responderError(res, err);
    }
};

//GET POR ID
const findOne = async (req, res) => {
    try {
        const ticket = await repository.buscarPorId(req.params.id);

        if (!ticket) {
            return res.status(404).json({ message: 'El ticket no existe' });
        }
        if (String(ticket.usuarioId) !== String(req.usuario.id)) {
            return res.status(403).json({ message: 'No puedes ver un ticket de otro usuario' });
        }

        return res.status(200).json(ticket);
    } catch (err) {
        return responderError(res, err);
    }
};

// PATCH 
const cancelar = async (req, res) => {
    try {
        const ticket = await repository.cancelar(req.params.id, req.usuario.id);
        return res.status(200).json(ticket);
    } catch (err) {
        return responderError(res, err);
    }
};

const create = async (req, res) => {
    try {
        const { asunto, descripcion, categoriaId, subcategoriaId, ambienteId } = req.body || {};

        // 1. Campos obligatorios
        const campos = { asunto, descripcion, categoriaId, subcategoriaId, ambienteId };
        const faltantes = Object.keys(campos).filter(
            (nombre) => campos[nombre] === undefined || campos[nombre] === null || String(campos[nombre]).trim() === ''
        );
        if (faltantes.length > 0) {
            return res.status(400).json({ message: `Faltan campos obligatorios: ${faltantes.join(', ')}` });
        }

        // 2. Los ids deben ser números
        for (const nombre of ['categoriaId', 'subcategoriaId', 'ambienteId']) {
            if (!Number.isInteger(Number(campos[nombre]))) {
                return res.status(400).json({ message: `${nombre} debe ser un número` });
            }
        }

        // 3. Largo máximo de los textos
        if (String(asunto).length > 200) {
            return res.status(400).json({ message: 'El asunto no puede pasar de 200 caracteres' });
        }
        if (String(descripcion).length > 500) {
            return res.status(400).json({ message: 'La descripción no puede pasar de 500 caracteres' });
        }

        const ticket = await repository.crearTicket({
            asunto: String(asunto).trim(),
            descripcion: String(descripcion).trim(),
            categoriaId: Number(categoriaId),
            subcategoriaId: Number(subcategoriaId),
            ambienteId: Number(ambienteId),
            usuarioId: req.usuario.id
        });

        return res.status(201).json(ticket);
    } catch (err) {
        return responderError(res, err);
    }
};

module.exports = { misTickets, findOne, cancelar };
