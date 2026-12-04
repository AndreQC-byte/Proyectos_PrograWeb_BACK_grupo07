const RepositoryBase = require('./RepositoryBase');
const models = require('../models/relaciones.js');

const { Usuario } = models;

/**
 * Repositorio para el módulo de Cuenta y acceso (HU-1).
 * Centraliza el acceso a Usuario utilizando RepositoryBase.
 */
class UsuarioRepository {
  constructor() {
    this.usuarios = new RepositoryBase(Usuario);
  }

  async buscarPorCorreo(correo) {
    return await this.usuarios.findOne({ where: { correo } });
  }

  async obtenerPorId(id) {
    return await this.usuarios.findById(id);
  }

  async crear(data) {
    return await this.usuarios.create(data);
  }

  async actualizar(id, data) {
    return await this.usuarios.update(id, data);
  }
}

module.exports = new UsuarioRepository();
