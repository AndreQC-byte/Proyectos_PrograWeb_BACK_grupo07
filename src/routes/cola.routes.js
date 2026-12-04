const express = require('express');
const colaController = require('../controllers/cola.controller');
const { verificarAuth, requerirRol } = require('../middlewares/authMiddleware');

// Router principal montado en /api/cola
const router = express.Router();

router.get('/', verificarAuth, requerirRol('Supervisor'), colaController.obtenerColaSupervisor);
router.get('/mi-bandeja', verificarAuth, requerirRol('Técnico', 'Supervisor'), colaController.obtenerMiBandeja);
router.patch('/asignar', verificarAuth, requerirRol('Supervisor'), colaController.asignarTickets);
router.patch('/prioridad', verificarAuth, requerirRol('Supervisor'), colaController.cambiarPrioridadTickets);
router.patch('/devolver', verificarAuth, requerirRol('Supervisor'), colaController.devolverTicketsACola);
router.patch('/:id/autoasignar', verificarAuth, requerirRol('Técnico'), colaController.autoasignarTicket);

// Router puente para las acciones de HU-4 que el Frontend invoca bajo /api/tickets/*
// (No interfiere con las rutas de HU-3: POST /, GET /mis-tickets, GET /:id, PATCH /:id/cancelar)
const routerTicketsCola = express.Router();
routerTicketsCola.patch('/asignar', verificarAuth, requerirRol('Supervisor'), colaController.asignarTickets);
routerTicketsCola.patch('/prioridad', verificarAuth, requerirRol('Supervisor'), colaController.cambiarPrioridadTickets);
routerTicketsCola.patch('/devolver', verificarAuth, requerirRol('Supervisor'), colaController.devolverTicketsACola);
routerTicketsCola.patch('/:id/autoasignar', verificarAuth, requerirRol('Técnico'), colaController.autoasignarTicket);

module.exports = router;
module.exports.routerTicketsCola = routerTicketsCola;
