const bcrypt = require('bcryptjs');
const usuarioRepo = require('../repositories/UsuarioRepository');

const DOMINIOS_PERMITIDOS = ['@ulima.edu.pe', '@aloe.ulima.edu.pe'];

const esCorreoInstitucional = (email) => {
  const normalizado = email.toLowerCase().trim();
  return DOMINIOS_PERMITIDOS.some((dom) => normalizado.endsWith(dom));
};

const generarTokenSesion = (usuario) => {
  const payload = {
    id: usuario.id,
    nombre: usuario.nombre,
    email: usuario.email,
    rol: usuario.rol,
  };
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64');
};

const limpiarUsuario = (usuario) => ({
  id: usuario.id,
  nombre: usuario.nombre,
  email: usuario.email,
  rol: usuario.rol,
  activo: usuario.activo,
});

const registro = async (req, res, next) => {
  try {
    const { nombre, email, password } = req.body;

    if (!nombre || !nombre.trim() || !email || !password) {
      return res.status(400).json({ ok: false, message: 'Nombre, correo y contraseña son obligatorios.' });
    }

    if (!esCorreoInstitucional(email)) {
      return res.status(400).json({
        ok: false,
        message: 'Solo se permiten correos institucionales (@ulima.edu.pe o @aloe.ulima.edu.pe).',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({ ok: false, message: 'La contraseña debe tener al menos 6 caracteres.' });
    }

    const existente = await usuarioRepo.buscarPorEmail(email);
    if (existente) {
      return res.status(409).json({ ok: false, message: 'El correo ya se encuentra registrado.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const nuevo = await usuarioRepo.create({
      nombre: nombre.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      rol: 'Usuario',
    });

    const token = generarTokenSesion(nuevo);
    res.status(201).json({ ok: true, token, data: limpiarUsuario(nuevo) });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ ok: false, message: 'Correo y contraseña obligatorios.' });
    }

    const usuario = await usuarioRepo.buscarPorEmail(email);
    if (!usuario || !usuario.activo) {
      return res.status(401).json({ ok: false, message: 'Credenciales inválidas.' });
    }

    if (usuario.bloqueadoHasta && new Date() < new Date(usuario.bloqueadoHasta)) {
      return res.status(423).json({
        ok: false,
        message: 'Cuenta bloqueada temporalmente por múltiples intentos fallidos. Intenta más tarde.',
      });
    }

    const coincide = await bcrypt.compare(password, usuario.passwordHash);
    if (!coincide) {
      await usuarioRepo.registrarIntentoFallido(usuario);
      return res.status(401).json({ ok: false, message: 'Credenciales inválidas.' });
    }

    if (usuario.intentosFallidos > 0 || usuario.bloqueadoHasta) {
      await usuarioRepo.reiniciarIntentos(usuario.id);
    }

    const token = generarTokenSesion(usuario);
    res.json({ ok: true, token, data: limpiarUsuario(usuario) });
  } catch (error) {
    next(error);
  }
};

const invitarUsuario = async (req, res, next) => {
  try {
    const { nombre, email, rol, passwordTemporal } = req.body;
    const rolesInvitables = ['Técnico', 'Supervisor'];

    if (!nombre || !email || !rol || !passwordTemporal) {
      return res.status(400).json({
        ok: false,
        message: 'nombre, email, rol y passwordTemporal son obligatorios.',
      });
    }

    if (!rolesInvitables.includes(rol)) {
      return res.status(400).json({
        ok: false,
        message: `Rol inválido para invitación. Permitidos: ${rolesInvitables.join(', ')}.`,
      });
    }

    if (!esCorreoInstitucional(email)) {
      return res.status(400).json({ ok: false, message: 'Debe usar un correo institucional válido.' });
    }

    const existente = await usuarioRepo.buscarPorEmail(email);
    if (existente) {
      return res.status(409).json({ ok: false, message: 'Ya existe un usuario con ese correo.' });
    }

    const passwordHash = await bcrypt.hash(passwordTemporal, 10);
    const invitado = await usuarioRepo.create({
      nombre: nombre.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      rol,
    });

    res.status(201).json({ ok: true, data: limpiarUsuario(invitado) });
  } catch (error) {
    next(error);
  }
};

