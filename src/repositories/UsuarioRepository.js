const RepositoryBase = require('./RepositoryBase');
const { Usuario } = require('../models/relaciones');

class UsuarioRepository extends RepositoryBase {
  constructor() {
    super(Usuario);
  }

  async buscarPorEmail(email) {
    return await this.findOne({
      where: { email: email.toLowerCase().trim() },
    });
  }

  async buscarPorIdSinPassword(id) {
    return await this.findById(id, {
      attributes: { exclude: ['passwordHash', 'codigoRecuperacion', 'expiracionRecuperacion'] },
    });
  }

  async registrarIntentoFallido(usuario, maxIntentos = 5, minutosBloqueo = 15) {
    const nuevosIntentos = usuario.intentosFallidos + 1;
    const datosActualizar = { intentosFallidos: nuevosIntentos };

    if (nuevosIntentos >= maxIntentos) {
      datosActualizar.bloqueadoHasta = new Date(Date.now() + minutosBloqueo * 60 * 1000);
    }

    return await usuario.update(datosActualizar);
  }

  async reiniciarIntentos(id) {
    return await this.update(id, {
      intentosFallidos: 0,
      bloqueadoHasta: null,
    });
  }

  async listarPorRol(rol) {
    return await this.findAll({
      where: { rol, activo: true },
      attributes: { exclude: ['passwordHash', 'codigoRecuperacion', 'expiracionRecuperacion'] },
      order: [['nombre', 'ASC']],
    });
  }
}

module.exports = new UsuarioRepository();