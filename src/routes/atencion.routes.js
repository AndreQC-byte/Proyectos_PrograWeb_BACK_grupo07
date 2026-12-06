const express = require('express');
const atencionController = require('../controllers/atencion.controller');
const { verificarAuth, requerirRol } = require('../middlewares/authMiddleware');

// Router principal montado en /api/atencion
const router = express.Router();

router.get('/:ticketId/bitacora', verificarAuth, atencionController.obtenerBitacora);
router.post('/:ticketId/bitacora', verificarAuth, atencionController.agregarEntradaBitacora);
router.patch(
  '/:ticketId/estado',
  verificarAuth,
  requerirRol('Técnico', 'Supervisor'),
  atencionController.cambiarEstado
);
router.patch(
  '/:ticketId/cerrar',
  verificarAuth,
  requerirRol('Técnico', 'Supervisor'),
  atencionController.cerrarTicket
);
router.patch(
  '/:ticketId/reabrir',
  verificarAuth,
  requerirRol('Usuario', 'Supervisor'),
  atencionController.reabrirTicket
);

// Router puente para las rutas de HU-5 que el Frontend (TicketsContext.jsx) invoca bajo /api/tickets/*
const routerTicketsAtencion = express.Router();
routerTicketsAtencion.get('/:ticketId/bitacora', verificarAuth, atencionController.obtenerBitacora);
routerTicketsAtencion.post('/:ticketId/bitacora', verificarAuth, atencionController.agregarEntradaBitacora);
routerTicketsAtencion.patch(
  '/:ticketId/estado',
  verificarAuth,
  requerirRol('Técnico', 'Supervisor'),
  atencionController.cambiarEstado
);
routerTicketsAtencion.patch(
  '/:ticketId/cerrar',
  verificarAuth,
  requerirRol('Técnico', 'Supervisor'),
  atencionController.cerrarTicket
);
routerTicketsAtencion.patch(
  '/:ticketId/reabrir',
  verificarAuth,
  requerirRol('Usuario', 'Supervisor'),
  atencionController.reabrirTicket
);

module.exports = router;
module.exports.routerTicketsAtencion = routerTicketsAtencion;
