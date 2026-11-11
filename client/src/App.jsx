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

function formatoInput(valor) {
  if (!valor) return '';
  const d = new Date(valor);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function Campo({ label, children }) {
  return (
    <label className="campo">
      <span>{label}</span>
      {children}
    </label>
  );
}

function Login({ onSesion, irA }) {
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setError('');
    setCargando(true);
    try {
      const data = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ correo, contrasena }),
      });
      onSesion(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <form className="tarjeta formulario" onSubmit={enviar}>
      <h2>Iniciar sesión</h2>
      <Campo label="Correo">
        <input value={correo} onChange={(e) => setCorreo(e.target.value)} placeholder="estudiante@mariscal.edu.pe" required />
      </Campo>
      <Campo label="Contraseña">
        <input type="password" value={contrasena} onChange={(e) => setContrasena(e.target.value)} required />
      </Campo>
      {error && <p className="error">{error}</p>}
      <button className="boton" disabled={cargando}>{cargando ? 'Ingresando…' : 'Ingresar'}</button>
      <button type="button" className="enlace" onClick={() => irA('registro')}>Crear cuenta</button>
    </form>
  );
}

function Registro({ onSesion, irA }) {
  const [form, setForm] = useState({
    nombres: '',
    apellidos: '',
    correo: '',
    contrasena: '',
    grado_seccion: '',
    institucion: '',
    id_evento: '',
    acepta_privacidad: false,
  });
  const [eventos, setEventos] = useState([]);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const esInstitucional = form.correo.trim().toLowerCase().endsWith('@mariscal.edu.pe');

  useEffect(() => {
    api('/eventos')
      .then((data) => setEventos(data.eventos.filter((e) => e.es_abierto_otras_ie)))
      .catch(() => {});
  }, []);

  function cambiar(campo, valor) {
    setForm((f) => ({ ...f, [campo]: valor }));
  }

  async function enviar(e) {
    e.preventDefault();
    setError('');
    setCargando(true);
    try {
      const data = await api('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          id_evento: esInstitucional ? undefined : form.id_evento || undefined,
        }),
      });
      onSesion(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <form className="tarjeta formulario" onSubmit={enviar}>
      <h2>Crear cuenta</h2>
      <Campo label="Nombres">
        <input value={form.nombres} onChange={(e) => cambiar('nombres', e.target.value)} required />
      </Campo>
      <Campo label="Apellidos">
        <input value={form.apellidos} onChange={(e) => cambiar('apellidos', e.target.value)} required />
      </Campo>
      <Campo label="Correo">
        <input value={form.correo} onChange={(e) => cambiar('correo', e.target.value)} required />
      </Campo>
      <Campo label="Contraseña (mín. 6)">
        <input type="password" value={form.contrasena} onChange={(e) => cambiar('contrasena', e.target.value)} required />
      </Campo>
      <Campo label="Grado y sección">
        <input value={form.grado_seccion} onChange={(e) => cambiar('grado_seccion', e.target.value)} placeholder="5.° A" />
      </Campo>
      {!esInstitucional && (
        <>
          <Campo label="Institución de origen">
            <input value={form.institucion} onChange={(e) => cambiar('institucion', e.target.value)} placeholder="I.E. Ejemplo" />
          </Campo>
          <Campo label="Evento abierto al que te registras">
            <select value={form.id_evento} onChange={(e) => cambiar('id_evento', e.target.value)} required>
              <option value="">Selecciona un evento</option>
              {eventos.map((ev) => (
                <option key={ev.id_evento} value={ev.id_evento}>{ev.titulo}</option>
              ))}
            </select>
          </Campo>
        </>
      )}
      <label className="check">
        <input type="checkbox" checked={form.acepta_privacidad} onChange={(e) => cambiar('acepta_privacidad', e.target.checked)} />
        Acepto la política de privacidad
      </label>
      {error && <p className="error">{error}</p>}
      <button className="boton" disabled={cargando}>{cargando ? 'Registrando…' : 'Registrarme'}</button>
      <button type="button" className="enlace" onClick={() => irA('login')}>Ya tengo cuenta</button>
    </form>
  );
}

