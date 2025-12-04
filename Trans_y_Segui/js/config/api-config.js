/**
 * API Configuration File
 * 
 * This file centralizes all API URLs used in the application.
 * To switch between environments (production/development):
 * 1. Modify the URLs in the API_CONFIG object below
 * 2. For local development, change to:
 *    - MAIN_API: 'http://localhost:3000/api' (or your local API port)
 *    - PRODUCTS_API: 'http://localhost:8080' (or your local products API port)
 */

// Global API configuration object
window.API_CONFIG = {
  // Main API URL (auth, users, shipments, etc.)
  // LOCAL DEVELOPMENT: http://localhost:8000/api
  // PRODUCTION: https://api-4g7v.onrender.com/api
  MAIN_API: 'http://localhost:8000/api',

  // Products API URL (products, categories, packaging)
  // LOCAL DEVELOPMENT: http://localhost:8000/api (mismo que MAIN_API)
  // PRODUCTION: http://34.176.239.91:8080/
  PRODUCTS_API: 'http://localhost:8000/api/',
};

/**
 * Helper function to build API URLs
 * @param {string} endpoint - The API endpoint (should start with '/')
 * @param {boolean} isProductsAPI - Whether to use the products API (default: false)
 * @returns {string} The complete URL
 */
window.buildUrl = function(endpoint, isProductsAPI = false) {
  // Make sure endpoint starts with '/'
  if (!endpoint.startsWith('/')) {
    endpoint = '/' + endpoint;
  }

  // Select the appropriate base URL
  const baseUrl = isProductsAPI ? window.API_CONFIG.PRODUCTS_API : window.API_CONFIG.MAIN_API;

  // Remove trailing slash from baseUrl if present
  const cleanBaseUrl = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;

  // Return the complete URL
  return `${cleanBaseUrl}${endpoint}`;
};
