const express = require('express');
const controller = require('../controllers/ticket.controller');
const { verificarAuth, requerirRol } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/', verificarAuth, controller.listarTickets);
router.get('/mis-tickets', verificarAuth, requerirRol('Usuario'), controller.misTickets);
router.get('/:id', verificarAuth, controller.findOne);
router.patch('/:id/cancelar', verificarAuth, requerirRol('Usuario'), controller.cancelar);
router.post('/', verificarAuth, requerirRol('Usuario'), controller.create);

module.exports = router;
