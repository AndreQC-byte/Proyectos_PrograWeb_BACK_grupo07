const express = require('express');
const cors = require('cors');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

const app = express();

// Configuración de CORS (permite peticiones desde el frontend en Vite / Vercel)
const origenesPermitidos = (process.env.CORS_ORIGIN || '*')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || origenesPermitidos.includes('*') || origenesPermitidos.includes(origin.replace(/\/+$/, ''))) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Ruta de salud / verificación del API
app.get('/', (req, res) => {
  res.json({
    ok: true,
    message: 'Mesa de Ayuda API funcionando correctamente',
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    status: 'UP',
    timestamp: new Date().toISOString(),
  });
});

// Montar rutas de recursos aquí (por ejemplo):
const colaRoutes = require('./routes/cola.routes.js');
const atencionRoutes = require('./routes/atencion.routes.js');

app.use('/api/catalogo', require('./routes/catalogo.routes.js'));
app.use('/api/auth', require('./routes/auth.routes.js'));
app.use('/api/cola', colaRoutes);
app.use('/api/atencion', atencionRoutes);
app.use('/api/tickets', colaRoutes.routerTicketsCola);
app.use('/api/tickets', atencionRoutes.routerTicketsAtencion);
app.use('/api/tickets', require('./routes/tickets.routes.js'));
app.use('/api/encuestas', require('./routes/encuesta.routes.js'));
// Middlewares de manejo de errores (siempre al final)
app.use(notFound);
app.use(errorHandler);

module.exports = app;
