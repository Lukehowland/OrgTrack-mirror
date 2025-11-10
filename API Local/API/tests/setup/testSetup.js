/**
 * Test Setup - Configuración compartida para todos los tests
 * Inicializa la aplicación Express y proporciona helpers comunes
 */

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

/**
 * Crea una instancia de Express configurada para testing
 * @returns {express.Application} Aplicación Express configurada
 */
function setupTestApp() {
  const app = express();

  app.use(cors());
  app.use(bodyParser.json({ limit: '50mb' }));
  app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

  // Importar y montar rutas
  const authRoutes = require('../../auth/authRoutes');
  const enviosRoutes = require('../../sql/routes/enviosRoutes');
  const firmaEnvioRoutes = require('../../mongo/routes/firmaEnvioRoutes');

  app.use('/api/auth', authRoutes);
  app.use('/api/envios', enviosRoutes);
  app.use('/api/envios', firmaEnvioRoutes);

  return app;
}

/**
 * Genera un token JWT válido para testing
 * @param {Object} usuario - Datos del usuario { id, rol }
 * @param {number} usuario.id - ID del usuario
 * @param {string} usuario.rol - Rol del usuario (cliente, admin, transportista)
 * @returns {string} Token JWT
 */
function generarTokenTest(usuario = { id: 1, rol: 'cliente' }) {
  // Importar localmente para evitar problemas con Jest
  const jwt = require('jsonwebtoken');
  const { SECRET_KEY } = require('../../auth/jwt');
  return jwt.sign(usuario, SECRET_KEY, { expiresIn: '4h' });
}

/**
 * Headers necesarios para requests autenticados
 * @param {string} token - Token JWT
 * @returns {Object} Headers con autorización
 */
function headerConToken(token) {
  return {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  };
}

module.exports = {
  setupTestApp,
  generarTokenTest,
  headerConToken
};
