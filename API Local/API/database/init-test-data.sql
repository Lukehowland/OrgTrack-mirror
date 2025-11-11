-- Script de inicialización de datos de prueba para OrgTrack
-- Este script debe ejecutarse SOLO si no existen datos, para evitar duplicados

-- Verificar e insertar TipoTransporte
IF NOT EXISTS (SELECT 1 FROM TipoTransporte WHERE id = 1)
BEGIN
    INSERT INTO TipoTransporte (id, nombre, descripcion)
    VALUES
        (1, 'Terrestre', 'Transporte por tierra'),
        (2, 'Aéreo', 'Transporte por aire'),
        (3, 'Marítimo', 'Transporte por mar');
END
GO

-- Verificar e insertar Usuarios de prueba
IF NOT EXISTS (SELECT 1 FROM Usuarios WHERE correo = 'transportista@test.com')
BEGIN
    INSERT INTO Usuarios (nombre, apellido, correo, contrasena_hash, rol)
    VALUES
        ('Transportista', 'Test', 'transportista@test.com', '$2b$10$test_hash_placeholder', 'transportista');
END
GO

-- Verificar e insertar Transportistas
IF NOT EXISTS (SELECT 1 FROM Transportistas WHERE id_usuario IN (SELECT id FROM Usuarios WHERE correo = 'transportista@test.com'))
BEGIN
    DECLARE @transportista_user_id INT;
    SELECT @transportista_user_id = id FROM Usuarios WHERE correo = 'transportista@test.com';

    IF @transportista_user_id IS NOT NULL
    BEGIN
        INSERT INTO Transportistas (id_usuario, ci, telefono)
        VALUES (@transportista_user_id, '123456789', '555-0001');
    END
END
GO

-- Verificar e insertar Vehículos (si la tabla existe)
IF OBJECT_ID('Vehiculos', 'U') IS NOT NULL
BEGIN
    IF NOT EXISTS (SELECT 1 FROM Vehiculos WHERE placa = 'TEST-001')
    BEGIN
        INSERT INTO Vehiculos (placa, tipo)
        VALUES
            ('TEST-001', 'Furgoneta'),
            ('TEST-002', 'Camión'),
            ('TEST-003', 'Bicicleta');
    END
END
GO

PRINT 'Datos de prueba inicializados correctamente';
