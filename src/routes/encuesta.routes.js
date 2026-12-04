const express = require('express');
const router = express.Router();
const encuestaController = require('../controllers/encuesta.controller');
const { verificarAuth, requerirRol } = require('../middlewares/authMiddleware');

router.post('/', verificarAuth, requerirRol('Usuario'), encuestaController.crearEncuesta);
router.put('/:id', verificarAuth, requerirRol('Usuario'), encuestaController.actualizarEncuesta);
router.get('/mis-encuestas', verificarAuth, requerirRol('Usuario'), encuestaController.listarMisEncuestas);
router.get('/metricas-satisfaccion', verificarAuth, requerirRol('Supervisor'), encuestaController.obtenerMetricasSatisfaccion);
router.get('/comentarios', verificarAuth, requerirRol('Supervisor', 'Técnico'), encuestaController.listarComentarios);

module.exports = router;