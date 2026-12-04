const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { verificarAuth, requerirRol } = require('../middlewares/authMiddleware');

router.post('/registro', authController.registro);
router.post('/login', authController.login);
router.post('/recuperar', authController.recuperarPassword);

router.post('/invitar', verificarAuth, requerirRol('Supervisor'), authController.invitarUsuario);
router.get('/perfil', verificarAuth, authController.obtenerPerfil);
router.put('/perfil', verificarAuth, authController.actualizarPerfil);
router.patch('/cambiar-password', verificarAuth, authController.cambiarPassword);

module.exports = router;