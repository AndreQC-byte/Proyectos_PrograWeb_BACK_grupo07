const catalogoRepo = require('../repositories/CatalogoRepository');

const PRIORIDADES_VALIDAS = ['Baja', 'Media', 'Alta', 'Crítica'];

// ==================== CATEGORÍAS ====================

const listarCategorias = async (req, res, next) => {
  try {
    const soloActivas = req.query.activo === 'true';
    const categorias = await catalogoRepo.listarCategorias(soloActivas);
    res.json({ ok: true, data: categorias });
  } catch (error) {
    next(error);
  }
};

const crearCategoria = async (req, res, next) => {
  try {
    const { nombre, descripcion, activo } = req.body;
    if (!nombre || !nombre.trim()) {
      return res.status(400).json({ ok: false, message: 'El nombre de la categoría es obligatorio.' });
    }

    const existente = await catalogoRepo.buscarCategoriaPorNombre(nombre.trim());
    if (existente) {
      return res.status(409).json({ ok: false, message: 'Ya existe una categoría con ese nombre.' });
    }

    const nueva = await catalogoRepo.crearCategoria({
      nombre: nombre.trim(),
      descripcion: descripcion ? descripcion.trim() : null,
      activo: activo !== undefined ? Boolean(activo) : true,
    });

    res.status(201).json({ ok: true, data: nueva });
  } catch (error) {
    next(error);
  }
};

const actualizarCategoria = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { nombre, descripcion, activo } = req.body;

    const categoria = await catalogoRepo.obtenerCategoriaPorId(id);
    if (!categoria) {
      return res.status(404).json({ ok: false, message: 'Categoría no encontrada.' });
    }

    if (activo === false && categoria.activo === true) {
      const ticketsActivos = await catalogoRepo.contarTicketsActivos({ categoriaId: id });
      if (ticketsActivos > 0) {
        return res.status(400).json({
          ok: false,
          message: `No se puede desactivar la categoría porque tiene ${ticketsActivos} ticket(s) activo(s).`,
        });
      }
    }

    if (nombre && nombre.trim() !== categoria.nombre) {
      const duplicada = await catalogoRepo.buscarCategoriaPorNombre(nombre.trim());
      if (duplicada) {
        return res.status(409).json({ ok: false, message: 'Ya existe otra categoría con ese nombre.' });
      }
    }

    const actualizada = await catalogoRepo.actualizarCategoria(id, {
      ...(nombre !== undefined && { nombre: nombre.trim() }),
      ...(descripcion !== undefined && { descripcion: descripcion ? descripcion.trim() : null }),
      ...(activo !== undefined && { activo: Boolean(activo) }),
    });

    res.json({ ok: true, data: actualizada });
  } catch (error) {
    next(error);
  }
};

const eliminarCategoria = async (req, res, next) => {
  try {
    const { id } = req.params;
    const categoria = await catalogoRepo.obtenerCategoriaPorId(id);
    if (!categoria) {
      return res.status(404).json({ ok: false, message: 'Categoría no encontrada.' });
    }

    const ticketsActivos = await catalogoRepo.contarTicketsActivos({ categoriaId: id });
    if (ticketsActivos > 0) {
      return res.status(400).json({
        ok: false,
        message: `No se puede eliminar la categoría porque tiene ${ticketsActivos} ticket(s) activo(s).`,
      });
    }

    await catalogoRepo.eliminarCategoria(id);
    res.json({ ok: true, message: 'Categoría eliminada correctamente.' });
  } catch (error) {
    next(error);
  }
};

// ==================== SUBCATEGORÍAS ====================

const listarSubcategorias = async (req, res, next) => {
  try {
    const filtro = {};
    if (req.query.categoriaId) filtro.categoriaId = req.query.categoriaId;
    if (req.query.activo !== undefined) filtro.activo = req.query.activo === 'true';

    const subcategorias = await catalogoRepo.listarSubcategorias(filtro);
    res.json({ ok: true, data: subcategorias });
  } catch (error) {
    next(error);
  }
};

