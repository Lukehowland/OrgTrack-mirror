USE [OrgTrackDB]
GO

CREATE SCHEMA [Mau]
GO

CREATE TABLE [dbo].[Usuarios] (
    [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [nombre] NVARCHAR(100) NULL,
    [apellido] NVARCHAR(100) NULL,
    [correo] NVARCHAR(100) UNIQUE NULL,
    [contrasena] NVARCHAR(100) NULL,
    [rol] NVARCHAR(20) NULL CHECK ([rol] IN ('admin', 'cliente', 'transportista')),
    [fecha_registro] DATETIME DEFAULT GETDATE() NULL
)
GO

CREATE TABLE [dbo].[TipoTransporte] (
    [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [nombre] NVARCHAR(50) NOT NULL,
    [descripcion] NVARCHAR(255) NULL
)
GO

CREATE TABLE [dbo].[Vehiculos] (
    [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [tipo] NVARCHAR(50) NOT NULL,
    [placa] NVARCHAR(20) UNIQUE NOT NULL,
    [capacidad] DECIMAL(10,2) NOT NULL,
    [estado] NVARCHAR(20) NOT NULL CHECK ([estado] IN ('Disponible', 'En ruta', 'No Disponible', 'Mantenimiento')),
    [fecha_registro] DATETIME DEFAULT GETDATE() NULL
)
GO

CREATE TABLE [dbo].[Transportistas] (
    [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [id_usuario] INT UNIQUE NULL FOREIGN KEY REFERENCES [dbo].[Usuarios]([id]),
    [ci] NVARCHAR(20) UNIQUE NOT NULL,
    [telefono] NVARCHAR(20) NULL,
    [estado] NVARCHAR(20) NOT NULL CHECK ([estado] IN ('Disponible', 'En ruta', 'No Disponible', 'Inactivo')),
    [fecha_registro] DATETIME DEFAULT GETDATE() NULL
)
GO

CREATE TABLE [dbo].[RecogidaEntrega] (
    [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [fecha_recogida] DATE NOT NULL,
    [hora_recogida] TIME NOT NULL,
    [hora_entrega] TIME NOT NULL,
    [instrucciones_recogida] NVARCHAR(255) NULL,
    [instrucciones_entrega] NVARCHAR(255) NULL
)
GO

CREATE TABLE [dbo].[Envios] (
    [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [id_usuario] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[Usuarios]([id]),
    [id_ubicacion_mongo] NVARCHAR(100) NOT NULL,
    [estado] NVARCHAR(50) NOT NULL CHECK ([estado] IN ('Pendiente', 'Asignado', 'En curso', 'Entregado', 'Parcialmente entregado')),
    [fecha_creacion] DATETIME DEFAULT GETDATE() NULL,
    [fecha_inicio] DATETIME NULL,
    [fecha_entrega] DATETIME NULL
)
GO

CREATE TABLE [dbo].[HistorialEstados] (
    [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [id_envio] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[Envios]([id]),
    [estado] NVARCHAR(50) NOT NULL,
    [fecha] DATETIME DEFAULT GETDATE() NULL
)
GO

CREATE TABLE [dbo].[Carga] (
    [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [tipo] NVARCHAR(50) NOT NULL,
    [variedad] NVARCHAR(50) NOT NULL,
    [cantidad] INT NOT NULL,
    [empaquetado] NVARCHAR(50) NOT NULL,
    [peso] DECIMAL(10,2) NOT NULL
)
GO

CREATE TABLE [dbo].[AsignacionMultiple] (
    [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [id_envio] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[Envios]([id]),
    [id_transportista] INT NULL FOREIGN KEY REFERENCES [dbo].[Transportistas]([id]),
    [id_vehiculo] INT NULL FOREIGN KEY REFERENCES [dbo].[Vehiculos]([id]),
    [id_recogida_entrega] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[RecogidaEntrega]([id]),
    [id_tipo_transporte] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[TipoTransporte]([id]),
    [estado] NVARCHAR(50) DEFAULT 'Pendiente' NOT NULL CHECK ([estado] IN ('Pendiente', 'En curso', 'Entregado')),
    [fecha_asignacion] DATETIME DEFAULT GETDATE() NULL,
    [fecha_inicio] DATETIME NULL,
    [fecha_fin] DATETIME NULL
)
GO

CREATE TABLE [dbo].[AsignacionCarga] (
    [id_asignacion] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[AsignacionMultiple]([id]),
    [id_carga] INT NOT NULL FOREIGN KEY REFERENCES [dbo].[Carga]([id]),
    PRIMARY KEY ([id_asignacion], [id_carga])
)
GO

CREATE TABLE [dbo].[ChecklistCondicionesTransporte] (
    [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [id_asignacion] INT UNIQUE NOT NULL FOREIGN KEY REFERENCES [dbo].[AsignacionMultiple]([id]),
    [temperatura_controlada] BIT NOT NULL,
    [embalaje_adecuado] BIT NOT NULL,
    [carga_segura] BIT NOT NULL,
    [vehiculo_limpio] BIT NOT NULL,
    [documentos_presentes] BIT NOT NULL,
    [ruta_conocida] BIT NOT NULL,
    [combustible_completo] BIT NOT NULL,
    [gps_operativo] BIT NOT NULL,
    [comunicacion_funcional] BIT NOT NULL,
    [estado_general_aceptable] BIT NOT NULL,
    [observaciones] NVARCHAR(255) NULL,
    [fecha] DATETIME DEFAULT GETDATE() NULL
)
GO

CREATE TABLE [dbo].[ChecklistIncidentesTransporte] (
    [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [id_asignacion] INT UNIQUE NOT NULL FOREIGN KEY REFERENCES [dbo].[AsignacionMultiple]([id]),
    [retraso] BIT NOT NULL,
    [problema_mecanico] BIT NOT NULL,
    [accidente] BIT NOT NULL,
    [perdida_carga] BIT NOT NULL,
    [condiciones_climaticas_adversas] BIT NOT NULL,
    [ruta_alternativa_usada] BIT NOT NULL,
    [contacto_cliente_dificultoso] BIT NOT NULL,
    [parada_imprevista] BIT NOT NULL,
    [problemas_documentacion] BIT NOT NULL,
    [otros_incidentes] BIT NOT NULL,
    [descripcion_incidente] NVARCHAR(255) NULL,
    [fecha] DATETIME DEFAULT GETDATE() NULL
)
GO

PRINT 'Base de datos OrgTrackDB inicializada correctamente'
GO
