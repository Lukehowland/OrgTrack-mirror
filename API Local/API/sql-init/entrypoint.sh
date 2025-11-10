#!/bin/bash
set -e

# Iniciar SQL Server en background
/opt/mssql/bin/sqlservr &
SERVER_PID=$!

# Esperar a que SQL Server esté listo
echo "Esperando a que SQL Server inicie..."
for i in {1..60}; do
  if /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P Password123! -Q "SELECT 1" &>/dev/null; then
    echo "SQL Server está listo!"
    break
  fi
  echo "Intento $i/60 - Esperando SQL Server..."
  sleep 2
done

# Crear base de datos
echo "Creando base de datos OrgTrackDB..."
/opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P Password123! -Q "CREATE DATABASE [OrgTrackDB]"

# Ejecutar script de inicialización
echo "Ejecutando script de inicialización..."
/opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P Password123! -d OrgTrackDB -i /scripts/01-init.sql

echo "Base de datos inicializada correctamente!"

# Mantener SQL Server corriendo
wait $SERVER_PID
