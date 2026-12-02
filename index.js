require('dotenv').config();
const app = require('./src/app');
const { sequelize } = require('./src/models/relaciones.js');

const PORT = process.env.PORT || 3000;

let dbInitialized = false;

async function initDatabase() {
  if (dbInitialized) return;
  try {
    await sequelize.authenticate();
    // En desarrollo o primera carga, sincroniza modelos sin borrar datos existentes
    if (process.env.DB_SYNC === 'true') {
      await sequelize.sync({ alter: true });
    }
    dbInitialized = true;
    console.log('Conexión a PostgreSQL (Neon) establecida correctamente.');
  } catch (error) {
    console.error('Error al conectar con la base de datos:', error);
    throw error;
  }
}

// En entorno local (no Vercel), levantamos el servidor HTTP tradicional
if (require.main === module) {
  initDatabase()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Servidor corriendo en http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('No se pudo iniciar el servidor:', err);
      process.exit(1);
    });
}

// Exportar handler para Vercel Serverless
module.exports = async (req, res) => {
  await initDatabase();
  return app(req, res);
};
