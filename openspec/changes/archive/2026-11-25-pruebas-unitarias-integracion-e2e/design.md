# Design: Pirámide Completa de Pruebas (Unitarias, Integración y E2E)

## Arquitectura de Pruebas

Se adopta la estructura estándar de la pirámide de pruebas sobre el runner nativo `node:test` y `node:assert/strict` junto con `supertest`:

```
tests/
├── unit/                       # Pruebas Unitarias aisladas (rápidas, sin DB)
│   ├── cupos.test.js           # Lógica pura de fechas y aforo
│   ├── uploadImage.test.js     # Validaciones de buffers, tamaños y formatos
│   └── auth.test.js            # Lógica de tokens y autorización
│
├── integration/                # Pruebas de Integración (Express + PostgreSQL)
│   ├── auth-registro.test.js   # Registro institucional y login
│   ├── eventos-afiches.test.js # CRUD de eventos y guardado de afiches
│   ├── inscripciones.test.js   # Reserva, concurrencia FOR UPDATE, cancelación
│   └── historial-nomina.test.js# Consulta histórica y lista de inscritos
│
└── e2e/                        # Pruebas End-to-End (Flujos completos de usuario)
    ├── estudiante-flujo.test.js# Flujo completo: Login -> Catálogo -> Inscribir -> Constancia -> Cancelar
    ├── admin-flujo.test.js     # Flujo completo: Login -> Crear Evento -> Afiche -> Catálogo -> Nómina -> CSV
    └── externo-flujo.test.js   # Flujo completo: Registro externo con convenio -> Inscripción en evento abierto
```

## Estrategia de Ejecución y Scripts

En `package.json`:
- `"test:unit"`: Ejecuta `node --test --test-force-exit tests/unit/*.test.js`
- `"test:integration"`: Ejecuta `node --test --test-force-exit tests/integration/*.test.js`
- `"test:e2e"`: Ejecuta `node --test --test-force-exit tests/e2e/*.test.js`
- `"test"`: Ejecuta `node --test --test-force-exit tests/unit/*.test.js tests/integration/*.test.js tests/e2e/*.test.js`

## Decisiones Técnicas
1. **Runner nativo de Node.js (`node:test`)**: Sin sobrecarga de herramientas externas lentas como Jest o Mocha, máxima velocidad de arranque e interoperabilidad ESM nativa.
2. **Supertest para Integración y E2E**: Permite simular peticiones HTTP reales al servidor Express montado en memoria contra la base de datos PostgreSQL embebida.
3. **Limpieza e Idempotencia**: Cada prueba que inserte registros temporales en base de datos realiza su limpieza (`Cleanup`) dentro de un hook o subtest final para no ensuciar el entorno ni causar colisiones con tests posteriores.
4. **Flag `--test-force-exit`**: Evita que los procesos queden congelados por conexiones socket inactivas en el pool de pg.