const crearSubcategoria = async (req, res, next) => {
  try {
    const { categoriaId, nombre, descripcion, prioridadDefault, tiempoEsperadoHoras, activo } = req.body;

    if (!categoriaId || !nombre || !nombre.trim()) {
      return res.status(400).json({
        ok: false,
        message: 'categoriaId y nombre son obligatorios para crear una subcategoría.',
      });
    }

    const categoria = await catalogoRepo.obtenerCategoriaPorId(categoriaId);
    if (!categoria) {
      return res.status(404).json({ ok: false, message: 'La categoría padre no existe.' });
    }

    if (prioridadDefault && !PRIORIDADES_VALIDAS.includes(prioridadDefault)) {
      return res.status(400).json({
        ok: false,
        message: `prioridadDefault inválida. Valores permitidos: ${PRIORIDADES_VALIDAS.join(', ')}.`,
      });
    }

    if (tiempoEsperadoHoras !== undefined && Number(tiempoEsperadoHoras) <= 0) {
      return res.status(400).json({
        ok: false,
        message: 'tiempoEsperadoHoras debe ser mayor a 0.',
      });
    }

    const nueva = await catalogoRepo.crearSubcategoria({
      categoriaId,
      nombre: nombre.trim(),
      descripcion: descripcion ? descripcion.trim() : null,
      prioridadDefault: prioridadDefault || 'Media',
      tiempoEsperadoHoras: tiempoEsperadoHoras ? Number(tiempoEsperadoHoras) : 24,
      activo: activo !== undefined ? Boolean(activo) : true,
    });

    res.status(201).json({ ok: true, data: nueva });
  } catch (error) {
    next(error);
  }
};

const actualizarSubcategoria = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { categoriaId, nombre, descripcion, prioridadDefault, tiempoEsperadoHoras, activo } = req.body;

    const subcategoria = await catalogoRepo.obtenerSubcategoriaPorId(id);
    if (!subcategoria) {
      return res.status(404).json({ ok: false, message: 'Subcategoría no encontrada.' });
    }

    if (activo === false && subcategoria.activo === true) {
      const ticketsActivos = await catalogoRepo.contarTicketsActivos({ subcategoriaId: id });
      if (ticketsActivos > 0) {
        return res.status(400).json({
          ok: false,
          message: `No se puede desactivar la subcategoría porque tiene ${ticketsActivos} ticket(s) activo(s).`,
        });
      }
    }

    if (prioridadDefault && !PRIORIDADES_VALIDAS.includes(prioridadDefault)) {
      return res.status(400).json({
        ok: false,
        message: `prioridadDefault inválida. Valores permitidos: ${PRIORIDADES_VALIDAS.join(', ')}.`,
      });
    }

    if (tiempoEsperadoHoras !== undefined && Number(tiempoEsperadoHoras) <= 0) {
      return res.status(400).json({
        ok: false,
        message: 'tiempoEsperadoHoras debe ser mayor a 0.',
      });
    }

    const actualizada = await catalogoRepo.actualizarSubcategoria(id, {
      ...(categoriaId !== undefined && { categoriaId }),
      ...(nombre !== undefined && { nombre: nombre.trim() }),
      ...(descripcion !== undefined && { descripcion: descripcion ? descripcion.trim() : null }),
      ...(prioridadDefault !== undefined && { prioridadDefault }),
      ...(tiempoEsperadoHoras !== undefined && { tiempoEsperadoHoras: Number(tiempoEsperadoHoras) }),
      ...(activo !== undefined && { activo: Boolean(activo) }),
    });

    res.json({ ok: true, data: actualizada });
  } catch (error) {
    next(error);
  }
};

const eliminarSubcategoria = async (req, res, next) => {
  try {
    const { id } = req.params;
    const subcategoria = await catalogoRepo.obtenerSubcategoriaPorId(id);
    if (!subcategoria) {
      return res.status(404).json({ ok: false, message: 'Subcategoría no encontrada.' });
    }

    const ticketsActivos = await catalogoRepo.contarTicketsActivos({ subcategoriaId: id });
    if (ticketsActivos > 0) {
      return res.status(400).json({
        ok: false,
        message: `No se puede eliminar la subcategoría porque tiene ${ticketsActivos} ticket(s) activo(s).`,
      });
    }

    await catalogoRepo.eliminarSubcategoria(id);
    res.json({ ok: true, message: 'Subcategoría eliminada correctamente.' });
  } catch (error) {
    next(error);
  }
};

// ==================== AMBIENTES ====================

const listarAmbientes = async (req, res, next) => {
  try {
    const filtro = {};
    if (req.query.sede) filtro.sede = req.query.sede;
    if (req.query.activo !== undefined) filtro.activo = req.query.activo === 'true';

    const ambientes = await catalogoRepo.listarAmbientes(filtro);
    res.json({ ok: true, data: ambientes });
  } catch (error) {
    next(error);
  }
};

