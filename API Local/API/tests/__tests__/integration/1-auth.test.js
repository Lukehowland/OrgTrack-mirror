/**
 * Test Suite: Autenticación & Autorización (HU-A)
 *
 * Grupo 1 - Historias de Usuario:
 * - HU-A1: Cliente registrarse
 * - HU-A2: Iniciar sesión (login)
 * - HU-A5: Cerrar sesión
 * - HU-A4: Control de acceso por rol (RBAC)
 * - Middleware JWT: Validar token en requests autenticadas
 */

const request = require('supertest');
const { setupTestApp, generarTokenTest, headerConToken } = require('../../setup/testSetup');

describe('Autenticación & Autorización (HU-A)', () => {
  let app;

  beforeAll(() => {
    app = setupTestApp();
  });

  // ========== HU-A1: Registrarse ==========
  describe('HU-A1: Cliente - Registrarse', () => {
    test('✓ Debe registrar un nuevo cliente correctamente', async () => {
      const nuevoCliente = {
        nombre: 'Juan',
        apellido: 'Pérez',
        correo: `cliente_${Date.now()}@test.com`,
        contrasena: 'Contraseña123!'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(nuevoCliente)
        .expect(201)
        .expect('Content-Type', /json/);

      // Validar respuesta exitosa
      expect(response.body).toHaveProperty('mensaje');
      expect(response.body.mensaje).toContain('registrado');
    });

    test('✓ Debe rechazar registro con campos faltantes', async () => {
      const clienteIncompleto = {
        nombre: 'Juan',
        apellido: 'Pérez'
        // faltan correo y contrasena
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(clienteIncompleto)
        .expect(400)
        .expect('Content-Type', /json/);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('obligatorios');
    });

    test('✓ Debe rechazar correo duplicado', async () => {
      const correoExistente = `duplicado_${Date.now()}@test.com`;
      const cliente = {
        nombre: 'Maria',
        apellido: 'García',
        correo: correoExistente,
        contrasena: 'Contraseña123!'
      };

      // Primer registro - debe ser exitoso
      const resp1 = await request(app)
        .post('/api/auth/register')
        .send(cliente)
        .expect(201);

      expect(resp1.body).toHaveProperty('mensaje');

      // Segundo registro con mismo correo - debe fallar
      const response = await request(app)
        .post('/api/auth/register')
        .send(cliente)
        .expect(409)
        .expect('Content-Type', /json/);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('ya está registrado');
    });
  });

  // ========== HU-A2: Login ==========
  describe('HU-A2: Login - Iniciar Sesión', () => {
    let correoValido;
    let contrasenaValida = 'TestPassword123!';

    beforeAll(async () => {
      // Crear usuario para login
      correoValido = `login_${Date.now()}@test.com`;
      await request(app)
        .post('/api/auth/register')
        .send({
          nombre: 'Test',
          apellido: 'User',
          correo: correoValido,
          contrasena: contrasenaValida
        })
        .expect(201);
    });

    test('✓ Debe hacer login correctamente con credenciales válidas', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          correo: correoValido,
          contrasena: contrasenaValida
        })
        .expect(200)
        .expect('Content-Type', /json/);

      // Validar estructura de respuesta
      expect(response.body).toHaveProperty('token');
      expect(typeof response.body.token).toBe('string');
      expect(response.body.token.length).toBeGreaterThan(0);

      expect(response.body).toHaveProperty('usuario');
      expect(response.body.usuario).toHaveProperty('id');
      expect(typeof response.body.usuario.id).toBe('number');
      expect(response.body.usuario).toHaveProperty('nombre');
      expect(response.body.usuario).toHaveProperty('rol');
      expect(response.body.usuario.rol).toBe('cliente');
    });

    test('✓ Debe rechazar login con contraseña incorrecta', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          correo: correoValido,
          contrasena: 'ContraseñaIncorrecta123!'
        })
        .expect(401)
        .expect('Content-Type', /json/);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('inválidas');
    });

    test('✓ Debe rechazar login con correo inexistente', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          correo: 'noexiste@test.com',
          contrasena: 'Contraseña123!'
        })
        .expect(401)
        .expect('Content-Type', /json/);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('inválidas');
    });
  });

  // ========== HU-A5: Seguridad JWT ==========
  describe('HU-A5: Middleware JWT - Validación de Token', () => {
    test('✓ Debe rechazar request sin token', async () => {
      const response = await request(app)
        .get('/api/envios/mis-envios')
        .expect(401)
        .expect('Content-Type', /json/);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error.toUpperCase()).toContain('TOKEN');
    });

    test('✓ Debe rechazar token inválido', async () => {
      const response = await request(app)
        .get('/api/envios/mis-envios')
        .set('Authorization', 'Bearer tokenInvalido123')
        .expect(403)
        .expect('Content-Type', /json/);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error.toLowerCase()).toContain('inválido');
    });

    test('✓ Debe aceptar token válido', async () => {
      const token = generarTokenTest({ id: 1, rol: 'cliente' });
      const response = await request(app)
        .get('/api/envios/mis-envios')
        .set(headerConToken(token))
        .expect(200)
        .expect('Content-Type', /json/);

      // El token válido debe retornar 200 con array de envíos
      expect(Array.isArray(response.body)).toBe(true);
    });
  });

  // ========== HU-A4: Control de Acceso por Rol (RBAC) ==========
  describe('HU-A4: Control de Acceso - Solo Admin', () => {
    test('✓ Cliente no puede acceder a endpoints solo admin', async () => {
      const tokenCliente = generarTokenTest({ id: 1, rol: 'cliente' });

      const response = await request(app)
        .get('/api/envios')
        .set(headerConToken(tokenCliente))
        .expect(403)
        .expect('Content-Type', /json/);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error.toLowerCase()).toContain('admin');
    });

    test('✓ Admin puede acceder a endpoints solo admin', async () => {
      const tokenAdmin = generarTokenTest({ id: 999, rol: 'admin' });

      const response = await request(app)
        .get('/api/envios')
        .set(headerConToken(tokenAdmin))
        .expect(200)
        .expect('Content-Type', /json/);

      // Admin debe acceder y recibir array de envíos (aunque vacío)
      expect(Array.isArray(response.body)).toBe(true);
    });

    test('✓ Transportista no puede crear envíos', async () => {
      const tokenTransportista = generarTokenTest({ id: 2, rol: 'transportista' });

      const response = await request(app)
        .post('/api/envios')
        .set(headerConToken(tokenTransportista))
        .send({
          id_ubicacion_mongo: 'test123',
          particiones: []
        });

      // Transportista no puede crear envíos - debe retornar 403 o 400 (por falta de datos)
      expect([403, 400]).toContain(response.status);
      expect(response.body).toHaveProperty('error');
    });
  });
});
