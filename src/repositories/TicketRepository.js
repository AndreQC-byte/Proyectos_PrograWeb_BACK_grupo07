const { Op } = require('sequelize');
const { Ticket, Subcategoria, Ambiente } = require('../models/relaciones');
const RepositoryBase = require('./RepositoryBase');

// Crea un error con un código HTTP. El controlador lo leerá en err.status
const crearError = (status, message) => Object.assign(new Error(message), { status });

class TicketRepository extends RepositoryBase {
    constructor() {
        super(Ticket);
    }

    //BUSCAR TICKETS POR ID DE USUARIO
    async findMisTickets(usuarioId) {
        return await this.model.findAll({
            where: { usuarioId },
            order: [['fechaRegistro', 'DESC']]
        });
    }

    //BUSCAR TICKET POR ID
    async buscarPorId(id) {
        return await this.model.findByPk(id);
    }

    //CANCELAR TICKET QUE AÚN NO ESTÉ ASIGNADO
    async cancelar(id, usuarioId) {
        const ticket = await this.model.findByPk(id);

        if (!ticket) throw crearError(404, 'El ticket no existe');

        if (String(ticket.usuarioId) !== String(usuarioId)) {
            throw crearError(403, 'No puedes cancelar un ticket de otro usuario');
        }

        if (ticket.estado !== 'Abierto' || ticket.tecnicoAsignadoId) {
            throw crearError(409, 'Solo se puede cancelar un ticket abierto que aún no fue asignado');
        }

        ticket.estado = 'Cancelado';
        ticket.fechaCancelacion = new Date();
        await ticket.save();
        return ticket;
    }

    //BUSCAR TICKET EN CURSO CON EL MISMO AMBIENTE Y CATEGORÍA
    async buscarDuplicadoAbierto(ambienteId, categoriaId) {
        return await this.model.findOne({
            where: {
                ambienteId,
                categoriaId,
                estado: { [Op.notIn]: ['Resuelto', 'Cerrado', 'Cancelado'] }
            }
        });
    }

    //SIGUIENTE CÓDIGO: si el último es TCK-2026-00158, devuelve TCK-2026-00159
    async generarCodigo() {
        const prefijo = `TCK-${new Date().getFullYear()}-`;

        const ultimo = await this.model.findOne({
            where: { id: { [Op.like]: `${prefijo}%` } },
            order: [['id', 'DESC']]
        });

        const numero = ultimo ? Number(ultimo.id.slice(-5)) + 1 : 1;
        return prefijo + String(numero).padStart(5, '0');
    }

    //CREAR TICKET
    async crearTicket({ asunto, descripcion, usuarioId, categoriaId, subcategoriaId, ambienteId }) {
        const ambiente = await Ambiente.findByPk(ambienteId);
        if (!ambiente) throw crearError(400, 'El ambiente no existe');

        const subcategoria = await Subcategoria.findByPk(subcategoriaId);
        if (!subcategoria) throw crearError(400, 'La subcategoría no existe');

        if (String(subcategoria.categoriaId) !== String(categoriaId)) {
            throw crearError(400, 'La subcategoría no pertenece a la categoría elegida');
        }

        if (subcategoria.estado !== 'Activa') {
            throw crearError(400, 'La subcategoría no está activa');
        }

        const duplicado = await this.buscarDuplicadoAbierto(ambienteId, categoriaId);
        if (duplicado) {
            throw crearError(409, `Ya existe un ticket abierto para este ambiente y categoría (${duplicado.id})`);
        }

        return await this.model.create({
            id: await this.generarCodigo(),
            asunto,
            descripcion,
            usuarioId,
            categoriaId,
            subcategoriaId,
            ambienteId,
            prioridad: subcategoria.prioridadDefecto,
            tiempoEsperadoHoras: subcategoria.tiempoEsperadoHoras
        });
    }
}

module.exports = TicketRepository;