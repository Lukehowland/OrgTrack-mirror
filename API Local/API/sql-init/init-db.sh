#!/bin/bash

echo "Esperando a que SQL Server esté listo..."
sleep 30

echo "Ejecutando script de inicialización de base de datos..."

/opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P Password123! << EOF
CREATE DATABASE [OrgTrackDB]
GO
EOF

/opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P Password123! -d OrgTrackDB -i /scripts/01-init.sql

echo "Base de datos inicializada correctamente"
