/**
 * Jest Setup File
 * Se ejecuta ANTES de todos los tests
 * Carga el archivo .env.test para configuración de testing
 */

// Cargar variables de entorno de testing
require('dotenv').config({ path: '.env.test' });

console.log('Jest setup completado - NODE_ENV:', process.env.NODE_ENV);