const crearAmbiente = async (req, res, next) => {
  try {
    const { codigo, sede, pabellon, nombre, piso, activo } = req.body;

    if (!codigo || !codigo.trim() || !sede || !sede.trim() || !pabellon || !pabellon.trim() || !nombre || !nombre.trim()) {
      return res.status(400).json({
        ok: false,
        message: 'Los campos codigo, sede, pabellon y nombre son obligatorios.',
      });
    }

    const existente = await catalogoRepo.buscarAmbientePorCodigo(codigo.trim().toUpperCase());
    if (existente) {
      return res.status(409).json({ ok: false, message: 'Ya existe un ambiente con ese código.' });
    }

    const nuevo = await catalogoRepo.crearAmbiente({
      codigo: codigo.trim().toUpperCase(),
      sede: sede.trim(),
      pabellon: pabellon.trim(),
      nombre: nombre.trim(),
      piso: piso ? piso.trim() : null,
      activo: activo !== undefined ? Boolean(activo) : true,
    });

    res.status(201).json({ ok: true, data: nuevo });
  } catch (error) {
    next(error);
  }
};

const actualizarAmbiente = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { codigo, sede, pabellon, nombre, piso, activo } = req.body;

    const ambiente = await catalogoRepo.obtenerAmbientePorId(id);
    if (!ambiente) {
      return res.status(404).json({ ok: false, message: 'Ambiente no encontrado.' });
    }

    if (codigo && codigo.trim().toUpperCase() !== ambiente.codigo) {
      const duplicado = await catalogoRepo.buscarAmbientePorCodigo(codigo.trim().toUpperCase());
      if (duplicado) {
        return res.status(409).json({ ok: false, message: 'Ya existe otro ambiente con ese código.' });
      }
    }

    const actualizado = await catalogoRepo.actualizarAmbiente(id, {
      ...(codigo !== undefined && { codigo: codigo.trim().toUpperCase() }),
      ...(sede !== undefined && { sede: sede.trim() }),
      ...(pabellon !== undefined && { pabellon: pabellon.trim() }),
      ...(nombre !== undefined && { nombre: nombre.trim() }),
      ...(piso !== undefined && { piso: piso ? piso.trim() : null }),
      ...(activo !== undefined && { activo: Boolean(activo) }),
    });

    res.json({ ok: true, data: actualizado });
  } catch (error) {
    next(error);
  }
};

const eliminarAmbiente = async (req, res, next) => {
  try {
    const { id } = req.params;
    const eliminado = await catalogoRepo.eliminarAmbiente(id);
    if (!eliminado) {
      return res.status(404).json({ ok: false, message: 'Ambiente no encontrado.' });
    }
    res.json({ ok: true, message: 'Ambiente eliminado correctamente.' });
  } catch (error) {
    next(error);
  }
};

// ==================== TÉCNICOS - CATEGORÍAS ====================

const listarTecnicosCategorias = async (req, res, next) => {
  try {
    const filtro = {};
    if (req.query.tecnicoId) filtro.tecnicoId = req.query.tecnicoId;
    if (req.query.categoriaId) filtro.categoriaId = req.query.categoriaId;

    const asignaciones = await catalogoRepo.listarTecnicosCategorias(filtro);
    res.json({ ok: true, data: asignaciones });
  } catch (error) {
    next(error);
  }
};

const asignarTecnicoCategoria = async (req, res, next) => {
  try {
    const { tecnicoId, categoriaId } = req.body;
    if (!tecnicoId || !categoriaId) {
      return res.status(400).json({
        ok: false,
        message: 'tecnicoId y categoriaId son obligatorios.',
      });
    }

    const categoria = await catalogoRepo.obtenerCategoriaPorId(categoriaId);
    if (!categoria) {
      return res.status(404).json({ ok: false, message: 'Categoría no encontrada.' });
    }

    const asignacion = await catalogoRepo.asignarTecnicoCategoria(tecnicoId, categoriaId);
    res.status(201).json({ ok: true, data: asignacion });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listarCategorias,
  crearCategoria,
  actualizarCategoria,
  eliminarCategoria,
  listarSubcategorias,
  crearSubcategoria,
  actualizarSubcategoria,
  eliminarSubcategoria,
  listarAmbientes,
  crearAmbiente,
  actualizarAmbiente,
  eliminarAmbiente,
  listarTecnicosCategorias,
  asignarTecnicoCategoria,
};
