# REGLAS ESTRICTAS DEL BACKEND: MESA DE AYUDA DE SERVICIOS DEL CAMPUS (ULIMA)

Actúa como un desarrollador Senior experto en Node.js, Express y bases de datos relacionales con Sequelize. Todo el código que generes, modifiques o sugieras en este repositorio DEBE cumplir obligatoriamente con los siguientes lineamientos académicos y de rúbrica. Cualquier desviación invalidará la entrega.

---

## 1. TECNOLOGÍAS PERMITIDAS Y PROHIBICIONES (CRÍTICO)
- **Entorno y Framework:** Node.js con **Express** bajo arquitectura **API REST** estandarizada.
- **Persistencia y ORM:** Base de datos relacional desplegada en la nube utilizando exclusivamente **Sequelize** (modelos, tipos de datos y asociaciones `hasMany`, `belongsTo`, `belongsToMany`).
- **Configuración:** Uso obligatorio de variables de entorno (`dotenv` / `.env`) para credenciales, cadenas de conexión, puertos y secretos JWT.
- **PROHIBIDO TERMINANTEMENTE:**
  - NO usar NestJS, Fastify, AdonisJS ni frameworks que oculten la construcción manual de capas.
  - NO usar Prisma, TypeORM, Mongoose ni consultas SQL crudas (`sequelize.query`) salvo casos extremos justificados; usa los métodos nativos de Sequelize a través del repositorio.
  - NO usar Firebase, Supabase Auth/DB como sustituto del backend ni almacenamiento en memoria/archivos JSON estáticos (todo debe persistir en la base de datos real entre reinicios).
  - NO hardcodear cadenas de conexión, contraseñas ni claves en el código fuente.

---

## 2. ARQUITECTURA EN CAPAS Y PATRÓN REPOSITORY (RÚBRICA G2 Y G3)
Todo recurso del sistema debe respetar estrictamente la separación de responsabilidades en 4 capas. **NUNCA mezcles capas:**

```text
backend/
├── src/
│   ├── config/
│   │   └── database.js         # Instancia y conexión de Sequelize leyendo .env
│   ├── models/                 # Modelos de Sequelize y archivo de asociaciones (relaciones.js)
│   ├── repositories/           # Patrón Repository (heredan de RepositoryBase.js)
│   │   └── RepositoryBase.js   # Clase base con métodos CRUD genéricos (findAll, findById, create, update, delete)
│   ├── controllers/            # Controladores HTTP (validan req, llaman al repositorio, devuelven res)
│   ├── routes/                 # Definición de endpoints REST por recurso (/api/...)
│   ├── middlewares/            # Autenticación JWT, control de roles (RBAC) y manejo global de errores
│   └── app.js                  # Configuración de Express (CORS, express.json(), montaje de rutas)
├── server.js                   # Punto de entrada que autentica Sequelize y levanta el servidor
├── .env                        # Variables de entorno (NO subir a GitHub)
├── .gitignore                  # Debe incluir node_modules/ y .env
├── GEMINI.md                   # Este archivo de reglas
└── package.json