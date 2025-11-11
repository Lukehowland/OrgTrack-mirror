-- Script de inicialización de datos de prueba para OrgTrack
-- Ejecutado automáticamente al crear la BD con Docker

USE [OrgTrackDB]
GO

PRINT '=== Inicializando datos de prueba para OrgTrack ===';
GO

-- 1. INSERTAR TIPOS DE TRANSPORTE
IF NOT EXISTS (SELECT 1 FROM [dbo].[TipoTransporte] WHERE id = 1)
BEGIN
    PRINT 'Insertando TipoTransporte...';
    SET IDENTITY_INSERT [dbo].[TipoTransporte] ON;
    INSERT INTO [dbo].[TipoTransporte] (id, nombre, descripcion)
    VALUES
        (1, 'Terrestre', 'Transporte por tierra - Camiones, furgonetas, bicicletas'),
        (2, 'Aéreo', 'Transporte por aire - Aviones, drones'),
        (3, 'Marítimo', 'Transporte por mar - Barcos, lanchas');
    SET IDENTITY_INSERT [dbo].[TipoTransporte] OFF;
    PRINT 'TipoTransporte: 3 registros insertados';
END
ELSE
BEGIN
    PRINT 'TipoTransporte ya existen';
END
GO

-- 2. INSERTAR VEHÍCULOS
IF NOT EXISTS (SELECT 1 FROM [dbo].[Vehiculos] WHERE placa = 'TEST-001')
BEGIN
    PRINT 'Insertando Vehículos...';
    INSERT INTO [dbo].[Vehiculos] (tipo, placa, capacidad, estado)
    VALUES
        ('Furgoneta', 'TEST-001', 500.00, 'Disponible'),
        ('Camión', 'TEST-002', 1000.00, 'Disponible'),
        ('Motocicleta', 'TEST-003', 150.00, 'Disponible'),
        ('Bicicleta', 'TEST-004', 50.00, 'Disponible'),
        ('Furgoneta', 'TEST-005', 600.00, 'Mantenimiento');
    PRINT 'Vehículos: 5 registros insertados';
END
ELSE
BEGIN
    PRINT 'Vehículos ya existen';
END
GO

-- 3. INSERTAR USUARIOS (Cliente, Admin, Transportista)
IF NOT EXISTS (SELECT 1 FROM [dbo].[Usuarios] WHERE correo = 'cliente@test.com')
BEGIN
    PRINT 'Insertando Usuarios...';
    INSERT INTO [dbo].[Usuarios] (nombre, apellido, correo, contrasena, rol)
    VALUES
        ('Cliente', 'Test', 'cliente@test.com', '$2b$10$NJWPpbvswXVRR8ek3tBKO.oL3nGR6GZkqRN5L7rZbPqp5shuUwKFG', 'cliente'),
        ('Cliente', 'Dos', 'cliente2@test.com', '$2b$10$NJWPpbvswXVRR8ek3tBKO.oL3nGR6GZkqRN5L7rZbPqp5shuUwKFG', 'cliente'),
        ('Admin', 'Test', 'admin@test.com', '$2b$10$NJWPpbvswXVRR8ek3tBKO.oL3nGR6GZkqRN5L7rZbPqp5shuUwKFG', 'admin'),
        ('Transportista', 'Uno', 'transportista@test.com', '$2b$10$NJWPpbvswXVRR8ek3tBKO.oL3nGR6GZkqRN5L7rZbPqp5shuUwKFG', 'transportista'),
        ('Transportista', 'Dos', 'transportista2@test.com', '$2b$10$NJWPpbvswXVRR8ek3tBKO.oL3nGR6GZkqRN5L7rZbPqp5shuUwKFG', 'transportista'),
        ('Transportista', 'Tres', 'transportista3@test.com', '$2b$10$NJWPpbvswXVRR8ek3tBKO.oL3nGR6GZkqRN5L7rZbPqp5shuUwKFG', 'transportista');
    PRINT 'Usuarios: 6 registros insertados';
END
ELSE
BEGIN
    PRINT 'Usuarios ya existen';
END
GO

-- 4. INSERTAR TRANSPORTISTAS (relacionados con usuarios)
IF NOT EXISTS (SELECT 1 FROM [dbo].[Transportistas] WHERE ci = 'TEST-CI-001')
BEGIN
    PRINT 'Insertando Transportistas...';
    DECLARE @trans1_user_id INT;
    DECLARE @trans2_user_id INT;
    DECLARE @trans3_user_id INT;

    SELECT @trans1_user_id = id FROM [dbo].[Usuarios] WHERE correo = 'transportista@test.com';
    SELECT @trans2_user_id = id FROM [dbo].[Usuarios] WHERE correo = 'transportista2@test.com';
    SELECT @trans3_user_id = id FROM [dbo].[Usuarios] WHERE correo = 'transportista3@test.com';

    IF @trans1_user_id IS NOT NULL
    BEGIN
        INSERT INTO [dbo].[Transportistas] (id_usuario, ci, telefono, estado)
        VALUES
            (@trans1_user_id, 'TEST-CI-001', '555-0001', 'Disponible'),
            (@trans2_user_id, 'TEST-CI-002', '555-0002', 'Disponible'),
            (@trans3_user_id, 'TEST-CI-003', '555-0003', 'En ruta');
        PRINT 'Transportistas: 3 registros insertados';
    END
END
ELSE
BEGIN
    PRINT 'Transportistas ya existen';
END
GO

PRINT '=== ✓ Inicialización de datos completada exitosamente ===';
GO