const obtenerPerfil = async (req, res, next) => {
  try {
    const usuario = await usuarioRepo.buscarPorIdSinPassword(req.usuario.id);
    if (!usuario) {
      return res.status(404).json({ ok: false, message: 'Usuario no encontrado.' });
    }
    res.json({ ok: true, data: usuario });
  } catch (error) {
    next(error);
  }
};

const actualizarPerfil = async (req, res, next) => {
  try {
    const { nombre } = req.body;
    if (!nombre || !nombre.trim()) {
      return res.status(400).json({ ok: false, message: 'El nombre es obligatorio.' });
    }

    const actualizado = await usuarioRepo.update(req.usuario.id, { nombre: nombre.trim() });
    if (!actualizado) {
      return res.status(404).json({ ok: false, message: 'Usuario no encontrado.' });
    }

    res.json({ ok: true, data: limpiarUsuario(actualizado) });
  } catch (error) {
    next(error);
  }
};

const cambiarPassword = async (req, res, next) => {
  try {
    const { passwordActual, passwordNueva } = req.body;
    if (!passwordActual || !passwordNueva || passwordNueva.length < 6) {
      return res.status(400).json({
        ok: false,
        message: 'Debes indicar la contraseña actual y una nueva de al menos 6 caracteres.',
      });
    }

    const usuario = await usuarioRepo.findById(req.usuario.id);
    if (!usuario) {
      return res.status(404).json({ ok: false, message: 'Usuario no encontrado.' });
    }

    const coincide = await bcrypt.compare(passwordActual, usuario.passwordHash);
    if (!coincide) {
      return res.status(400).json({ ok: false, message: 'La contraseña actual es incorrecta.' });
    }

    const passwordHash = await bcrypt.hash(passwordNueva, 10);
    await usuarioRepo.update(usuario.id, { passwordHash });

    res.json({ ok: true, message: 'Contraseña actualizada correctamente.' });
  } catch (error) {
    next(error);
  }
};

const recuperarPassword = async (req, res, next) => {
  try {
    const { email, codigo, nuevaPassword } = req.body;
    if (!email) {
      return res.status(400).json({ ok: false, message: 'El correo es obligatorio.' });
    }

    const usuario = await usuarioRepo.buscarPorEmail(email);
    if (!usuario) {
      return res.status(404).json({ ok: false, message: 'No existe cuenta con ese correo.' });
    }

    if (!codigo) {
      const codigoGenerado = String(Math.floor(100000 + Math.random() * 900000));
      const expiracion = new Date(Date.now() + 15 * 60 * 1000);
      await usuarioRepo.update(usuario.id, {
        codigoRecuperacion: codigoGenerado,
        expiracionRecuperacion: expiracion,
      });

      return res.json({
        ok: true,
        message: 'Código de recuperación generado.',
        ...(process.env.NODE_ENV !== 'production' && { codigoDebug: codigoGenerado }),
      });
    }

    if (
      usuario.codigoRecuperacion !== codigo ||
      !usuario.expiracionRecuperacion ||
      new Date() > new Date(usuario.expiracionRecuperacion)
    ) {
      return res.status(400).json({ ok: false, message: 'Código inválido o expirado.' });
    }

    if (!nuevaPassword || nuevaPassword.length < 6) {
      return res.status(400).json({ ok: false, message: 'La nueva contraseña debe tener al menos 6 caracteres.' });
    }

    const passwordHash = await bcrypt.hash(nuevaPassword, 10);
    await usuarioRepo.update(usuario.id, {
      passwordHash,
      codigoRecuperacion: null,
      expiracionRecuperacion: null,
      intentosFallidos: 0,
      bloqueadoHasta: null,
    });

    res.json({ ok: true, message: 'Contraseña restablecida correctamente.' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registro,
  login,
  invitarUsuario,
  obtenerPerfil,
  actualizarPerfil,
  cambiarPassword,
  recuperarPassword,
};