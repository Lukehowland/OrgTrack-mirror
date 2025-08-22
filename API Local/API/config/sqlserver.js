const sql = require('mssql');

const config = {
  user: 'Mau',
  password: '12345',
  server: 'DESKTOP-OJG1OA2\\SQLEXPRESS',
  database: 'prueba_proyect',
  options: {
    encrypt: false,
    trustServerCertificate: true
  }
};

const poolPromise = new sql.ConnectionPool(config)
  .connect()
  .then(pool => {
    console.log('Conectado a SQL Server'); 
    return pool;
  })
  .catch(err => {
    console.error('Error al conectar a SQL Server:', err);
  });

module.exports = {
  sql, poolPromise
};
