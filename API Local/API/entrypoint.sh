#!/bin/sh
set -e

echo "Esperando a SQL Server..."
while ! nc -z sqlserver 1433; do
  echo "SQL Server no está listo, esperando..."
  sleep 5
done

echo "Esperando a MongoDB..."
while ! nc -z mongodb 27017; do
  echo "MongoDB no está listo, esperando..."
  sleep 5
done

echo "Las bases de datos están listas. Iniciando API..."
exec node server.js
