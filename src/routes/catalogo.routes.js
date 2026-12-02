const express = require('express');
const router = express.Router();
const catalogoController = require('../controllers/catalogo.controller');
const { verificarAuth, requerirRol } = require('../middlewares/authMiddleware');

// Categorías
router.get('/categorias', catalogoController.listarCategorias);
router.post('/categorias', verificarAuth, requerirRol('Supervisor'), catalogoController.crearCategoria);
router.put('/categorias/:id', verificarAuth, requerirRol('Supervisor'), catalogoController.actualizarCategoria);
router.delete('/categorias/:id', verificarAuth, requerirRol('Supervisor'), catalogoController.eliminarCategoria);

// Subcategorías
router.get('/subcategorias', catalogoController.listarSubcategorias);
router.post('/subcategorias', verificarAuth, requerirRol('Supervisor'), catalogoController.crearSubcategoria);
router.put('/subcategorias/:id', verificarAuth, requerirRol('Supervisor'), catalogoController.actualizarSubcategoria);
router.delete('/subcategorias/:id', verificarAuth, requerirRol('Supervisor'), catalogoController.eliminarSubcategoria);

// Ambientes (sedes / pabellones / aulas)
router.get('/ambientes', catalogoController.listarAmbientes);
router.post('/ambientes', verificarAuth, requerirRol('Supervisor'), catalogoController.crearAmbiente);
router.put('/ambientes/:id', verificarAuth, requerirRol('Supervisor'), catalogoController.actualizarAmbiente);
router.delete('/ambientes/:id', verificarAuth, requerirRol('Supervisor'), catalogoController.eliminarAmbiente);

// Especialidades de Técnicos por Categoría
router.get('/tecnicos-categorias', verificarAuth, catalogoController.listarTecnicosCategorias);
router.post('/tecnicos-categorias', verificarAuth, requerirRol('Supervisor'), catalogoController.asignarTecnicoCategoria);

module.exports = router;
