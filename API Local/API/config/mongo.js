const mongoose = require('mongoose');

module.exports = function conectarMongo() {
  mongoose.connect('mongodb://127.0.0.1:27017/orgtrack')
    .then(() => console.log('Conectado a MongoDB LOCAL'))
    .catch(err => console.error('Error al conectar a MongoDB Local', err));
};
