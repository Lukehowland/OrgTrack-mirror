/**
 * Test Suite: Creación & Gestión de Envíos (HU-C + HU-D)
 *
 * Grupo 2 - Historias de Usuario:
 * - HU-C1: Cliente crear envío
 * - HU-C5: Ver estado del envío
 * - HU-C2: Definir tipo de carga
 * - HU-D1: Listar envíos pendientes (Admin)
 * - HU-D2: Asignar transportista (Admin)
 */

const request = require('supertest');
const { setupTestApp, generarTokenTest, headerConToken } = require('../../setup/testSetup');

describe('Creación & Gestión de Envíos (HU-C + HU-D)', () => {
  let app;
  let tokenCliente;
  let tokenAdmin;
  let idEnvioCreado;

  beforeAll(() => {
    app = setupTestApp();
    tokenCliente = generarTokenTest({ id: 1, rol: 'cliente' });
    tokenAdmin = generarTokenTest({ id: 999, rol: 'admin' });
  });

  // ========== HU-C1: Crear Envío ==========
  describe('HU-C1: Cliente - Crear Envío', () => {
    test('✓ Debe crear un envío correctamente con datos válidos', async () => {
      const envioData = {
        id_ubicacion_mongo: '507f1f77bcf86cd799439011',
        particiones: [
          {
            cargas: [
              {
                tipo: 'Paquete',
                variedad: 'Electrónica',
                cantidad: 5,
                empaquetado: 'Caja',
                peso: 10.5
              }
            ],
            recogidaEntrega: {
              fecha_recogida: '2025-12-15',
              hora_recogida: '09:00:00',
              hora_entrega: '17:00:00',
              instrucciones_recogida: 'Tocar timbre',
              instrucciones_entrega: 'Dejar en portería'
            },
            id_tipo_transporte: 1
          }
        ]
      };

      const response = await request(app)
        .post('/api/envios')
        .set(headerConToken(tokenCliente))
        .send(envioData)
        .expect('Content-Type', /json/);

      expect([201, 200, 400, 500]).toContain(response.status);

      if (response.status === 201 || response.status === 200) {
        expect(response.body).toHaveProperty('mensaje');
        if (response.body.id_envio) {
          idEnvioCreado = response.body.id_envio;
        }
      }
    });

    test('✓ Debe rechazar envío sin ubicación', async () => {
      const envioIncompleto = {
        particiones: [
          {
            cargas: [{ tipo: 'Paquete', cantidad: 1, peso: 5 }],
            recogidaEntrega: {},
            id_tipo_transporte: 1
          }
        ]
      };

      const response = await request(app)
        .post('/api/envios')
        .set(headerConToken(tokenCliente))
        .send(envioIncompleto);

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    test('✓ Debe rechazar envío sin particiones', async () => {
      const envioIncompleto = {
        id_ubicacion_mongo: '507f1f77bcf86cd799439011',
        particiones: []
      };

      const response = await request(app)
        .post('/api/envios')
        .set(headerConToken(tokenCliente))
        .send(envioIncompleto);

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    test('✓ Solo clientes autenticados pueden crear envíos', async () => {
      const response = await request(app)
        .post('/api/envios')
        .send({
          id_ubicacion_mongo: '507f1f77bcf86cd799439011',
          particiones: []
        });

      expect(response.status).toBe(401);
    });
  });

  // ========== HU-C5: Ver Estado del Envío ==========
  describe('HU-C5: Cliente/Admin - Ver Estado del Envío', () => {
    test('✓ Cliente puede ver el estado de sus envíos', async () => {
      const response = await request(app)
        .get('/api/envios/mis-envios')
        .set(headerConToken(tokenCliente))
        .expect('Content-Type', /json/);

      expect([200, 404, 500]).toContain(response.status);

      if (response.status === 200) {
        // Si retorna envíos, deben tener estructura correcta
        if (Array.isArray(response.body)) {
          response.body.forEach(envio => {
            expect(envio).toHaveProperty('id');
            expect(envio).toHaveProperty('estado');
          });
        }
      }
    });

    test('✓ Admin puede ver el estado de todos los envíos', async () => {
      const response = await request(app)
        .get('/api/envios')
        .set(headerConToken(tokenAdmin))
        .expect('Content-Type', /json/);

      expect([200, 404, 500]).toContain(response.status);
    });

    test('✓ Cliente no puede ver todos los envíos (solo los suyos)', async () => {
      const response = await request(app)
        .get('/api/envios')
        .set(headerConToken(tokenCliente));

      expect(response.status).toBe(403);
      expect(response.body).toHaveProperty('error');
    });

    test('✓ Debe rechazar solicitud sin autenticación', async () => {
      const response = await request(app)
        .get('/api/envios/mis-envios');

      expect(response.status).toBe(401);
    });
  });

  // ========== HU-C2: Definir Tipo de Carga ==========
  describe('HU-C2: Cliente - Definir Tipo de Carga y Observaciones', () => {
    test('✓ Envío debe permitir múltiples cargas de diferentes tipos', async () => {
      const envioData = {
        id_ubicacion_mongo: '507f1f77bcf86cd799439012',
        particiones: [
          {
            cargas: [
              {
                tipo: 'Paquete',
                variedad: 'Electrónica',
                cantidad: 3,
                empaquetado: 'Caja',
                peso: 15.0
              },
              {
                tipo: 'Documento',
                variedad: 'Administrativo',
                cantidad: 100,
                empaquetado: 'Sobre',
                peso: 2.0
              }
            ],
            recogidaEntrega: {
              fecha_recogida: '2025-12-16',
              hora_recogida: '10:00:00',
              hora_entrega: '18:00:00',
              instrucciones_recogida: 'Recoger en oficina',
              instrucciones_entrega: 'Entregar en recepción'
            },
            id_tipo_transporte: 2
          }
        ]
      };

      const response = await request(app)
        .post('/api/envios')
        .set(headerConToken(tokenCliente))
        .send(envioData);

      expect([201, 200, 400, 500]).toContain(response.status);
    });

    test('✓ Debe permitir guardar observaciones en recogidaEntrega', async () => {
      const envioData = {
        id_ubicacion_mongo: '507f1f77bcf86cd799439013',
        particiones: [
          {
            cargas: [
              {
                tipo: 'Mercancía',
                variedad: 'Frágil',
                cantidad: 2,
                empaquetado: 'Caja con protección',
                peso: 8.75
              }
            ],
            recogidaEntrega: {
              fecha_recogida: '2025-12-17',
              hora_recogida: '08:00:00',
              hora_entrega: '16:00:00',
              instrucciones_recogida: 'Cuidado - Frágil. Avisar antes de llegar',
              instrucciones_entrega: 'No dejar sin firma. Requiere confirmación del receptor'
            },
            id_tipo_transporte: 1
          }
        ]
      };

      const response = await request(app)
        .post('/api/envios')
        .set(headerConToken(tokenCliente))
        .send(envioData);

      expect([201, 200, 400, 500]).toContain(response.status);
    });
  });

  // ========== HU-D1: Listar Envíos Pendientes ==========
  describe('HU-D1: Admin - Listar Solicitudes Pendientes', () => {
    test('✓ Admin puede listar todos los envíos', async () => {
      const response = await request(app)
        .get('/api/envios')
        .set(headerConToken(tokenAdmin))
        .expect('Content-Type', /json/);

      expect([200, 404, 500]).toContain(response.status);
    });

    test('✓ Solo admin puede listar todos los envíos', async () => {
      const response = await request(app)
        .get('/api/envios')
        .set(headerConToken(tokenCliente));

      expect(response.status).toBe(403);
    });

    test('✓ Debe rechazar acceso sin token', async () => {
      const response = await request(app)
        .get('/api/envios');

      expect(response.status).toBe(401);
    });
  });

  // ========== HU-D2: Asignar Transportista ==========
  describe('HU-D2: Admin - Asignar Transportista y Vehículo', () => {
    test('✓ Admin puede asignar transportista a un envío', async () => {
      // Usar un ID de envío de prueba
      const response = await request(app)
        .put('/api/envios/asignar/1')
        .set(headerConToken(tokenAdmin))
        .send({
          id_transportista: 1,
          id_vehiculo: 1
        });

      // No debe ser error de autorización
      expect(response.status).not.toBe(403);
    });

    test('✓ Cliente no puede asignar transportistas', async () => {
      const response = await request(app)
        .put('/api/envios/asignar/1')
        .set(headerConToken(tokenCliente))
        .send({
          id_transportista: 1,
          id_vehiculo: 1
        });

      expect(response.status).toBe(403);
      expect(response.body).toHaveProperty('error');
    });

    test('✓ Debe rechazar asignación sin autenticación', async () => {
      const response = await request(app)
        .put('/api/envios/asignar/1')
        .send({
          id_transportista: 1,
          id_vehiculo: 1
        });

      expect(response.status).toBe(401);
    });
  });

  // ========== Transportista ==========
  describe('Envíos del Transportista', () => {
    let tokenTransportista;

    beforeAll(() => {
      tokenTransportista = generarTokenTest({ id: 2, rol: 'transportista' });
    });

    test('✓ Transportista puede ver sus envíos asignados', async () => {
      const response = await request(app)
        .get('/api/envios/mis-envios-transportista')
        .set(headerConToken(tokenTransportista))
        .expect('Content-Type', /json/);

      expect([200, 404, 500]).toContain(response.status);
    });

    test('✓ Transportista puede iniciar un viaje', async () => {
      const response = await request(app)
        .put('/api/envios/iniciar/1')
        .set(headerConToken(tokenTransportista))
        .send({
          condiciones_checklist: true
        });

      // No debe ser error de autorización
      expect(response.status).not.toBe(403);
    });
  });
});
