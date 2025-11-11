#!/bin/bash

# Esperar a que SQL Server esté listo
for i in {1..60}; do
  if /opt/mssql-tools18/bin/sqlcmd -C -S localhost -U sa -P Password123! -Q "SELECT 1" &>/dev/null; then
    echo "SQL Server está listo - ejecutando scripts de inicialización..."
    break
  fi
  echo "Intento $i - Esperando SQL Server..."
  sleep 1
done

# Crear base de datos
echo "Creando base de datos..."
/opt/mssql-tools18/bin/sqlcmd -C -S localhost -U sa -P Password123! -Q "CREATE DATABASE [OrgTrackDB]"

# Ejecutar script principal
echo "Ejecutando script de esquema..."
/opt/mssql-tools18/bin/sqlcmd -C -S localhost -U sa -P Password123! -d OrgTrackDB -i /scripts/01-init.sql

# Ejecutar script de datos de prueba
echo "Ejecutando script de datos de prueba..."
/opt/mssql-tools18/bin/sqlcmd -C -S localhost -U sa -P Password123! -d OrgTrackDB -i /scripts/init-test-data.sql

echo "Inicialización completada!"