function Catalogo({ sesion, irA }) {
  const [eventos, setEventos] = useState([]);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    api('/eventos')
      .then((data) => setEventos(data.eventos))
      .catch((err) => setError(err.message))
      .finally(() => setCargando(false));
  }, []);

  const puedeAdministrar = sesion && ROLES_ADMIN.includes(sesion.usuario.rol);

  return (
    <section>
      <div className="barra">
        <h2>Catálogo de eventos</h2>
        {puedeAdministrar && <button className="boton" onClick={() => irA('admin')}>Administrar eventos</button>}
      </div>
      {cargando && <p>Cargando…</p>}
      {error && <p className="error">{error}</p>}
      {!cargando && !eventos.length && <p className="vacio">Aún no hay eventos publicados.</p>}
      <div className="grid">
        {eventos.map((ev) => (
          <article className="tarjeta" key={ev.id_evento}>
            <span className="etiqueta">{ev.categoria}</span>
            <h3>{ev.titulo}</h3>
            <p>{ev.descripcion}</p>
            <p><strong>Lugar:</strong> {ev.lugar}</p>
            <p><strong>Inicio:</strong> {formatoFecha(ev.fecha_inicio)}</p>
            <p><strong>Límite:</strong> {formatoFecha(ev.fecha_limite_inscripcion)}</p>
            <p><strong>Cupos:</strong> {ev.cupos_ocupados}/{ev.cupo_maximo} ({ev.cupos_disponibles} disponibles)</p>
            {ev.es_abierto_otras_ie && <span className="nota">Abierto a otras instituciones</span>}
          </article>
        ))}
      </div>
    </section>
  );
}

const FORM_VACIO = {
  titulo: '',
  descripcion: '',
  id_categoria: '',
  lugar: '',
  fecha_inicio: '',
  fecha_fin: '',
  fecha_limite_inscripcion: '',
  cupo_maximo: 20,
  es_abierto_otras_ie: false,
  es_destacado: false,
  estado: 'activo',
};

