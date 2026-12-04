const { Op } = require('sequelize');
const RepositoryBase = require('./RepositoryBase');
const models = require('../models/relaciones.js');

const { Categoria, Subcategoria, Ambiente, TecnicoCategoria } = models;

/**
 * Repositorio para el módulo de Catálogo de Servicios (HU-2).
 * Centraliza el acceso a Categoria, Subcategoria, Ambiente y TecnicoCategoria
 * utilizando RepositoryBase.
 */
class CatalogoRepository {
  constructor() {
    this.categorias = new RepositoryBase(Categoria);
    this.subcategorias = new RepositoryBase(Subcategoria);
    this.ambientes = new RepositoryBase(Ambiente);
    this.tecnicosCategorias = new RepositoryBase(TecnicoCategoria);
  }

  // --- CATEGORÍAS ---
  async listarCategorias(soloActivas = false) {
    const where = soloActivas ? { activo: true } : {};
    return await this.categorias.findAll({
      where,
      include: [{ model: Subcategoria, as: 'subcategorias' }],
      order: [['nombre', 'ASC']],
    });
  }

  async obtenerCategoriaPorId(id) {
    return await this.categorias.findById(id, {
      include: [{ model: Subcategoria, as: 'subcategorias' }],
    });
  }

  async buscarCategoriaPorNombre(nombre) {
    return await this.categorias.findOne({ where: { nombre } });
  }

  async crearCategoria(data) {
    return await this.categorias.create(data);
  }

  async actualizarCategoria(id, data) {
    return await this.categorias.update(id, data);
  }

  async eliminarCategoria(id) {
    return await this.categorias.delete(id);
  }

  // --- SUBCATEGORÍAS ---
  async listarSubcategorias(filtro = {}) {
    const where = {};
    if (filtro.categoriaId) where.categoriaId = filtro.categoriaId;
    if (filtro.activo !== undefined) where.activo = filtro.activo;

    return await this.subcategorias.findAll({
      where,
      include: [{ model: Categoria, as: 'categoria', attributes: ['id', 'nombre'] }],
      order: [['nombre', 'ASC']],
    });
  }

  async obtenerSubcategoriaPorId(id) {
    return await this.subcategorias.findById(id, {
      include: [{ model: Categoria, as: 'categoria', attributes: ['id', 'nombre'] }],
    });
  }

  async crearSubcategoria(data) {
    return await this.subcategorias.create(data);
  }

  async actualizarSubcategoria(id, data) {
    return await this.subcategorias.update(id, data);
  }

  async eliminarSubcategoria(id) {
    return await this.subcategorias.delete(id);
  }

  // --- AMBIENTES ---
  async listarAmbientes(filtro = {}) {
    const where = {};
    if (filtro.sede) where.sede = filtro.sede;
    if (filtro.activo !== undefined) where.activo = filtro.activo;

    return await this.ambientes.findAll({
      where,
      order: [['sede', 'ASC'], ['pabellon', 'ASC'], ['nombre', 'ASC']],
    });
  }

  async obtenerAmbientePorId(id) {
    return await this.ambientes.findById(id);
  }

  async buscarAmbientePorCodigo(codigo) {
    return await this.ambientes.findOne({ where: { codigo } });
  }

  async crearAmbiente(data) {
    return await this.ambientes.create(data);
  }

  async actualizarAmbiente(id, data) {
    return await this.ambientes.update(id, data);
  }

  async eliminarAmbiente(id) {
    return await this.ambientes.delete(id);
  }

  // --- TÉCNICOS POR CATEGORÍA ---
  async listarTecnicosCategorias(filtro = {}) {
    const where = {};
    if (filtro.tecnicoId) where.tecnicoId = filtro.tecnicoId;
    if (filtro.categoriaId) where.categoriaId = filtro.categoriaId;

    return await this.tecnicosCategorias.findAll({
      where,
      include: [
        { model: Categoria, as: 'categoria', attributes: ['id', 'nombre'] },
        ...(models.Usuario
          ? [{ model: models.Usuario, as: 'tecnico', attributes: ['id', 'nombre', 'email', 'rol', 'activo'] }]
          : []),
      ],
      order: [['id', 'ASC']],
    });
  }

  async asignarTecnicoCategoria(tecnicoId, categoriaId) {
    const existente = await this.tecnicosCategorias.findOne({
      where: { tecnicoId, categoriaId },
    });
    if (existente) {
      if (!existente.activo) {
        return await existente.update({ activo: true });
      }
      return existente;
    }
    return await this.tecnicosCategorias.create({ tecnicoId, categoriaId, activo: true });
  }

  /**
   * Verifica si existen tickets activos (no cerrados/cancelados) asociados a una categoría o subcategoría.
   * Si el modelo Ticket aún no ha sido integrado por HU-3, retorna 0 de forma segura.
   */
  async contarTicketsActivos({ categoriaId = null, subcategoriaId = null }) {
    const Ticket = models.Ticket;
    if (!Ticket) return 0;

    const where = {
      estado: { [Op.notIn]: ['Cerrado', 'Cancelado', 'Resuelto'] },
    };
    if (categoriaId) where.categoriaId = categoriaId;
    if (subcategoriaId) where.subcategoriaId = subcategoriaId;

    return await Ticket.count({ where });
  }
}

module.exports = new CatalogoRepository();
