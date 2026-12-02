/**
 * Middleware de autenticación y autorización por roles.
 * Roles esperados en el sistema: 'Usuario', 'Técnico', 'Supervisor'.
 *
 * Extrae la sesión del usuario desde el header Authorization (Bearer token en base64/JSON)
 * o, en entorno de desarrollo/pruebas, desde headers explícitos si aplica.
 */
const verificarAuth = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        ok: false,
        message: 'Acceso no autorizado. Token de sesión requerido.',
      });
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({
        ok: false,
        message: 'Token de sesión inválido.',
      });
    }

    // Decodificación compatible con tokens Base64(JSON) o JWT payload (parte central)
    let payload = null;
    if (token.includes('.')) {
      const parts = token.split('.');
      if (parts.length === 3) {
        payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
      }
    } else {
      payload = JSON.parse(Buffer.from(token, 'base64').toString('utf8'));
    }

    if (!payload || !payload.id || !payload.rol) {
      return res.status(401).json({
        ok: false,
        message: 'Token de sesión malformado o incompleto.',
      });
    }

    req.usuario = payload;
    next();
  } catch (error) {
    return res.status(401).json({
      ok: false,
      message: 'Token de sesión inválido o expirado.',
    });
  }
};

/**
 * Middleware para restringir el acceso según el rol del usuario autenticado.
 * Uso: requerirRol('Supervisor') o requerirRol('Supervisor', 'Técnico')
 */
const requerirRol = (...rolesPermitidos) => {
  return (req, res, next) => {
    if (!req.usuario) {
      return res.status(401).json({
        ok: false,
        message: 'Usuario no autenticado.',
      });
    }

    if (!rolesPermitidos.includes(req.usuario.rol)) {
      return res.status(403).json({
        ok: false,
        message: `Acceso denegado. Se requiere rol: ${rolesPermitidos.join(' o ')}.`,
      });
    }

    next();
  };
};

module.exports = {
  verificarAuth,
  requerirRol,
};
