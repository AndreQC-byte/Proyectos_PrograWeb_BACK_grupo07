const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const repo = require('../repositories/UsuarioRepository');


const DOMINIO = (process.env.DOMINIO_INSTITUCIONAL || '@institucion.edu.pe').toLowerCase();
const MAX_INTENTOS = 5;
const MINUTOS_BLOQUEO = 15;
const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLES_INVITABLES = ['Técnico', 'Supervisor'];

const normalizarCorreo = (c) => String(c || '').trim().toLowerCase();
const passwordValida = (p) => typeof p === 'string' && p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p);
const generarPasswordTemporal = () => crypto.randomBytes(6).toString('base64url') + '9a';

const sinDatosSensibles = (usuario) => {
  const { password, intentosFallidos, bloqueadoHasta, ...resto } = usuario.toJSON();
  return resto;
};

// Valida correo (formato + dominio institucional). Devuelve mensaje de error o null.
const errorDeCorreo = (correo) => {
  if (!REGEX_CORREO.test(correo)) return 'El correo no tiene un formato válido';
  if (!correo.endsWith(DOMINIO)) return `Solo se permiten correos institucionales (${DOMINIO})`;
  return null;
};

const UsuarioController = {
  // POST /api/auth/registro
  async registro(req, res, next) {
    try {
      const { nombre, correo, password } = req.body;
      if (!nombre || !correo || !password) {
        return res.status(400).json({ ok: false, message: 'nombre, correo y password son obligatorios' });
      }
      const email = normalizarCorreo(correo);
      const errCorreo = errorDeCorreo(email);
      if (errCorreo) return res.status(400).json({ ok: false, message: errCorreo });
      if (!passwordValida(password)) {
        return res.status(400).json({ ok: false, message: 'La contraseña debe tener mínimo 8 caracteres, con letras y números' });
      }
      if (await repo.buscarPorCorreo(email)) {
        return res.status(409).json({ ok: false, message: 'Ya existe un usuario con ese correo' });
      }
      const nuevo = await repo.crear({
        nombre: String(nombre).trim(),
        correo: email,
        password: await bcrypt.hash(password, 10),
        rol: 'Usuario',
      });
      return res.status(201).json({ ok: true, message: 'Usuario registrado', usuario: sinDatosSensibles(nuevo) });
    } catch (error) {
      next(error);
    }
  },

  // POST /api/auth/login
  async login(req, res, next) {
    try {
      const { correo, password } = req.body;
      if (!correo || !password) {
        return res.status(400).json({ ok: false, message: 'correo y password son obligatorios' });
      }
      const usuario = await repo.buscarPorCorreo(normalizarCorreo(correo));
      if (!usuario) return res.status(401).json({ ok: false, message: 'Credenciales inválidas' });

      if (!usuario.activo) {
        return res.status(403).json({ ok: false, message: 'Usuario inactivo' });
      }
      if (usuario.bloqueadoHasta && new Date(usuario.bloqueadoHasta) > new Date()) {
        const minutos = Math.ceil((new Date(usuario.bloqueadoHasta) - new Date()) / 60000);
        return res.status(403).json({ ok: false, message: `Cuenta bloqueada. Intenta de nuevo en ${minutos} minuto(s)` });
      }

      const coincide = await bcrypt.compare(password, usuario.password);
      if (!coincide) {
        const intentos = usuario.intentosFallidos + 1;
        if (intentos >= MAX_INTENTOS) {
          await repo.actualizar(usuario.id, {
            intentosFallidos: 0,
            bloqueadoHasta: new Date(Date.now() + MINUTOS_BLOQUEO * 60000),
          });
          return res.status(403).json({ ok: false, message: `Cuenta bloqueada por ${MAX_INTENTOS} intentos fallidos` });
        }
        await repo.actualizar(usuario.id, { intentosFallidos: intentos });
        return res.status(401).json({ ok: false, message: 'Credenciales inválidas' });
      }

      await repo.actualizar(usuario.id, { intentosFallidos: 0, bloqueadoHasta: null });
      const token = jwt.sign(
        { id: usuario.id, correo: usuario.correo, rol: usuario.rol },
        process.env.JWT_SECRET,
        { expiresIn: '8h' }
      );
      return res.status(200).json({ ok: true, token, usuario: sinDatosSensibles(usuario) });
    } catch (error) {
      next(error);
    }
  },

  // POST /api/usuarios/invitar  (solo Supervisor)
  async invitar(req, res, next) {
    try {
      const { nombre, correo, rol } = req.body;
      if (!nombre || !correo || !rol) {
        return res.status(400).json({ ok: false, message: 'nombre, correo y rol son obligatorios' });
      }
      if (!ROLES_INVITABLES.includes(rol)) {
        return res.status(400).json({ ok: false, message: 'El rol debe ser Técnico o Supervisor' });
      }
      const email = normalizarCorreo(correo);
      const errCorreo = errorDeCorreo(email);
      if (errCorreo) return res.status(400).json({ ok: false, message: errCorreo });
      if (await repo.buscarPorCorreo(email)) {
        return res.status(409).json({ ok: false, message: 'Ya existe un usuario con ese correo' });
      }
      const passwordTemporal = generarPasswordTemporal();
      const nuevo = await repo.crear({
        nombre: String(nombre).trim(),
        correo: email,
        password: await bcrypt.hash(passwordTemporal, 10),
        rol,
        debeCambiarPassword: true,
      });
      return res.status(201).json({
        ok: true,
        message: 'Invitación creada. Entrega estas credenciales al invitado',
        usuario: sinDatosSensibles(nuevo),
        passwordTemporal,
      });
    } catch (error) {
      next(error);
    }
  },

  // GET /api/usuarios/perfil
  async perfil(req, res, next) {
    try {
      const usuario = await repo.obtenerPorId(req.usuario.id);
      if (!usuario) return res.status(404).json({ ok: false, message: 'Usuario no encontrado' });
      return res.status(200).json(sinDatosSensibles(usuario));
    } catch (error) {
      next(error);
    }
  },

  // PUT /api/usuarios/perfil
  async actualizarPerfil(req, res, next) {
    try {
      const { nombre } = req.body;
      if (!nombre || !String(nombre).trim()) {
        return res.status(400).json({ ok: false, message: 'nombre es obligatorio' });
      }
      const usuario = await repo.obtenerPorId(req.usuario.id);
      if (!usuario) return res.status(404).json({ ok: false, message: 'Usuario no encontrado' });
      await repo.actualizar(usuario.id, { nombre: String(nombre).trim() });
      const actualizado = await repo.obtenerPorId(usuario.id);
      return res.status(200).json(sinDatosSensibles(actualizado));
    } catch (error) {
      next(error);
    }
  },

  // PATCH /api/usuarios/cambiar-password
  async cambiarPassword(req, res, next) {
    try {
      const { passwordActual, passwordNueva } = req.body;
      if (!passwordActual || !passwordNueva) {
        return res.status(400).json({ ok: false, message: 'passwordActual y passwordNueva son obligatorios' });
      }
      if (!passwordValida(passwordNueva)) {
        return res.status(400).json({ ok: false, message: 'La contraseña debe tener mínimo 8 caracteres, con letras y números' });
      }
      const usuario = await repo.obtenerPorId(req.usuario.id);
      if (!usuario) return res.status(404).json({ ok: false, message: 'Usuario no encontrado' });
      if (!(await bcrypt.compare(passwordActual, usuario.password))) {
        return res.status(401).json({ ok: false, message: 'La contraseña actual es incorrecta' });
      }
      if (passwordActual === passwordNueva) {
        return res.status(400).json({ ok: false, message: 'La nueva contraseña debe ser distinta a la actual' });
      }
      await repo.actualizar(usuario.id, {
        password: await bcrypt.hash(passwordNueva, 10),
        debeCambiarPassword: false,
      });
      return res.status(200).json({ ok: true, message: 'Contraseña actualizada' });
    } catch (error) {
      next(error);
    }
  },

  // POST /api/auth/recuperar
  async recuperar(req, res, next) {
    try {
      const { correo } = req.body;
      if (!correo) return res.status(400).json({ ok: false, message: 'correo es obligatorio' });
      const email = normalizarCorreo(correo);
      if (!REGEX_CORREO.test(email)) return res.status(400).json({ ok: false, message: 'El correo no tiene un formato válido' });

      const respuesta = { ok: true, message: 'Si el correo existe, recibirás instrucciones para recuperar tu acceso' };
      const usuario = await repo.buscarPorCorreo(email);
      if (usuario && usuario.activo) {
        const passwordTemporal = generarPasswordTemporal();
        await repo.actualizar(usuario.id, {
          password: await bcrypt.hash(passwordTemporal, 10),
          debeCambiarPassword: true,
          intentosFallidos: 0,
          bloqueadoHasta: null,
        });
        // Sin servicio de correo: solo se expone en desarrollo
        if (process.env.NODE_ENV !== 'production') respuesta.passwordTemporal = passwordTemporal;
      }
      return res.status(200).json(respuesta);
    } catch (error) {
      next(error);
    }
  },
};

module.exports = UsuarioController;