function Admin({ irA }) {
  const [eventos, setEventos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [form, setForm] = useState(FORM_VACIO);
  const [editando, setEditando] = useState(null);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [notificacion, setNotificacion] = useState('');
  const [cargando, setCargando] = useState(false);

  async function cargar() {
    const [ev, cat] = await Promise.all([api('/eventos'), api('/categorias')]);
    setEventos(ev.eventos);
    setCategorias(cat.categorias);
  }

  useEffect(() => {
    cargar().catch((err) => setError(err.message));
  }, []);

  function cambiar(campo, valor) {
    setForm((f) => ({ ...f, [campo]: valor }));
  }

  function editar(ev) {
    setEditando(ev.id_evento);
    setMensaje('');
    setNotificacion('');
    setForm({
      titulo: ev.titulo,
      descripcion: ev.descripcion,
      id_categoria: String(ev.id_categoria),
      lugar: ev.lugar,
      fecha_inicio: formatoInput(ev.fecha_inicio),
      fecha_fin: ev.fecha_fin ? formatoInput(ev.fecha_fin) : '',
      fecha_limite_inscripcion: formatoInput(ev.fecha_limite_inscripcion),
      cupo_maximo: ev.cupo_maximo,
      es_abierto_otras_ie: ev.es_abierto_otras_ie,
      es_destacado: ev.es_destacado,
      estado: ev.estado,
    });
  }

  function limpiar() {
    setEditando(null);
    setForm(FORM_VACIO);
    setError('');
  }

  async function guardar(e) {
    e.preventDefault();
    setError('');
    setMensaje('');
    setNotificacion('');
    setCargando(true);
    const payload = {
      ...form,
      id_categoria: Number(form.id_categoria),
      cupo_maximo: Number(form.cupo_maximo),
      fecha_inicio: form.fecha_inicio,
      fecha_limite_inscripcion: form.fecha_limite_inscripcion,
      fecha_fin: form.fecha_fin || null,
    };
    try {
      const data = editando
        ? await api(`/eventos/${editando}`, { method: 'PUT', body: JSON.stringify(payload) })
        : await api('/eventos', { method: 'POST', body: JSON.stringify(payload) });
      setMensaje(editando ? 'Evento actualizado.' : 'Evento publicado.');
      if (!editando) {
        setNotificacion(`Aviso para estudiantes: se publicó "${data.evento.titulo}".`);
      }
      limpiar();
      await cargar();
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  async function eliminar(ev) {
    if (!confirm(`¿Eliminar el evento "${ev.titulo}"?`)) return;
    setError('');
    setMensaje('');
    try {
      await api(`/eventos/${ev.id_evento}`, { method: 'DELETE' });
      setMensaje('Evento eliminado.');
      if (editando === ev.id_evento) limpiar();
      await cargar();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="admin">
      <div className="barra">
        <h2>{editando ? 'Editar evento' : 'Nuevo evento'}</h2>
        <button className="enlace" onClick={() => irA('catalogo')}>Volver al catálogo</button>
      </div>
      <form className="tarjeta formulario" onSubmit={guardar}>
        <Campo label="Título">
          <input value={form.titulo} onChange={(e) => cambiar('titulo', e.target.value)} required />
        </Campo>
        <Campo label="Descripción">
          <textarea rows={3} value={form.descripcion} onChange={(e) => cambiar('descripcion', e.target.value)} required />
        </Campo>
        <Campo label="Categoría">
          <select value={form.id_categoria} onChange={(e) => cambiar('id_categoria', e.target.value)} required>
            <option value="">Selecciona</option>
            {categorias.map((c) => (
              <option key={c.id_categoria} value={c.id_categoria}>{c.nombre}</option>
            ))}
          </select>
        </Campo>
        <Campo label="Lugar">
          <input value={form.lugar} onChange={(e) => cambiar('lugar', e.target.value)} required />
        </Campo>
        <Campo label="Fecha y hora del evento">
          <input type="datetime-local" value={form.fecha_inicio} onChange={(e) => cambiar('fecha_inicio', e.target.value)} required />
        </Campo>
        <Campo label="Fecha y hora de fin (opcional)">
          <input type="datetime-local" value={form.fecha_fin} onChange={(e) => cambiar('fecha_fin', e.target.value)} />
        </Campo>
        <Campo label="Fecha límite de inscripción">
          <input type="datetime-local" value={form.fecha_limite_inscripcion} onChange={(e) => cambiar('fecha_limite_inscripcion', e.target.value)} required />
        </Campo>
        <Campo label="Cupo máximo">
          <input type="number" min="1" value={form.cupo_maximo} onChange={(e) => cambiar('cupo_maximo', e.target.value)} required />
        </Campo>
        <label className="check">
          <input type="checkbox" checked={form.es_abierto_otras_ie} onChange={(e) => cambiar('es_abierto_otras_ie', e.target.checked)} />
          Abierto a otras instituciones
        </label>
        <label className="check">
          <input type="checkbox" checked={form.es_destacado} onChange={(e) => cambiar('es_destacado', e.target.checked)} />
          Destacado en portada
        </label>
        <Campo label="Estado">
          <select value={form.estado} onChange={(e) => cambiar('estado', e.target.value)}>
            <option value="activo">Activo</option>
            <option value="cerrado">Cerrado</option>
            <option value="finalizado">Finalizado</option>
          </select>
        </Campo>
        {error && <p className="error">{error}</p>}
        {mensaje && <p className="ok">{mensaje}</p>}
        {notificacion && <p className="nota">{notificacion}</p>}
        <div className="acciones">
          <button className="boton" disabled={cargando}>{editando ? 'Guardar cambios' : 'Publicar evento'}</button>
          {editando && <button type="button" className="enlace" onClick={limpiar}>Cancelar edición</button>}
        </div>
      </form>

      <h3>Eventos existentes</h3>
      <div className="tabla">
        {eventos.map((ev) => (
          <div className="fila" key={ev.id_evento}>
            <span>{ev.titulo}</span>
            <span>{formatoFecha(ev.fecha_inicio)}</span>
            <span>{ev.cupos_ocupados}/{ev.cupo_maximo}</span>
            <div className="acciones">
              <button className="enlace" onClick={() => editar(ev)}>Editar</button>
              <button className="enlace peligro" onClick={() => eliminar(ev)}>Eliminar</button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function App() {
  const [sesion, setSesion] = useState(() => cargarSesion());
  const [vista, setVista] = useState('catalogo');

  const puedeAdministrar = useMemo(
    () => sesion && ROLES_ADMIN.includes(sesion.usuario.rol),
    [sesion],
  );

  function iniciarSesion(data) {
    const nueva = { usuario: data.usuario, token: data.token };
    localStorage.setItem(CLAVE_SESION, JSON.stringify(nueva));
    setToken(data.token);
    setSesion(nueva);
    setVista('catalogo');
  }

  function salir() {
    localStorage.removeItem(CLAVE_SESION);
    setToken(null);
    setSesion(null);
    setVista('catalogo');
  }

  useEffect(() => {
    if (vista === 'admin' && !puedeAdministrar) setVista('catalogo');
  }, [vista, puedeAdministrar]);

  return (
    <div className="app">
      <header className="cabecera">
        <div>
          <h1>Eventos Mariscalinos</h1>
          <p>Colegio Mariscal Cáceres</p>
        </div>
        <nav>
          <button className="enlace" onClick={() => setVista('catalogo')}>Catálogo</button>
          {puedeAdministrar && <button className="enlace" onClick={() => setVista('admin')}>Administración</button>}
          {sesion ? (
            <>
              <span className="usuario">{sesion.usuario.nombres} ({sesion.usuario.rol})</span>
              <button className="enlace" onClick={salir}>Salir</button>
            </>
          ) : (
            <button className="enlace" onClick={() => setVista('login')}>Iniciar sesión</button>
          )}
        </nav>
      </header>

      <main>
        {vista === 'login' && <Login onSesion={iniciarSesion} irA={setVista} />}
        {vista === 'registro' && <Registro onSesion={iniciarSesion} irA={setVista} />}
        {vista === 'admin' && puedeAdministrar && <Admin irA={setVista} />}
        {vista === 'catalogo' && <Catalogo sesion={sesion} irA={setVista} />}
      </main>
    </div>
  );
}
