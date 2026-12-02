import { useEffect, useMemo, useState } from 'react';
import { api, setToken } from './api.js';

const CLAVE_SESION = 'eventos_mariscalinos_sesion';
const ROLES_ADMIN = ['administrador', 'docente'];

function cargarSesion() {
  try {
    const raw = localStorage.getItem(CLAVE_SESION);
    if (!raw) return null;
    const sesion = JSON.parse(raw);
    setToken(sesion.token);
    return sesion;
  } catch {
    return null;
  }
}

function formatoFecha(valor) {
  if (!valor) return '—';
  return new Date(valor).toLocaleString('es-PE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function formatoFechaCorta(valor) {
  if (!valor) return '—';
  return new Date(valor).toLocaleDateString('es-PE', {
    day: 'numeric',
    month: 'short',
  });
}

function formatoInput(valor) {
  if (!valor) return '';
  const d = new Date(valor);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function estiloCategoria(nombre = '') {
  const map = {
    Cultura: 'art-culture',
    Deporte: 'art-sport',
    Arte: 'art-culture',
    Ciencia: 'art-science',
    Académico: 'art-academic',
  };
  return map[nombre] || 'art-culture';
}

function Campo({ label, children }) {
  return (
    <label className="campo" style={{ display: 'grid', gap: '5px', marginBottom: '12px' }}>
      <span style={{ fontSize: '13px', fontWeight: '700' }}>{label}</span>
      {children}
    </label>
  );
}

function Modal({ title, onClose, children, actions }) {
  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="modalback" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="modal" role="dialog" aria-modal="true">
        <div className="modalhead">
          <h2>{title}</h2>
          <button className="xbtn" onClick={onClose} aria-label="Cerrar">×</button>
        </div>
        <div className="modalbody">{children}</div>
        {actions && <div className="modalfoot">{actions}</div>}
      </section>
    </div>
  );
}

export default function App() {
  const [sesion, setSesion] = useState(() => cargarSesion());
  const [vista, setVista] = useState('catalogo'); // 'catalogo' | 'admin' | 'login' | 'registro'
  const [eventos, setEventos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [misInscripciones, setMisInscripciones] = useState([]);
  const [notificaciones, setNotificaciones] = useState([]);
  const [cargandoEventos, setCargandoEventos] = useState(true);
  const [toastMsg, setToastMsg] = useState('');

  // Modales
  const [modalEvento, setModalEvento] = useState(null);
  const [modalEventoError, setModalEventoError] = useState(null);
  const [modalMisInscripciones, setModalMisInscripciones] = useState(false);
  const [modalNotificaciones, setModalNotificaciones] = useState(false);
  const [modalConstancia, setModalConstancia] = useState(null);
  const [modalInscritos, setModalInscritos] = useState(null);
  const [cargandoInscritos, setCargandoInscritos] = useState(false);
  const [aficheFile, setAficheFile] = useState(null);
  const [afichePreview, setAfichePreview] = useState('');
  const [aficheError, setAficheError] = useState('');
  const [menuPerfilAbierto, setMenuPerfilAbierto] = useState(false);
  const [tabInscripciones, setTabInscripciones] = useState('all'); // 'all' | 'confirmada' | 'cancelada'

  // Filtros del catálogo
  const [busqueda, setBusqueda] = useState('');
  const [catFiltro, setCatFiltro] = useState('all');
  const [fechaFiltro, setFechaFiltro] = useState('all');
  const [estadoFiltro, setEstadoFiltro] = useState('all');
  const [ordenFiltro, setOrdenFiltro] = useState('soon');

  // Formulario Admin
  const [editandoEvento, setEditandoEvento] = useState(null);
  const [formAdmin, setFormAdmin] = useState({
    titulo: '',
    descripcion: '',
    id_categoria: '',
    lugar: '',
    fecha_inicio: '',
    fecha_fin: '',
    fecha_limite_inscripcion: '',
    cupo_maximo: 50,
    es_abierto_otras_ie: false,
    es_destacado: false,
    estado: 'activo',
  });
  const [errorAdmin, setErrorAdmin] = useState('');

  const puedeAdministrar = useMemo(
    () => sesion && ROLES_ADMIN.includes(sesion.usuario.rol),
    [sesion],
  );

  const notificacionesNoLeidas = useMemo(
    () => notificaciones.filter((n) => !n.leida).length,
    [notificaciones],
  );

  // Estados para Login y Registro asistidos
  const [loginCorreo, setLoginCorreo] = useState('');
  const [loginContrasena, setLoginContrasena] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginCargando, setLoginCargando] = useState(false);

  const [regCorreo, setRegCorreo] = useState('');
  const [regError, setRegError] = useState('');
  const [regCargando, setRegCargando] = useState(false);

  const esCorreoInstitucional = useMemo(
    () => regCorreo.trim().toLowerCase().endsWith('@mariscal.edu.pe'),
    [regCorreo],
  );

  const eventosAbiertos = useMemo(
    () => eventos.filter((e) => e.es_abierto_otras_ie && e.estado === 'activo'),
    [eventos],
  );

  function mostrarToast(msg) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3500);
  }

  // Carga de datos
  async function cargarDatos() {
    setCargandoEventos(true);
    try {
      const dataEv = await api('/eventos');
      setEventos(dataEv.eventos || []);
    } catch (err) {
      console.error(err);
    } finally {
      setCargandoEventos(false);
    }

    try {
      const dataCat = await api('/categorias');
      setCategorias(dataCat.categorias || []);
    } catch (err) {
      console.error('Error al cargar categorías:', err);
    }
  }

  async function cargarUsuarioDatos() {
    if (!sesion) {
      setMisInscripciones([]);
      setNotificaciones([]);
      return;
    }
    try {
      const dataInsc = await api('/mis-inscripciones');
      setMisInscripciones(dataInsc.inscripciones || []);
    } catch {}

    try {
      const dataNotif = await api('/notificaciones');
      setNotificaciones(dataNotif.notificaciones || []);
    } catch {}
  }

  useEffect(() => {
    cargarDatos();
  }, []);

  // Recargar categorías si se abre la vista admin y están vacías (p.ej. si fallaron al inicio)
  useEffect(() => {
    if (vista === 'admin' && categorias.length === 0) {
      api('/categorias')
        .then((data) => setCategorias(data.categorias || []))
        .catch((err) => console.error('Error al recargar categorías:', err));
    }
  }, [vista]);

  useEffect(() => {
    cargarUsuarioDatos();
  }, [sesion]);

  function iniciarSesion(data) {
    const nueva = { usuario: data.usuario, token: data.token };
    localStorage.setItem(CLAVE_SESION, JSON.stringify(nueva));
    setToken(data.token);
    setSesion(nueva);
    setVista('catalogo');
    mostrarToast(`¡Bienvenido/a, ${data.usuario.nombres}!`);
  }

  function salir() {
    localStorage.removeItem(CLAVE_SESION);
    setToken(null);
    setSesion(null);
    setMenuPerfilAbierto(false);
    setVista('catalogo');
    mostrarToast('Sesión finalizada.');
  }

  // Inscripción y Cancelación
  async function inscribirse(evento) {
    if (!sesion) {
      setModalEvento(null);
      setModalEventoError(null);
      setVista('login');
      mostrarToast('Inicia sesión para inscribirte.');
      return;
    }

    try {
      setModalEventoError(null);
      const res = await api(`/eventos/${evento.id_evento}/inscripciones`, { method: 'POST' });
      mostrarToast(`¡Inscripción confirmada para "${evento.titulo}"!`);
      await cargarDatos();
      await cargarUsuarioDatos();
      if (res.constancia) {
        setModalConstancia({
          ...res.constancia,
          nombres: sesion.usuario.nombres,
          apellidos: sesion.usuario.apellidos,
          evento: evento.titulo,
          lugar: evento.lugar,
          fecha_inicio: evento.fecha_inicio,
          categoria: evento.categoria,
        });
      }
      setModalEvento(null);
      setModalEventoError(null);
    } catch (err) {
      const msg = err.message || 'Error al inscribirse';
      setModalEventoError(msg);
      mostrarToast(msg);
      await cargarDatos();
    }
  }

  async function cancelarInscripcion(idInscripcion, tituloEvento) {
    if (!confirm(`¿Deseas cancelar tu inscripción a "${tituloEvento}"?`)) return;
    try {
      setModalEventoError(null);
      await api(`/inscripciones/${idInscripcion}`, { method: 'DELETE' });
      mostrarToast('Inscripción cancelada. El cupo ha sido liberado.');
      await cargarDatos();
      await cargarUsuarioDatos();
      setModalEvento(null);
      setModalEventoError(null);
    } catch (err) {
      const msg = err.message || 'Error al cancelar inscripción';
      setModalEventoError(msg);
      mostrarToast(msg);
      await cargarDatos();
    }
  }

  async function verConstancia(idInscripcion) {
    try {
      const res = await api(`/inscripciones/${idInscripcion}/constancia`);
      setModalConstancia(res.constancia);
    } catch (err) {
      mostrarToast(err.message || 'No se pudo obtener la constancia');
    }
  }

  async function marcarNotificacionesLeidas() {
    try {
      await api('/notificaciones/leer-todas', { method: 'PATCH' });
      setNotificaciones((prev) => prev.map((n) => ({ ...n, leida: true })));
    } catch {}
  }

  function handleSeleccionarAfiche(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setAficheError('');

    const nombre = file.name.toLowerCase();
    const extValida = nombre.endsWith('.jpg') || nombre.endsWith('.jpeg') || nombre.endsWith('.png') || nombre.endsWith('.webp');
    if (!extValida) {
      setAficheError('Formato no permitido. Solo se aceptan imágenes JPG, PNG o WebP.');
      e.target.value = '';
      return;
    }

    const maxBytes = 5 * 1024 * 1024;
    if (file.size > maxBytes) {
      setAficheError('La imagen excede el tamaño máximo permitido de 5 MB.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setAfichePreview(reader.result);
      setAficheFile({
        dataUri: reader.result,
        nombre: file.name,
      });
    };
    reader.readAsDataURL(file);
  }

  function limpiarAfiche() {
    setAficheFile(null);
    setAfichePreview('');
    setAficheError('');
  }

  // RF-012: Descarga autenticada de asistencia en CSV mediante Blob
  async function descargarAsistenciaCsv(ev) {
    try {
      mostrarToast('Generando archivo CSV…');
      const BASE = import.meta.env.VITE_API_URL ?? '/api';
      const res = await fetch(`${BASE}/eventos/${ev.id_evento}/exportar-asistencia`, {
        headers: {
          Authorization: `Bearer ${sesion?.token}`,
        },
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error ?? `Error ${res.status}`);
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const fechaHoy = new Date().toISOString().slice(0, 10);
      const nombreArchivo = `asistencia-evento-${ev.id_evento}-${fechaHoy}.csv`;

      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = nombreArchivo;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      window.URL.revokeObjectURL(url);

      mostrarToast(`Asistencia descargada: ${nombreArchivo}`);
    } catch (err) {
      mostrarToast(err.message || 'Error al descargar el archivo CSV');
    }
  }

  async function abrirModalInscritos(ev) {
    setCargandoInscritos(true);
    setModalInscritos({ evento: ev, inscritos: [], total: 0 });
    try {
      const res = await api(`/eventos/${ev.id_evento}/inscritos`);
      setModalInscritos({
        evento: ev,
        inscritos: res.inscritos || [],
        total: res.total || 0,
      });
    } catch (err) {
      mostrarToast(err.message || 'Error al cargar la nómina de inscritos');
      setModalInscritos(null);
    } finally {
      setCargandoInscritos(false);
    }
  }

  // Guardar / Eliminar Evento (Admin)
  async function guardarEventoAdmin(e) {
    e.preventDefault();
    setErrorAdmin('');

    if (new Date(formAdmin.fecha_limite_inscripcion) > new Date(formAdmin.fecha_inicio)) {
      setErrorAdmin('La fecha límite de inscripción debe ser igual o anterior a la fecha de inicio del evento.');
      return;
    }

    try {
      let idEventoGuardado = null;
      if (editandoEvento) {
        await api(`/eventos/${editandoEvento.id_evento}`, {
          method: 'PUT',
          body: JSON.stringify(formAdmin),
        });
        idEventoGuardado = editandoEvento.id_evento;
        mostrarToast('Evento actualizado correctamente.');
      } else {
        const res = await api('/eventos', {
          method: 'POST',
          body: JSON.stringify(formAdmin),
        });
        idEventoGuardado = res.evento.id_evento;
        mostrarToast('Evento publicado con éxito.');
      }

      // Si se adjuntó un nuevo afiche, subirlo
      if (aficheFile && idEventoGuardado) {
        try {
          await api(`/eventos/${idEventoGuardado}/imagen`, {
            method: 'POST',
            body: JSON.stringify({
              imagen: aficheFile.dataUri,
              nombre_archivo: aficheFile.nombre,
            }),
          });
        } catch (uploadErr) {
          mostrarToast(`Evento guardado, pero ocurrió un aviso con el afiche: ${uploadErr.message}`);
        }
      }

      limpiarAfiche();
      setEditandoEvento(null);
      setFormAdmin({
        titulo: '',
        descripcion: '',
        id_categoria: '',
        lugar: '',
        fecha_inicio: '',
        fecha_fin: '',
        fecha_limite_inscripcion: '',
        cupo_maximo: 50,
        es_abierto_otras_ie: false,
        es_destacado: false,
        estado: 'activo',
      });
      await cargarDatos();
      setVista('catalogo');
    } catch (err) {
      setErrorAdmin(err.message || 'Error al guardar el evento');
    }
  }

  async function eliminarEventoAdmin(idEvento, titulo) {
    if (!confirm(`¿Eliminar definitivamente el evento "${titulo}"?`)) return;
    try {
      await api(`/eventos/${idEvento}`, { method: 'DELETE' });
      mostrarToast('Evento eliminado del catálogo.');
      await cargarDatos();
    } catch (err) {
      mostrarToast(err.message || 'Error al eliminar el evento');
    }
  }

  // Filtrado de eventos
  const eventosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    const hoy = new Date();

    return eventos
      .filter((ev) => {
        // Búsqueda
        const matchQ =
          !q ||
          ev.titulo.toLowerCase().includes(q) ||
          ev.descripcion.toLowerCase().includes(q) ||
          ev.lugar.toLowerCase().includes(q) ||
          (ev.categoria && ev.categoria.toLowerCase().includes(q));

        // Categoría
        const matchCat = catFiltro === 'all' || ev.categoria === catFiltro;

        // Fecha
        const d = new Date(ev.fecha_inicio);
        const matchDate =
          fechaFiltro === 'all' ||
          (fechaFiltro === 'month' &&
            d.getMonth() === hoy.getMonth() &&
            d.getFullYear() === hoy.getFullYear()) ||
          (fechaFiltro === 'next' &&
            d.getMonth() === (hoy.getMonth() + 1) % 12);

        // Estado
        const esPasado =
          (ev.fecha_fin && new Date(ev.fecha_fin) < hoy) ||
          (!ev.fecha_fin && new Date(ev.fecha_inicio) < hoy) ||
          ev.estado === 'finalizado';
        const libre = ev.cupos_disponibles > 0 && ev.inscripcion_abierta;
        const matchEstado =
          estadoFiltro === 'all' ||
          (estadoFiltro === 'open' && libre) ||
          (estadoFiltro === 'full' && ev.cupos_disponibles <= 0) ||
          (estadoFiltro === 'past' && esPasado);

        return matchQ && matchCat && matchDate && matchEstado;
      })
      .sort((a, b) => {
        if (ordenFiltro === 'popular') {
          return (b.cupos_ocupados || 0) - (a.cupos_ocupados || 0);
        }
        if (estadoFiltro === 'past') {
          return new Date(b.fecha_inicio) - new Date(a.fecha_inicio);
        }
        return new Date(a.fecha_inicio) - new Date(b.fecha_inicio);
      });
  }, [eventos, busqueda, catFiltro, fechaFiltro, estadoFiltro, ordenFiltro]);

  // Estadísticas para el Hero
  const stats = useMemo(() => {
    const ahora = new Date();
    const proximos = eventos.filter((e) => new Date(e.fecha_inicio) >= ahora);
    const cuposTotal = proximos.reduce((acc, e) => acc + Math.max(0, e.cupos_disponibles || 0), 0);
    const misActivas = misInscripciones.filter((i) => i.estado === 'confirmada').length;
    return { proximos: proximos.length, cuposTotal, misActivas };
  }, [eventos, misInscripciones]);

  return (
    <div className="app">
      {/* Toast Notification */}
      {toastMsg && <div className="toast">{toastMsg}</div>}

      {/* Topbar */}
      <header className="shell topbar">
        <div className="brand" onClick={() => setVista('catalogo')}>
          <span className="crest" aria-hidden="true">M</span>
          <span className="brandname">
            Mariscalinos
            <small>Comunidad · Colegio MC</small>
          </span>
        </div>

        <nav className="nav">
          <button className={vista === 'catalogo' ? 'active' : ''} onClick={() => setVista('catalogo')}>
            Inicio & Catálogo
          </button>
          {sesion && (
            <button onClick={() => setModalMisInscripciones(true)}>
              Mis inscripciones ({stats.misActivas})
            </button>
          )}
          {puedeAdministrar && (
            <button className={vista === 'admin' ? 'active' : ''} onClick={() => setVista('admin')}>
              Administración
            </button>
          )}
        </nav>

        <div className="rightbar">
          {sesion && (
            <button
              className="iconbtn"
              onClick={() => {
                setModalNotificaciones(true);
                marcarNotificacionesLeidas();
              }}
              title="Notificaciones"
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
              </svg>
              {notificacionesNoLeidas > 0 && <i className="dot" />}
            </button>
          )}

          {sesion ? (
            <button
              className="profilebtn"
              onClick={() => setMenuPerfilAbierto(!menuPerfilAbierto)}
              style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              <span className="avatar">
                {sesion.usuario.nombres?.[0] || 'U'}
                {sesion.usuario.apellidos?.[0] || ''}
              </span>
              <span className="pname" style={{ textAlign: 'left', lineHeight: '1.2' }}>
                <span style={{ fontWeight: '700', fontSize: '13px' }}>{sesion.usuario.nombres}</span>
                <small style={{
                  display: 'block',
                  fontSize: '11px',
                  fontWeight: '600',
                  color: sesion.usuario.rol === 'administrador' ? '#b91c1c' : sesion.usuario.rol === 'docente' ? '#1d4ed8' : '#047857'
                }}>
                  {sesion.usuario.rol === 'administrador' ? '🛡️ Admin' : sesion.usuario.rol === 'docente' ? '👨‍🏫 Docente' : '🎓 Estudiante'}
                </small>
              </span>
              <span aria-hidden="true" style={{ fontSize: '12px' }}>⌄</span>
            </button>
          ) : (
            <button className="btn btn-small btn-gold" onClick={() => setVista('login')}>
              Iniciar sesión
            </button>
          )}
        </div>
      </header>

      {/* Drawer Perfil */}
      {menuPerfilAbierto && sesion && (
        <div className="profilepanel" style={{ display: 'block' }}>
          <div className="profilehead">
            <span className="avatar">
              {sesion.usuario.nombres[0]}
              {sesion.usuario.apellidos[0]}
            </span>
            <div>
              <b>{sesion.usuario.nombres} {sesion.usuario.apellidos}</b>
              <small>{sesion.usuario.rol} · {sesion.usuario.correo}</small>
            </div>
          </div>
          <div className="panelitem">🏫 Colegio Mariscal Cáceres</div>
          {sesion.usuario.grado_seccion && (
            <div className="panelitem">📚 {sesion.usuario.grado_seccion}</div>
          )}
          <div style={{ marginTop: '12px' }}>
            <button className="btn btn-outline btn-small" style={{ width: '100%' }} onClick={salir}>
              Cerrar sesión
            </button>
          </div>
        </div>
      )}

      {/* Contenido Principal */}
      <main className="shell">
        {/* Banner Hero en vista catálogo */}
        {vista === 'catalogo' && (
          <>
            <section className="hero">
              <div className="hero-copy">
                <div className="eyebrow">La vida del colegio, en un solo lugar</div>
                <h1>Lo que vivimos juntos, empieza aquí.</h1>
                <p>
                  Explora encuentros, talleres y actividades del Colegio Mariscal Cáceres.
                  Encuentra tu próximo plan y asegura tu cupo virtualmente.
                </p>
                <div className="hero-actions">
                  <a className="btn btn-gold" href="#catalogo">
                    Explorar eventos ↗
                  </a>
                  {sesion && (
                    <button className="btn btn-ghost" onClick={() => setModalMisInscripciones(true)}>
                      Mis inscripciones
                    </button>
                  )}
                </div>
              </div>

              <div className="hero-side">
                <div className="hero-art">
                  <span className="sun" />
                  <span className="mount" />
                  <span className="mount two" />
                  <div className="poster-copy">
                    <span>Agenda Escolar · 2026</span>
                    <b>Una comunidad que se encuentra.</b>
                    <small>Mariscal Cáceres</small>
                  </div>
                </div>
              </div>
            </section>

            {/* Barra rápida de administración */}
            {puedeAdministrar && (
              <div className="adminbar">
                <span>
                  <b>Modo Administrador Activo.</b> Tienes permisos para gestionar eventos escolares.
                </span>
                <button
                  className="btn btn-small btn-outline"
                  onClick={() => {
                    setEditandoEvento(null);
                    setVista('admin');
                  }}
                >
                  ＋ Crear nuevo evento
                </button>
              </div>
            )}

            {/* Estadísticas */}
            <section className="stats">
              <div className="stat">
                <span className="stat-icon">◷</span>
                <div>
                  <b>{stats.proximos}</b>
                  <span>próximos eventos</span>
                </div>
              </div>
              <div className="stat">
                <span className="stat-icon">✦</span>
                <div>
                  <b>{stats.cuposTotal.toLocaleString('es-PE')}</b>
                  <span>cupos disponibles</span>
                </div>
              </div>
              <div className="stat">
                <span className="stat-icon">✓</span>
                <div>
                  <b>{stats.misActivas}</b>
                  <span>mis inscripciones activas</span>
                </div>
              </div>
            </section>

            {/* Catálogo con Filtros */}
            <section className="section" id="catalogo">
              <div className="sectionhead">
                <div>
                  <h2>Encuentra tu próximo evento</h2>
                  <p>Planes para aprender, crear y compartir.</p>
                </div>
                {sesion && (
                  <button className="linkbtn" onClick={() => setModalMisInscripciones(true)}>
                    Ver mis inscripciones →
                  </button>
                )}
              </div>

              {/* Filtros */}
              <div className="filters">
                <label className="field searchfield">
                  <span className="glass">🔍</span>
                  <input
                    type="search"
                    placeholder="Busca un evento por nombre o lugar…"
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                  />
                </label>

                <div className="field">
                  <select value={fechaFiltro} onChange={(e) => setFechaFiltro(e.target.value)}>
                    <option value="all">Cualquier fecha</option>
                    <option value="month">Este mes</option>
                    <option value="next">Próximo mes</option>
                  </select>
                </div>

                <div className="field">
                  <select value={estadoFiltro} onChange={(e) => setEstadoFiltro(e.target.value)}>
                    <option value="all">Todos los estados</option>
                    <option value="open">Inscripción abierta</option>
                    <option value="full">Cupos agotados</option>
                    <option value="past">🏛️ Historial / Eventos pasados</option>
                  </select>
                </div>

                <div className="field">
                  <select value={ordenFiltro} onChange={(e) => setOrdenFiltro(e.target.value)}>
                    <option value="soon">Más próximos</option>
                    <option value="popular">Más populares</option>
                  </select>
                </div>
              </div>

              {/* Categorías (Chips) */}
              <div className="chips">
                <button
                  className={`chip ${catFiltro === 'all' ? 'active' : ''}`}
                  onClick={() => setCatFiltro('all')}
                >
                  Todos
                </button>
                {categorias.map((c) => (
                  <button
                    key={c.id_categoria}
                    className={`chip ${catFiltro === c.nombre ? 'active' : ''}`}
                    onClick={() => setCatFiltro(c.nombre)}
                  >
                    {c.nombre}
                  </button>
                ))}
              </div>

              {/* Grilla de Eventos */}
              {cargandoEventos ? (
                <div className="empty"><h3>Cargando eventos…</h3></div>
              ) : !eventosFiltrados.length ? (
                <div className="empty">
                  <h3>No encontramos eventos</h3>
                  <p>Prueba otra búsqueda o cambia los filtros seleccionados.</p>
                </div>
              ) : (
                <div className="eventgrid">
                  {eventosFiltrados.map((ev) => {
                    const inscrita = misInscripciones.find(
                      (i) => i.id_evento === ev.id_evento && i.estado === 'confirmada',
                    );
                    const disponible = ev.cupos_disponibles > 0;
                    const porcentaje = Math.min(
                      100,
                      Math.round(((ev.cupos_ocupados || 0) / ev.cupo_maximo) * 100),
                    );

                    return (
                      <article className="eventcard" key={ev.id_evento}>
                        {ev.url_imagen ? (
                          <div className="eventart" style={{ position: 'relative', overflow: 'hidden', padding: 0 }}>
                            <img
                              src={ev.url_imagen}
                              alt={ev.titulo}
                              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                            />
                            <span className={`badge ${ev.es_destacado ? 'featured' : 'neutral'}`} style={{ position: 'absolute', top: '12px', left: '12px', zIndex: 2 }}>
                              {ev.es_destacado ? '✦ Destacado' : ev.es_abierto_otras_ie ? 'Abierto a otras IE' : 'Mariscalinos'}
                            </span>
                          </div>
                        ) : (
                          <div className={`eventart ${estiloCategoria(ev.categoria)}`}>
                            <span className={`badge ${ev.es_destacado ? 'featured' : 'neutral'}`}>
                              {ev.es_destacado ? '✦ Destacado' : ev.es_abierto_otras_ie ? 'Abierto a otras IE' : 'Mariscalinos'}
                            </span>
                            <span className="art-label">{ev.titulo.split(':')[0]}</span>
                          </div>
                        )}

                        <div className="cardbody">
                          <div className="cardtop">
                            <span className="category">{ev.categoria}</span>
                            <span
                              className={`badge ${
                                inscrita
                                  ? 'open'
                                  : ev.inscripcion_abierta
                                  ? 'open'
                                  : !disponible
                                  ? 'closed'
                                  : 'neutral'
                              }`}
                            >
                              {inscrita
                                ? '✓ Inscrito'
                                : ev.inscripcion_abierta
                                ? 'Inscripción abierta'
                                : !disponible
                                ? 'Cupos agotados'
                                : 'Inscripción cerrada'}
                            </span>
                          </div>

                          <h3>{ev.titulo}</h3>
                          <p className="eventdesc">{ev.descripcion}</p>

                          <div className="meta">
                            <div>
                              <span>📅 {formatoFecha(ev.fecha_inicio)}</span>
                            </div>
                            <div>
                              <span>📍 {ev.lugar}</span>
                            </div>
                            <div>
                              <span>⏳ Límite: {formatoFecha(ev.fecha_limite_inscripcion)}</span>
                            </div>
                          </div>

                          <div className="capacity">
                            <div className="capacityrow">
                              <span>{ev.cupos_disponibles} cupos disponibles</span>
                              <span>{ev.cupos_ocupados}/{ev.cupo_maximo} inscritos</span>
                            </div>
                            <div className="bar">
                              <i style={{ width: `${porcentaje}%` }} />
                            </div>
                          </div>

                          <div className="cardactions">
                            <button
                              className="btn btn-outline btn-small"
                              onClick={() => {
                                setModalEvento(ev);
                                setModalEventoError(null);
                              }}
                            >
                              Ver detalles
                            </button>

                            {inscrita ? (
                              <>
                                <button
                                  className="btn btn-outline btn-small"
                                  style={{ color: '#b42318' }}
                                  onClick={() => cancelarInscripcion(inscrita.id_inscripcion, ev.titulo)}
                                >
                                  Cancelar inscripción
                                </button>
                                <button
                                  className="btn btn-light btn-small"
                                  onClick={() => verConstancia(inscrita.id_inscripcion)}
                                >
                                  Constancia
                                </button>
                              </>
                            ) : (!sesion || sesion.usuario?.rol === 'estudiante') ? (
                              ev.inscripcion_abierta ? (
                                <button
                                  className="btn btn-gold btn-small"
                                  onClick={() => inscribirse(ev)}
                                >
                                  Inscribirme
                                </button>
                              ) : (
                                <button className="btn btn-outline btn-small" disabled>
                                  {!disponible ? 'Sin cupos' : 'Inscripción cerrada'}
                                </button>
                              )
                            ) : null}

                            {puedeAdministrar && (
                              <button
                                className="btn btn-outline btn-small"
                                title="Editar evento"
                                onClick={() => {
                                  setEditandoEvento(ev);
                                  setFormAdmin({
                                    titulo: ev.titulo,
                                    descripcion: ev.descripcion,
                                    id_categoria: ev.id_categoria,
                                    lugar: ev.lugar,
                                    fecha_inicio: formatoInput(ev.fecha_inicio),
                                    fecha_fin: formatoInput(ev.fecha_fin),
                                    fecha_limite_inscripcion: formatoInput(ev.fecha_limite_inscripcion),
                                    cupo_maximo: ev.cupo_maximo,
                                    es_abierto_otras_ie: Boolean(ev.es_abierto_otras_ie),
                                    es_destacado: Boolean(ev.es_destacado),
                                    estado: ev.estado || 'activo',
                                  });
                                  setVista('admin');
                                }}
                              >
                                ✎
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {/* Vista Administración */}
        {vista === 'admin' && puedeAdministrar && (
          <section className="section">
            <div className="sectionhead">
              <div>
                <h2>{editandoEvento ? 'Editar Evento' : 'Crear Nuevo Evento'}</h2>
                <p>Publica y administra las actividades del Colegio Mariscal Cáceres.</p>
              </div>
              <button className="btn btn-outline btn-small" onClick={() => setVista('catalogo')}>
                ← Volver al catálogo
              </button>
            </div>

            <form onSubmit={guardarEventoAdmin} className="tarjeta formulario" style={{ maxWidth: '800px', margin: '0 auto 30px' }}>
              <div className="formgrid">
                <div className="full">
                  <Campo label="Título del Evento *">
                    <input
                      required
                      value={formAdmin.titulo}
                      onChange={(e) => setFormAdmin({ ...formAdmin, titulo: e.target.value })}
                      placeholder="Ej. Festival de Talentos Mariscalinos"
                    />
                  </Campo>
                </div>

                <div>
                  <Campo label="Categoría *">
                    {categorias.length > 0 ? (
                      <select
                        required
                        value={formAdmin.id_categoria}
                        onChange={(e) => setFormAdmin({ ...formAdmin, id_categoria: e.target.value })}
                      >
                        <option value="">Selecciona categoría</option>
                        {categorias.map((c) => (
                          <option key={c.id_categoria} value={c.id_categoria}>
                            {c.nombre}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <select
                          required
                          value={formAdmin.id_categoria}
                          onChange={(e) => setFormAdmin({ ...formAdmin, id_categoria: e.target.value })}
                          style={{ flex: 1 }}
                        >
                          <option value="">Cargando categorías…</option>
                          {[
                            { id_categoria: 1, nombre: 'Cultura' },
                            { id_categoria: 2, nombre: 'Deporte' },
                            { id_categoria: 3, nombre: 'Arte' },
                            { id_categoria: 4, nombre: 'Ciencia' },
                            { id_categoria: 5, nombre: 'Académico' },
                          ].map((c) => (
                            <option key={c.id_categoria} value={c.id_categoria}>
                              {c.nombre}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="btn btn-small btn-outline"
                          onClick={() =>
                            api('/categorias')
                              .then((d) => setCategorias(d.categorias || []))
                              .catch(() => {})
                          }
                          title="Reintentar cargar categorías"
                        >
                          ↺
                        </button>
                      </div>
                    )}
                  </Campo>
                </div>

                <div>
                  <Campo label="Lugar *">
                    <input
                      required
                      value={formAdmin.lugar}
                      onChange={(e) => setFormAdmin({ ...formAdmin, lugar: e.target.value })}
                      placeholder="Patio principal / Loza deportiva"
                    />
                  </Campo>
                </div>

                <div>
                  <Campo label="Fecha y Hora de Inicio *">
                    <input
                      required
                      type="datetime-local"
                      value={formAdmin.fecha_inicio}
                      onChange={(e) => setFormAdmin({ ...formAdmin, fecha_inicio: e.target.value })}
                    />
                  </Campo>
                </div>

                <div>
                  <Campo label="Fecha y Hora de Fin (Opcional)">
                    <input
                      type="datetime-local"
                      value={formAdmin.fecha_fin}
                      onChange={(e) => setFormAdmin({ ...formAdmin, fecha_fin: e.target.value })}
                    />
                  </Campo>
                </div>

                <div>
                  <Campo label="Fecha Límite de Inscripción *">
                    <input
                      required
                      type="datetime-local"
                      value={formAdmin.fecha_limite_inscripcion}
                      onChange={(e) => setFormAdmin({ ...formAdmin, fecha_limite_inscripcion: e.target.value })}
                    />
                  </Campo>
                </div>

                <div>
                  <Campo label="Cupo Máximo de Participantes *">
                    <input
                      required
                      type="number"
                      min="1"
                      value={formAdmin.cupo_maximo}
                      onChange={(e) => setFormAdmin({ ...formAdmin, cupo_maximo: Number(e.target.value) })}
                    />
                  </Campo>
                </div>

                <div className="full">
                  <Campo label="Descripción Detallada *">
                    <textarea
                      required
                      rows="3"
                      value={formAdmin.descripcion}
                      onChange={(e) => setFormAdmin({ ...formAdmin, descripcion: e.target.value })}
                      placeholder="Detalles del evento, requisitos y actividades..."
                    />
                  </Campo>
                </div>

                <div className="full" style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
                  <label className="check" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <input
                      type="checkbox"
                      checked={formAdmin.es_abierto_otras_ie}
                      onChange={(e) => setFormAdmin({ ...formAdmin, es_abierto_otras_ie: e.target.checked })}
                    />
                    Abierto a estudiantes de otras instituciones
                  </label>

                  <label className="check" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <input
                      type="checkbox"
                      checked={formAdmin.es_destacado}
                      onChange={(e) => setFormAdmin({ ...formAdmin, es_destacado: e.target.checked })}
                    />
                    Destacar en la portada principal
                  </label>
                </div>

                <div className="full">
                  <Campo label="Afiche o Imagen Promocional (JPG, PNG o WebP, hasta 5 MB)">
                    <input
                      type="file"
                      accept="image/png, image/jpeg, image/webp"
                      onChange={handleSeleccionarAfiche}
                      style={{ padding: '8px', border: '1px solid var(--border)', borderRadius: '8px', width: '100%', background: '#fff' }}
                    />
                  </Campo>
                  {aficheError && (
                    <p style={{ color: '#b42318', fontSize: '13px', margin: '4px 0 8px' }}>
                      ⚠️ {aficheError}
                    </p>
                  )}
                  {afichePreview && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginTop: '10px', padding: '10px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                      <img
                        src={afichePreview}
                        alt="Vista previa del afiche"
                        style={{ width: '120px', height: '80px', objectFit: 'cover', borderRadius: '6px' }}
                      />
                      <div>
                        <span style={{ fontSize: '13px', fontWeight: '600', display: 'block' }}>Vista previa del afiche</span>
                        <button
                          type="button"
                          className="btn btn-small btn-outline"
                          style={{ marginTop: '6px', color: '#b42318' }}
                          onClick={limpiarAfiche}
                        >
                          Quitar afiche
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {errorAdmin && <p className="error" style={{ color: '#b42318' }}>{errorAdmin}</p>}

              <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
                <button type="submit" className="btn btn-gold">
                  {editandoEvento ? 'Guardar Cambios' : 'Publicar Evento'}
                </button>
                {editandoEvento && (
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => {
                      setEditandoEvento(null);
                      limpiarAfiche();
                      setFormAdmin({
                        titulo: '',
                        descripcion: '',
                        id_categoria: '',
                        lugar: '',
                        fecha_inicio: '',
                        fecha_fin: '',
                        fecha_limite_inscripcion: '',
                        cupo_maximo: 50,
                        es_abierto_otras_ie: false,
                        es_destacado: false,
                        estado: 'activo',
                      });
                    }}
                  >
                    Cancelar edición
                  </button>
                )}
              </div>
            </form>

            <h3>Eventos en la plataforma ({eventos.length})</h3>
            <div className="tabla" style={{ display: 'grid', gap: '10px' }}>
              {eventos.map((ev) => (
                <div
                  key={ev.id_evento}
                  className="stat"
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px' }}
                >
                  <div>
                    <b style={{ fontSize: '16px' }}>{ev.titulo}</b>
                    <small style={{ color: 'var(--muted)', display: 'block' }}>
                      {ev.categoria} · {formatoFecha(ev.fecha_inicio)} · Cupos: {ev.cupos_ocupados}/{ev.cupo_maximo}
                    </small>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      className="btn btn-small btn-gold"
                      onClick={() => abrirModalInscritos(ev)}
                    >
                      👥 Ver Inscritos ({ev.cupos_ocupados})
                    </button>
                    {puedeAdministrar && (
                      <button
                        className="btn btn-small btn-outline"
                        title="Descargar lista de asistencia en formato CSV para Excel"
                        onClick={() => descargarAsistenciaCsv(ev)}
                      >
                        ⬇ CSV
                      </button>
                    )}
                    <button
                      className="btn btn-small btn-outline"
                      onClick={() => {
                        setEditandoEvento(ev);
                        setAfichePreview(ev.url_imagen || '');
                        setAficheFile(null);
                        setAficheError('');
                        setFormAdmin({
                          titulo: ev.titulo,
                          descripcion: ev.descripcion,
                          id_categoria: ev.id_categoria,
                          lugar: ev.lugar,
                          fecha_inicio: formatoInput(ev.fecha_inicio),
                          fecha_fin: formatoInput(ev.fecha_fin),
                          fecha_limite_inscripcion: formatoInput(ev.fecha_limite_inscripcion),
                          cupo_maximo: ev.cupo_maximo,
                          es_abierto_otras_ie: Boolean(ev.es_abierto_otras_ie),
                          es_destacado: Boolean(ev.es_destacado),
                          estado: ev.estado || 'activo',
                        });
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    >
                      Editar
                    </button>
                    <button
                      className="btn btn-small btn-outline"
                      style={{ color: '#b42318' }}
                      onClick={() => eliminarEventoAdmin(ev.id_evento, ev.titulo)}
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Vista Login */}
        {vista === 'login' && (
          <section className="section" style={{ maxWidth: '440px', margin: '40px auto' }}>
            <div className="tarjeta">
              <h2>Iniciar sesión</h2>
              <p style={{ color: 'var(--muted)', fontSize: '14px', marginBottom: '16px' }}>
                Accede con tu cuenta del Colegio Mariscal Cáceres o como alumno externo.
              </p>

              {loginError && (
                <div style={{
                  background: '#fef2f2',
                  border: '1px solid #f87171',
                  color: '#991b1b',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  marginBottom: '16px'
                }}>
                  ⚠️ {loginError}
                </div>
              )}

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setLoginError('');
                  setLoginCargando(true);
                  try {
                    const data = await api('/auth/login', {
                      method: 'POST',
                      body: JSON.stringify({
                        correo: loginCorreo.trim().toLowerCase(),
                        contrasena: loginContrasena,
                      }),
                    });
                    iniciarSesion(data);
                  } catch (err) {
                    const msg = err.message || 'Error de autenticación';
                    setLoginError(msg);
                    mostrarToast(msg);
                  } finally {
                    setLoginCargando(false);
                  }
                }}
              >
                <Campo label="Correo Electrónico">
                  <input
                    name="correo"
                    type="email"
                    value={loginCorreo}
                    onChange={(e) => { setLoginCorreo(e.target.value); setLoginError(''); }}
                    placeholder="estudiante@mariscal.edu.pe"
                    required
                  />
                </Campo>
                <Campo label="Contraseña">
                  <input
                    name="contrasena"
                    type="password"
                    value={loginContrasena}
                    onChange={(e) => { setLoginContrasena(e.target.value); setLoginError(''); }}
                    required
                  />
                </Campo>
                <button
                  className="btn btn-gold"
                  style={{ width: '100%', marginTop: '10px' }}
                  disabled={loginCargando}
                >
                  {loginCargando ? 'Ingresando…' : 'Ingresar a Mariscalinos'}
                </button>
              </form>

              {/* Botones de acceso rápido para pruebas asistidas */}
              <div style={{ marginTop: '20px', borderTop: '1px solid var(--line)', paddingTop: '14px' }}>
                <span style={{ fontSize: '12px', color: 'var(--muted)', display: 'block', marginBottom: '8px', fontWeight: '600' }}>
                  Cuentas de prueba rápida:
                </span>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-small btn-outline"
                    style={{ fontSize: '12px', padding: '4px 10px' }}
                    onClick={() => {
                      setLoginCorreo('estudiante@mariscal.edu.pe');
                      setLoginContrasena('Estudiante123!');
                      setLoginError('');
                    }}
                  >
                    🎓 Estudiante Demo
                  </button>
                  <button
                    type="button"
                    className="btn btn-small btn-outline"
                    style={{ fontSize: '12px', padding: '4px 10px' }}
                    onClick={() => {
                      setLoginCorreo('admin@mariscal.edu.pe');
                      setLoginContrasena('Admin123!');
                      setLoginError('');
                    }}
                  >
                    🛡️ Admin Demo
                  </button>
                  <button
                    type="button"
                    className="btn btn-small btn-outline"
                    style={{ fontSize: '12px', padding: '4px 10px' }}
                    onClick={() => {
                      setLoginCorreo('docente@mariscal.edu.pe');
                      setLoginContrasena('Docente123!');
                      setLoginError('');
                    }}
                  >
                    👨‍🏫 Docente Demo
                  </button>
                </div>
              </div>

              <div style={{ marginTop: '18px', textAlign: 'center', fontSize: '13px' }}>
                ¿No tienes cuenta?{' '}
                <button className="enlace" onClick={() => { setVista('registro'); setLoginError(''); }}>
                  Regístrate aquí
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Vista Registro */}
        {vista === 'registro' && (
          <section className="section" style={{ maxWidth: '520px', margin: '40px auto' }}>
            <div className="tarjeta">
              <h2>Registro de estudiante</h2>
              <p style={{ color: 'var(--muted)', fontSize: '14px', marginBottom: '16px' }}>
                Crea tu cuenta institucional o regístrate como alumno externo en eventos escolares abiertos.
              </p>

              {regError && (
                <div style={{
                  background: '#fef2f2',
                  border: '1px solid #f87171',
                  color: '#991b1b',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  marginBottom: '16px'
                }}>
                  ⚠️ {regError}
                </div>
              )}

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setRegError('');
                  const form = e.target;
                  const correo = form.correo.value.trim().toLowerCase();
                  const contrasena = form.contrasena.value;
                  const confirmar = form.confirmar_contrasena.value;

                  if (contrasena !== confirmar) {
                    setRegError('Las contraseñas no coinciden. Por favor verifica ambas contraseñas.');
                    return;
                  }

                  const esInst = correo.endsWith('@mariscal.edu.pe');
                  const body = {
                    nombres: form.nombres.value.trim(),
                    apellidos: form.apellidos.value.trim(),
                    correo,
                    contrasena,
                    grado_seccion: esInst ? (form.grado_seccion?.value || null) : null,
                    institucion: esInst ? null : (form.institucion?.value?.trim() || null),
                    id_evento: esInst ? null : (Number(form.id_evento?.value) || null),
                    acepta_privacidad: form.acepta_privacidad.checked,
                  };

                  if (!esInst && !body.id_evento) {
                    setRegError('Debes seleccionar un evento escolar abierto para registrarte.');
                    return;
                  }
                  if (!esInst && !body.institucion) {
                    setRegError('Debes indicar el nombre de tu institución educativa de procedencia.');
                    return;
                  }

                  setRegCargando(true);
                  try {
                    const data = await api('/auth/register', {
                      method: 'POST',
                      body: JSON.stringify(body),
                    });
                    iniciarSesion(data);
                  } catch (err) {
                    const msg = err.message || 'Error al registrar la cuenta';
                    setRegError(msg);
                    mostrarToast(msg);
                  } finally {
                    setRegCargando(false);
                  }
                }}
              >
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <Campo label="Nombres *">
                    <input name="nombres" required placeholder="Ej. Juan Carlos" />
                  </Campo>
                  <Campo label="Apellidos *">
                    <input name="apellidos" required placeholder="Ej. Pérez Quispe" />
                  </Campo>
                </div>

                <Campo label="Correo Electrónico *">
                  <input
                    name="correo"
                    type="email"
                    value={regCorreo}
                    onChange={(e) => { setRegCorreo(e.target.value); setRegError(''); }}
                    required
                    placeholder="alumno@mariscal.edu.pe o correo personal"
                  />
                </Campo>

                {/* Detección de dominio institucional vs externo */}
                {regCorreo && esCorreoInstitucional ? (
                  <div style={{
                    background: '#f0fdf4',
                    border: '1px solid #86efac',
                    color: '#166534',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    marginBottom: '14px'
                  }}>
                    🏫 <b>Cuenta Institucional:</b> Colegio Mariscal Cáceres
                  </div>
                ) : regCorreo ? (
                  <div style={{
                    background: '#fffbeb',
                    border: '1px solid #fcd34d',
                    color: '#92400e',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    marginBottom: '14px'
                  }}>
                    🌐 <b>Estudiante Externo:</b> Podrás inscribirte a eventos abiertos interescolares.
                  </div>
                ) : null}

                {/* Campos condicionales según sea institucional o externo */}
                {esCorreoInstitucional ? (
                  <Campo label="Grado y Sección (opcional)">
                    <select name="grado_seccion" defaultValue="">
                      <option value="">-- Seleccionar grado y sección --</option>
                      <option value="1.° A">1.° de Secundaria - Sección A</option>
                      <option value="1.° B">1.° de Secundaria - Sección B</option>
                      <option value="2.° A">2.° de Secundaria - Sección A</option>
                      <option value="2.° B">2.° de Secundaria - Sección B</option>
                      <option value="3.° A">3.° de Secundaria - Sección A</option>
                      <option value="3.° B">3.° de Secundaria - Sección B</option>
                      <option value="4.° A">4.° de Secundaria - Sección A</option>
                      <option value="4.° B">4.° de Secundaria - Sección B</option>
                      <option value="5.° A">5.° de Secundaria - Sección A</option>
                      <option value="5.° B">5.° de Secundaria - Sección B</option>
                    </select>
                  </Campo>
                ) : (
                  <>
                    <Campo label="Institución Educativa de Procedencia *">
                      <input name="institucion" required placeholder="Ej. I.E. San Juan Bautista" />
                    </Campo>
                    <Campo label="Evento Abierto a Participar *">
                      {eventosAbiertos.length > 0 ? (
                        <select name="id_evento" required defaultValue="">
                          <option value="">-- Selecciona el evento interescolar abierto --</option>
                          {eventosAbiertos.map((ev) => (
                            <option key={ev.id_evento} value={ev.id_evento}>
                              {ev.titulo} ({ev.cupos_disponibles ?? ev.cupo_maximo} cupos)
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div style={{ color: '#b91c1c', fontSize: '13px', padding: '6px 0' }}>
                          ⚠️ No hay eventos abiertos a otras instituciones actualmente.
                        </div>
                      )}
                    </Campo>
                  </>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <Campo label="Contraseña *">
                    <input name="contrasena" type="password" required minLength="6" placeholder="Mínimo 6 caracteres" />
                  </Campo>
                  <Campo label="Confirmar Contraseña *">
                    <input name="confirmar_contrasena" type="password" required minLength="6" placeholder="Repite tu contraseña" />
                  </Campo>
                </div>

                <label className="check" style={{ display: 'flex', gap: '8px', margin: '14px 0', alignItems: 'center' }}>
                  <input name="acepta_privacidad" type="checkbox" required />
                  <span style={{ fontSize: '13px' }}>Acepto las políticas de privacidad y uso de la plataforma escolar</span>
                </label>

                <button className="btn btn-gold" style={{ width: '100%' }} disabled={regCargando}>
                  {regCargando ? 'Registrando cuenta…' : 'Completar Registro'}
                </button>
              </form>

              <div style={{ marginTop: '16px', textAlign: 'center', fontSize: '13px' }}>
                ¿Ya tienes una cuenta?{' '}
                <button className="enlace" onClick={() => { setVista('login'); setRegError(''); }}>
                  Inicia sesión
                </button>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Modal: Detalle de Evento */}
      {modalEvento && (
        <Modal
          title="Detalles del Evento"
          onClose={() => {
            setModalEvento(null);
            setModalEventoError(null);
          }}
          actions={
            (() => {
              const inscrita = misInscripciones.find(
                (i) => i.id_evento === modalEvento.id_evento && i.estado === 'confirmada',
              );
              const disponible = modalEvento.cupos_disponibles > 0;
              const esEstudiante = !sesion || sesion.usuario?.rol === 'estudiante';

              return (
                <>
                  <button
                    className="btn btn-outline"
                    onClick={() => {
                      setModalEvento(null);
                      setModalEventoError(null);
                    }}
                  >
                    Cerrar
                  </button>
                  {inscrita ? (
                    <>
                      <button
                        className="btn btn-outline"
                        style={{ color: '#b42318' }}
                        onClick={() => cancelarInscripcion(inscrita.id_inscripcion, modalEvento.titulo)}
                      >
                        Cancelar inscripción
                      </button>
                      <button
                        className="btn btn-gold"
                        onClick={() => {
                          setModalEvento(null);
                          setModalEventoError(null);
                          verConstancia(inscrita.id_inscripcion);
                        }}
                      >
                        Descargar constancia
                      </button>
                    </>
                  ) : esEstudiante ? (
                    modalEvento.inscripcion_abierta ? (
                      <button className="btn btn-gold" onClick={() => inscribirse(modalEvento)}>
                        Inscribirme
                      </button>
                    ) : (
                      <button className="btn btn-outline" disabled>
                        {!disponible ? 'Sin cupos' : 'Inscripción cerrada'}
                      </button>
                    )
                  ) : null}
                </>
              );
            })()
          }
        >
          {modalEventoError && (
            <div
              className="alerta-error"
              style={{
                background: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#991b1b',
                padding: '10px 14px',
                borderRadius: '8px',
                marginBottom: '14px',
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <span style={{ fontSize: '16px' }}>⚠️</span>
              <span style={{ fontWeight: '600' }}>{modalEventoError}</span>
            </div>
          )}

          {modalEvento.url_imagen ? (
            <div style={{ width: '100%', maxHeight: '240px', overflow: 'hidden', borderRadius: '8px', marginBottom: '14px', background: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <img
                src={modalEvento.url_imagen}
                alt={modalEvento.titulo}
                style={{ maxWidth: '100%', maxHeight: '240px', objectFit: 'contain', display: 'block' }}
              />
            </div>
          ) : (
            <div className={`detailhero ${estiloCategoria(modalEvento.categoria)}`}>
              <span className="art-label">{modalEvento.titulo.split(':')[0]}</span>
            </div>
          )}
          <span className="category">{modalEvento.categoria}</span>
          <h3 style={{ font: '500 24px Georgia', margin: '6px 0 12px' }}>{modalEvento.titulo}</h3>
          <p className="detailintro">{modalEvento.descripcion}</p>

          <div className="detailgrid">
            <div className="detailcell">
              <small>Fecha y Hora</small>
              <b>{formatoFecha(modalEvento.fecha_inicio)}</b>
            </div>
            <div className="detailcell">
              <small>Lugar</small>
              <b>{modalEvento.lugar}</b>
            </div>
            <div className="detailcell">
              <small>Inscripción Hasta</small>
              <b>{formatoFecha(modalEvento.fecha_limite_inscripcion)}</b>
            </div>
            <div className="detailcell">
              <small>Vacantes</small>
              <b>{modalEvento.cupos_disponibles} de {modalEvento.cupo_maximo} disponibles</b>
            </div>
          </div>

          {/* Barra de ocupación y cupos en tiempo real */}
          {(() => {
            const porcentajeModal = Math.min(
              100,
              Math.max(0, Math.round(((modalEvento.cupos_ocupados || 0) / modalEvento.cupo_maximo) * 100)),
            );
            return (
              <div className="capacity" style={{ marginTop: '16px', marginBottom: '16px' }}>
                <div className="capacityrow">
                  <span><b>{modalEvento.cupos_disponibles}</b> cupos disponibles</span>
                  <span><b>{modalEvento.cupos_ocupados}/{modalEvento.cupo_maximo}</b> inscritos ({porcentajeModal}%)</span>
                </div>
                <div className="bar">
                  <i style={{ width: `${porcentajeModal}%` }} />
                </div>
              </div>
            );
          })()}

          <div className="signupbox">
            <strong>
              {misInscripciones.some((i) => i.id_evento === modalEvento.id_evento && i.estado === 'confirmada')
                ? '✓ Ya tienes un lugar reservado'
                : modalEvento.inscripcion_abierta
                ? 'Inscripción disponible'
                : modalEvento.cupos_disponibles <= 0
                ? 'Sin cupos'
                : 'Inscripción cerrada'}
            </strong>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--muted)' }}>
              {modalEvento.inscripcion_abierta
                ? 'Al confirmar, tu vacante quedará asegurada y podrás descargar tu constancia.'
                : modalEvento.cupos_disponibles <= 0
                ? 'El evento alcanzó su cupo máximo de participantes.'
                : 'El plazo límite para registrarse en este evento ha vencido.'}
            </p>
          </div>
        </Modal>
      )}

      {/* Modal: Mis Inscripciones */}
      {modalMisInscripciones && (
        <Modal
          title="Mis Inscripciones"
          onClose={() => setModalMisInscripciones(false)}
          actions={
            <button className="btn btn-outline" onClick={() => setModalMisInscripciones(false)}>
              Cerrar
            </button>
          }
        >
          <div className="tabrow">
            <button
              className={tabInscripciones === 'all' ? 'active' : ''}
              onClick={() => setTabInscripciones('all')}
            >
              Todas
            </button>
            <button
              className={tabInscripciones === 'confirmada' ? 'active' : ''}
              onClick={() => setTabInscripciones('confirmada')}
            >
              Activas
            </button>
            <button
              className={tabInscripciones === 'cancelada' ? 'active' : ''}
              onClick={() => setTabInscripciones('cancelada')}
            >
              Canceladas
            </button>
          </div>

          <div style={{ display: 'grid', gap: '10px' }}>
            {misInscripciones
              .filter((i) => tabInscripciones === 'all' || i.estado === tabInscripciones)
              .map((i) => (
                <div key={i.id_inscripcion} className="myrow">
                  <div>
                    <b>{i.titulo}</b>
                    <small>
                      {formatoFechaCorta(i.fecha_inicio)} · Estado: {i.estado}
                      {i.codigo_verificacion && ` · Código: ${i.codigo_verificacion}`}
                    </small>
                  </div>
                  <div className="admin-actions">
                    {i.estado === 'confirmada' && (
                      <>
                        <button
                          className="btn btn-small btn-gold"
                          onClick={() => {
                            setModalMisInscripciones(false);
                            verConstancia(i.id_inscripcion);
                          }}
                        >
                          Constancia
                        </button>
                        <button
                          className="btn btn-small btn-outline"
                          style={{ color: '#b42318' }}
                          onClick={() => cancelarInscripcion(i.id_inscripcion, i.titulo)}
                        >
                          Cancelar
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            {!misInscripciones.length && (
              <div className="empty">
                <h3>Aún no tienes inscripciones</h3>
                <p>Explora el catálogo y reserva tu cupo en los eventos del colegio.</p>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Modal: Notificaciones */}
      {modalNotificaciones && (
        <Modal
          title="Notificaciones y Avisos"
          onClose={() => setModalNotificaciones(false)}
          actions={
            <button className="btn btn-outline" onClick={() => setModalNotificaciones(false)}>
              Cerrar
            </button>
          }
        >
          <div className="notification-list">
            {notificaciones.map((n) => (
              <div key={n.id_notificacion} className="notice">
                <span className="noticeicon">✦</span>
                <div>
                  <b>{n.tipo.replace('_', ' ').toUpperCase()}</b>
                  <p style={{ margin: '2px 0 4px', fontSize: '13px' }}>{n.mensaje}</p>
                  <small>{formatoFecha(n.fecha_envio)}</small>
                </div>
              </div>
            ))}
            {!notificaciones.length && (
              <div className="empty">
                <h3>Todo al día</h3>
                <p>No tienes notificaciones pendientes.</p>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Modal: Constancia de Inscripción Imprimible (Bajo Demanda) */}
      {modalConstancia && (
        <Modal
          title="Constancia de Inscripción Oficial"
          onClose={() => setModalConstancia(null)}
          actions={
            <>
              <button className="btn btn-outline" onClick={() => setModalConstancia(null)}>
                Cerrar
              </button>
              <button className="btn btn-gold" onClick={() => window.print()}>
                🖨 Imprimir / Guardar PDF
              </button>
            </>
          }
        >
          <div className="receipt-print">
            <div style={{ textAlign: 'center', color: '#7d202b', fontSize: '13px', letterSpacing: '3px', textTransform: 'uppercase', fontWeight: '800' }}>
              Colegio Mariscal Cáceres
            </div>
            <h1 style={{ textAlign: 'center', font: '30px Georgia, serif', margin: '16px 0 6px', color: '#252521' }}>
              Constancia de Inscripción
            </h1>
            <p style={{ textAlign: 'center', color: '#777', fontSize: '13px', margin: 0 }}>
              Comprobante Oficial · Código: <strong>{modalConstancia.codigo_verificacion}</strong>
            </p>
            <hr style={{ border: 0, borderTop: '1px solid #ddd', margin: '20px 0' }} />

            <p style={{ fontSize: '15px' }}>
              Se certifica que el/la estudiante <strong>{modalConstancia.nombres} {modalConstancia.apellidos}</strong> se encuentra formalmente inscrito/a en la siguiente actividad escolar:
            </p>

            <h2 style={{ font: '22px Georgia, serif', color: '#7d202b', margin: '14px 0' }}>
              {modalConstancia.evento || modalConstancia.titulo}
            </h2>

            <div style={{ background: '#fcfaf7', padding: '14px', borderRadius: '8px', border: '1px solid #eee' }}>
              <p style={{ margin: '4px 0' }}><strong>Categoría:</strong> {modalConstancia.categoria}</p>
              <p style={{ margin: '4px 0' }}><strong>Lugar:</strong> {modalConstancia.lugar}</p>
              <p style={{ margin: '4px 0' }}><strong>Fecha del Evento:</strong> {formatoFecha(modalConstancia.fecha_inicio)}</p>
              <p style={{ margin: '4px 0' }}><strong>Fecha de Emisión:</strong> {formatoFecha(modalConstancia.fecha_emision)}</p>
            </div>

            <p style={{ marginTop: '28px', textAlign: 'center', color: '#888', fontSize: '12px' }}>
              Documento generado digitalmente por la plataforma oficial de Eventos Mariscalinos.
            </p>
          </div>
        </Modal>
      )}

      {/* Modal: Nómina de Inscritos (RF-006) */}
      {modalInscritos && (
        <Modal
          title={`Nómina de Inscritos — ${modalInscritos.evento.titulo}`}
          onClose={() => setModalInscritos(null)}
          actions={
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', width: '100%' }}>
              <button className="btn btn-outline" onClick={() => setModalInscritos(null)}>
                Cerrar
              </button>
              {modalInscritos.inscritos.length > 0 && (
                <button
                  className="btn btn-gold"
                  onClick={() => {
                    const encabezados = ['N°', 'Apellidos', 'Nombres', 'Correo', 'Grado/Sección', 'Colegio', 'Estado', 'Código Constancia'];
                    const filas = modalInscritos.inscritos.map((i, idx) => [
                      idx + 1,
                      `"${(i.apellidos || '').replace(/"/g, '""')}"`,
                      `"${(i.nombres || '').replace(/"/g, '""')}"`,
                      `"${(i.correo || '').replace(/"/g, '""')}"`,
                      `"${(i.grado_seccion || 'N/A').replace(/"/g, '""')}"`,
                      `"${(i.institucion || '').replace(/"/g, '""')}"`,
                      `"${(i.estado || '').replace(/"/g, '""')}"`,
                      `"${(i.codigo_verificacion || 'Pendiente').replace(/"/g, '""')}"`,
                    ]);
                    const csvContent = '\uFEFF' + [encabezados.join(';'), ...filas.map((f) => f.join(';'))].join('\n');
                    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.setAttribute('href', url);
                    link.setAttribute('download', `nomina-${modalInscritos.evento.titulo.replace(/[^a-zA-Z0-9]/g, '_')}.csv`);
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  }}
                >
                  📥 Exportar CSV
                </button>
              )}
            </div>
          }
        >
          <div style={{ marginBottom: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <span style={{ fontSize: '14px', color: 'var(--muted)' }}>
                Total participantes: <b>{modalInscritos.inscritos.length}</b> de <b>{modalInscritos.evento.cupo_maximo}</b> cupos
              </span>
            </div>
            <span className={`badge ${modalInscritos.evento.estado === 'activo' ? 'open' : 'neutral'}`}>
              {modalInscritos.evento.estado === 'activo' ? 'Evento Activo' : 'Historial / Finalizado'}
            </span>
          </div>

          {cargandoInscritos ? (
            <div style={{ padding: '30px', textAlign: 'center' }}>Cargando nómina...</div>
          ) : !modalInscritos.inscritos.length ? (
            <div style={{ padding: '30px', textAlign: 'center', color: 'var(--muted)' }}>
              No hay estudiantes inscritos en este evento aún.
            </div>
          ) : (
            <div style={{ maxHeight: '420px', overflowY: 'auto', border: '1px solid var(--border)', borderRadius: '8px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                    <th style={{ padding: '10px 12px' }}>#</th>
                    <th style={{ padding: '10px 12px' }}>Estudiante</th>
                    <th style={{ padding: '10px 12px' }}>Correo</th>
                    <th style={{ padding: '10px 12px' }}>Grado / IE</th>
                    <th style={{ padding: '10px 12px' }}>Estado</th>
                    <th style={{ padding: '10px 12px' }}>Constancia</th>
                  </tr>
                </thead>
                <tbody>
                  {modalInscritos.inscritos.map((ins, idx) => (
                    <tr key={ins.id_inscripcion} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '10px 12px', fontWeight: '600', color: 'var(--muted)' }}>{idx + 1}</td>
                      <td style={{ padding: '10px 12px', fontWeight: '600' }}>
                        {ins.apellidos}, {ins.nombres}
                      </td>
                      <td style={{ padding: '10px 12px', color: 'var(--muted)' }}>{ins.correo}</td>
                      <td style={{ padding: '10px 12px' }}>
                        <span>{ins.grado_seccion || '—'}</span>
                        <small style={{ display: 'block', color: 'var(--muted)' }}>{ins.institucion}</small>
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <span className={`badge ${ins.estado === 'confirmada' ? 'open' : 'closed'}`}>
                          {ins.estado}
                        </span>
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        {ins.codigo_verificacion ? (
                          <code style={{ fontSize: '11px', background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px' }}>
                            {ins.codigo_verificacion}
                          </code>
                        ) : (
                          <span style={{ color: 'var(--muted)', fontSize: '12px' }}>Pendiente</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Modal>
      )}

      {/* Footer */}
      <footer className="footer shell">
        <span>© 2026 Mariscalinos · Colegio Mariscal Cáceres</span>
        <span>Plataforma Oficial de Gestión de Eventos Escolares</span>
      </footer>
    </div>
  );
}
