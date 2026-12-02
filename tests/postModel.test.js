import test from 'node:test';
import assert from 'node:assert/strict';
import { initializeDatabase } from '../src/config/initDb.js';
import {
  createPost,
  getVisiblePostsForUser,
  findPostById,
  deletePostById,
} from '../src/models/postModel.js';
import { createUser, addFriend } from '../src/models/userModel.js';
import { AppError } from '../src/utils/AppError.js';

// Inicializar base de datos SQLite antes de las pruebas
initializeDatabase();

test('Modelo de Publicaciones (src/models/postModel.js)', async (t) => {
  const ts = Date.now();

  // 1. Crear usuarios de prueba para verificar los 3 niveles de privacidad
  const autor = await createUser({
    fullName: `Autor Publicaciones ${ts}`,
    email: `autor_${ts}@mariscal.edu.pe`,
    passwordHash: 'hash123!',
  });

  const amigo = await createUser({
    fullName: `Amigo Contacto ${ts}`,
    email: `amigo_${ts}@mariscal.edu.pe`,
    passwordHash: 'hash456!',
  });

  const extrano = await createUser({
    fullName: `Usuario Externo ${ts}`,
    email: `extrano_${ts}@mariscal.edu.pe`,
    passwordHash: 'hash789!',
  });

  // Establecer amistad mutua entre 'autor' y 'amigo'
  await addFriend(autor.id, amigo.id);

  let postPublico = null;
  let postAmigos = null;
  let postPrivado = null;

  await t.test('1. createPost - Creación exitosa y retorno de author_name', async () => {
    // Publicación pública
    postPublico = await createPost({
      userId: autor.id,
      content: '¡Gran inauguración de los Juegos Florales Mariscalinos!',
      visibility: 'PUBLIC',
    });

    assert.ok(postPublico.id, 'Debe generar un ID');
    assert.equal(postPublico.user_id, autor.id);
    assert.equal(postPublico.author_name, autor.fullName, 'Debe incluir author_name');
    assert.equal(postPublico.visibility, 'PUBLIC');

    // Publicación para amigos
    postAmigos = await createPost({
      userId: autor.id,
      content: 'Reunión de coordinación del equipo de debate solo para amigos.',
      visibility: 'FRIENDS',
    });
    assert.equal(postAmigos.visibility, 'FRIENDS');

    // Publicación privada
    postPrivado = await createPost({
      userId: autor.id,
      content: 'Mis notas personales sobre el evento de ciencias.',
      visibility: 'PRIVATE',
    });
    assert.equal(postPrivado.visibility, 'PRIVATE');
  });

  await t.test('1. createPost - Validaciones de campos obligatorios y visibilidad', async () => {
    // Contenido vacío
    await assert.rejects(
      async () => createPost({ userId: autor.id, content: '   ', visibility: 'PUBLIC' }),
      (err) => err instanceof AppError && err.statusCode === 400
    );

    // Visibilidad inválida
    await assert.rejects(
      async () => createPost({ userId: autor.id, content: 'Texto', visibility: 'INVALID_VISIBILITY' }),
      (err) => err instanceof AppError && err.statusCode === 400
    );

    // Usuario ausente o inválido
    await assert.rejects(
      async () => createPost({ userId: 0, content: 'Texto', visibility: 'PUBLIC' }),
      (err) => err instanceof AppError && err.statusCode === 400
    );
  });

  await t.test('2. getVisiblePostsForUser - Filtro de privacidad estricto (RF-04)', async () => {
    // A. El propio autor debe ver sus 3 publicaciones (PUBLIC, FRIENDS, PRIVATE)
    const feedAutor = await getVisiblePostsForUser(autor.id);
    const idsAutor = feedAutor.map((p) => p.id);
    assert.ok(idsAutor.includes(postPublico.id), 'Autor debe ver su publicación pública');
    assert.ok(idsAutor.includes(postAmigos.id), 'Autor debe ver su publicación para amigos');
    assert.ok(idsAutor.includes(postPrivado.id), 'Autor debe ver su publicación privada');

    // B. El amigo debe ver la pública y la de amigos, pero NUNCA la privada
    const feedAmigo = await getVisiblePostsForUser(amigo.id);
    const idsAmigo = feedAmigo.map((p) => p.id);
    assert.ok(idsAmigo.includes(postPublico.id), 'Amigo debe ver publicación pública');
    assert.ok(idsAmigo.includes(postAmigos.id), 'Amigo debe ver publicación para amigos');
    assert.equal(idsAmigo.includes(postPrivado.id), false, 'Amigo NO debe ver publicación privada');

    // C. El usuario extraño debe ver ÚNICAMENTE la pública (ni amigos ni privada)
    const feedExtrano = await getVisiblePostsForUser(extrano.id);
    const idsExtrano = feedExtrano.map((p) => p.id);
    assert.ok(idsExtrano.includes(postPublico.id), 'Extraño debe ver publicación pública');
    assert.equal(idsExtrano.includes(postAmigos.id), false, 'Extraño NO debe ver publicación para amigos');
    assert.equal(idsExtrano.includes(postPrivado.id), false, 'Extraño NO debe ver publicación privada');
  });

  await t.test('3. findPostById - Consulta individual de publicación existente e inexistente', async () => {
    const post = await findPostById(postPublico.id);
    assert.ok(post);
    assert.equal(post.id, postPublico.id);
    assert.equal(post.content, postPublico.content);
    assert.equal(post.author_name, autor.fullName);

    const postInexistente = await findPostById(999999);
    assert.equal(postInexistente, null);
  });

  await t.test('4. deletePostById - Eliminación exitosa y manejo de id inexistente', async () => {
    // Eliminar publicación privada
    const borradoExitoso = await deletePostById(postPrivado.id);
    assert.equal(borradoExitoso, true, 'Debe confirmar eliminación');

    // Verificar que ya no existe
    const postEliminado = await findPostById(postPrivado.id);
    assert.equal(postEliminado, null, 'No debe existir tras ser eliminada');

    // Intento de eliminar id inexistente
    const borradoInexistente = await deletePostById(999999);
    assert.equal(borradoInexistente, false, 'Debe retornar false si el id no existe');
  });
});
