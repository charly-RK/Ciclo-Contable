-- ========================================================
-- Schema DDL y Semillas: Sistema de Analisis Financiero y Deteccion de Fraude
-- Motor: PostgreSQL 12+
-- Codificacion: UTF-8
-- ========================================================

-- 1. CREACION DE ESQUEMAS
CREATE SCHEMA IF NOT EXISTS seguridad;
CREATE SCHEMA IF NOT EXISTS empresas;
CREATE SCHEMA IF NOT EXISTS financiero;
CREATE SCHEMA IF NOT EXISTS analisis;
CREATE SCHEMA IF NOT EXISTS machine_learning;
CREATE SCHEMA IF NOT EXISTS auditoria;

COMMENT ON SCHEMA seguridad IS 'Gestion de usuarios, roles, sesiones y autenticacion';
COMMENT ON SCHEMA empresas IS 'Informacion de empresas, sectores y contactos';
COMMENT ON SCHEMA financiero IS 'Estados financieros, periodos y cargas de datos';
COMMENT ON SCHEMA analisis IS 'Ratios, indicadores, reportes y comparativas';
COMMENT ON SCHEMA machine_learning IS 'Modelos ML, deteccion de fraude y alertas';
COMMENT ON SCHEMA auditoria IS 'Logs, historial de cambios y trazabilidad';

-- ========================================================
-- ESQUEMA: SEGURIDAD
-- ========================================================

-- Tabla de Roles
CREATE TABLE IF NOT EXISTS seguridad.roles (
    rol_id SERIAL PRIMARY KEY,
    nombre VARCHAR(50) UNIQUE NOT NULL,
    descripcion TEXT,
    permisos JSONB,
    activo BOOLEAN DEFAULT TRUE,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE seguridad.roles IS 'Roles de usuario del sistema con sus permisos';

INSERT INTO seguridad.roles (rol_id, nombre, descripcion) VALUES 
    (1, 'Administrador', 'Acceso completo al sistema'),
    (2, 'Auditor', 'Analisis y revision de estados financieros'),
    (3, 'Gerente', 'Supervision y toma de decisiones'),
    (4, 'Analista Financiero', 'Analisis de datos y reportes'),
    (5, 'Contadora', 'Encargada de los registros contables')
ON CONFLICT (nombre) DO NOTHING;

SELECT setval(pg_get_serial_sequence('seguridad.roles', 'rol_id'), coalesce(max(rol_id), 1)) FROM seguridad.roles;

-- Tabla de Usuarios
CREATE TABLE IF NOT EXISTS seguridad.usuarios (
    usuario_id SERIAL PRIMARY KEY,
    cedula VARCHAR(20) UNIQUE,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    telefono VARCHAR(20),
    email VARCHAR(100) UNIQUE NOT NULL,
    contrasena_hash TEXT NOT NULL,
    rol_id INTEGER NOT NULL REFERENCES seguridad.roles(rol_id),
    foto_perfil VARCHAR(255),
    activo BOOLEAN DEFAULT TRUE,
    ultimo_acceso TIMESTAMP,
    intentos_fallidos INTEGER DEFAULT 0,
    bloqueado_hasta TIMESTAMP,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    token_recuperacion VARCHAR(100),
    token_recuperacion_expira TIMESTAMP
);

COMMENT ON TABLE seguridad.usuarios IS 'Usuarios del sistema con informacion de autenticacion';

-- Usuarios Semilla Iniciales
INSERT INTO seguridad.usuarios (nombre, apellido, email, contrasena_hash, rol_id, activo) VALUES 
    ('Carlos', 'Quishpe', 'carlosquishpe2002@gmail.com', 'scrypt:32768:8:1$X8fjydUPoysgjeev$e07da778559bcd1e2b91c8750b9bc105921ff6d6576df3d3cb47a4891b4b2ff918449fc046317d3387d7a8b1f11a747b391601a87d5911a2e6e6308f5a86c338', 1, TRUE),
    ('Juan', 'Ochoa', 'juanferochoa2020@gmail.com', 'scrypt:32768:8:1$PIwU2O7u4erUUBFd$714cdf3ad0f8a84fa2ec5d2367fdae7a6e3c29e32305df2ae4b30152adcaadfe9f903e9b32a99df2c470269e215408f27fc4250714611f8096b58ff0569d8b27', 1, TRUE),
    ('Admin', 'General', 'admin@ciclocontable.com', 'scrypt:32768:8:1$X8fjydUPoysgjeev$e07da778559bcd1e2b91c8750b9bc105921ff6d6576df3d3cb47a4891b4b2ff918449fc046317d3387d7a8b1f11a747b391601a87d5911a2e6e6308f5a86c338', 1, TRUE)
ON CONFLICT (email) DO NOTHING;

-- Tabla de Sesiones
CREATE TABLE IF NOT EXISTS seguridad.sesiones (
    sesion_id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES seguridad.usuarios(usuario_id) ON DELETE CASCADE,
    token_sesion VARCHAR(500) UNIQUE NOT NULL,
    ip_address VARCHAR(45),
    user_agent TEXT,
    dispositivo VARCHAR(100),
    ubicacion VARCHAR(255),
    inicio_sesion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ultima_actividad TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fin_sesion TIMESTAMP,
    activa BOOLEAN DEFAULT TRUE
);

COMMENT ON TABLE seguridad.sesiones IS 'Sesiones activas e historial de accesos de usuarios';

-- Tabla de Notificaciones
CREATE TABLE IF NOT EXISTS seguridad.notificaciones (
    notificacion_id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES seguridad.usuarios(usuario_id) ON DELETE CASCADE,
    tipo_notificacion VARCHAR(50),
    categoria VARCHAR(50),
    prioridad VARCHAR(20) DEFAULT 'Normal',
    titulo VARCHAR(255),
    mensaje TEXT NOT NULL,
    relacionado_tipo VARCHAR(50),
    relacionado_id INTEGER,
    leido BOOLEAN DEFAULT FALSE,
    fecha_lectura TIMESTAMP,
    accion_requerida BOOLEAN DEFAULT FALSE,
    accion_url VARCHAR(255),
    enviado_email BOOLEAN DEFAULT FALSE,
    fecha_envio_email TIMESTAMP,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expira_en TIMESTAMP
);

COMMENT ON TABLE seguridad.notificaciones IS 'Notificaciones del sistema para usuarios';

-- ========================================================
-- ESQUEMA: EMPRESAS
-- ========================================================

-- Tabla de Sectores Economicos
CREATE TABLE IF NOT EXISTS empresas.sectores (
    sector_id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) UNIQUE NOT NULL,
    descripcion TEXT,
    activo BOOLEAN DEFAULT TRUE,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE empresas.sectores IS 'Catalogo de sectores economicos';

INSERT INTO empresas.sectores (nombre, descripcion) VALUES 
    ('Comercio', 'Empresas dedicadas a la compra y venta de bienes'),
    ('Servicios', 'Empresas que ofrecen servicios profesionales y tecnicos'),
    ('Manufactura / Industrial', 'Transformacion de materias primas en productos elaborados'),
    ('Construccion', 'Edificacion e ingenieria civil'),
    ('Tecnologia', 'Desarrollo de software y servicios de telecomunicaciones'),
    ('Agricultura / Ganaderia', 'Produccion agricola y pecuaria')
ON CONFLICT (nombre) DO NOTHING;

-- Tabla de Empresas
CREATE TABLE IF NOT EXISTS empresas.empresas (
    empresa_id SERIAL PRIMARY KEY,
    nombre VARCHAR(255) NOT NULL,
    ruc VARCHAR(20) UNIQUE NOT NULL,
    sector_id INTEGER REFERENCES empresas.sectores(sector_id),
    direccion TEXT,
    telefono VARCHAR(20),
    email VARCHAR(100),
    sitio_web VARCHAR(255),
    representante_legal VARCHAR(150),
    activo BOOLEAN DEFAULT TRUE,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE empresas.empresas IS 'Registro de empresas analizadas en el sistema';

-- Tabla de Contactos
CREATE TABLE IF NOT EXISTS empresas.contactos (
    contacto_id SERIAL PRIMARY KEY,
    empresa_id INTEGER NOT NULL REFERENCES empresas.empresas(empresa_id) ON DELETE CASCADE,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    cargo VARCHAR(100),
    email VARCHAR(100),
    telefono VARCHAR(20),
    es_principal BOOLEAN DEFAULT FALSE,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE empresas.contactos IS 'Personas de contacto vinculadas a las empresas';

-- ========================================================
-- ESQUEMA: FINANCIERO
-- ========================================================

-- Tabla de Periodos Fiscales
CREATE TABLE IF NOT EXISTS financiero.periodos_fiscales (
    periodo_id SERIAL PRIMARY KEY,
    empresa_id INTEGER NOT NULL REFERENCES empresas.empresas(empresa_id) ON DELETE CASCADE,
    tipo_periodo VARCHAR(20) NOT NULL,
    año INTEGER NOT NULL,
    anio INTEGER GENERATED ALWAYS AS ("año") STORED,
    mes INTEGER,
    trimestre INTEGER,
    fecha_inicio DATE NOT NULL,
    fecha_fin DATE NOT NULL,
    cerrado BOOLEAN DEFAULT FALSE,
    fecha_cierre TIMESTAMP,
    cerrado_por INTEGER REFERENCES seguridad.usuarios(usuario_id),
    observaciones TEXT,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_periodo_empresa UNIQUE (empresa_id, tipo_periodo, "año", mes, trimestre)
);

COMMENT ON TABLE financiero.periodos_fiscales IS 'Periodos contables de las empresas';

-- Tabla de Cargas Financieras
CREATE TABLE IF NOT EXISTS financiero.cargas (
    carga_id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES seguridad.usuarios(usuario_id),
    empresa_id INTEGER REFERENCES empresas.empresas(empresa_id),
    periodo_id INTEGER REFERENCES financiero.periodos_fiscales(periodo_id),
    nombre_archivo VARCHAR(255) NOT NULL,
    nombre_archivo_sistema VARCHAR(255) NOT NULL UNIQUE,
    ruta_archivo TEXT NOT NULL,
    tamano_archivo BIGINT NOT NULL CHECK (tamano_archivo > 0),
    tipo_archivo VARCHAR(100),
    extension_archivo VARCHAR(10),
    estado VARCHAR(50) DEFAULT 'pending' CHECK (estado IN ('pending', 'processing', 'completed', 'error')),
    progreso INTEGER DEFAULT 0 CHECK (progreso >= 0 AND progreso <= 100),
    hojas_detectadas JSON,
    filas_procesadas INTEGER,
    errores JSON,
    tipo_carga VARCHAR(50),
    fecha_carga TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notas TEXT,
    hash_archivo VARCHAR(64)
);

COMMENT ON TABLE financiero.cargas IS 'Registro y estado de archivos cargados al sistema';

-- Tabla de Estado de Situacion Financiera (Balance General)
CREATE TABLE IF NOT EXISTS financiero.estado_situacion (
    situacion_id SERIAL PRIMARY KEY,
    carga_id INTEGER NOT NULL REFERENCES financiero.cargas(carga_id) ON DELETE CASCADE,
    efectivo_equivalentes NUMERIC(15, 2) DEFAULT 0,
    cuentas_por_cobrar NUMERIC(15, 2) DEFAULT 0,
    inventarios NUMERIC(15, 2) DEFAULT 0,
    otros_activos_corrientes NUMERIC(15, 2) DEFAULT 0,
    total_activo_corriente NUMERIC(15, 2) DEFAULT 0,
    propiedad_planta_equipo NUMERIC(15, 2) DEFAULT 0,
    activos_intangibles NUMERIC(15, 2) DEFAULT 0,
    otros_activos_no_corrientes NUMERIC(15, 2) DEFAULT 0,
    total_activo_no_corriente NUMERIC(15, 2) DEFAULT 0,
    total_activos NUMERIC(15, 2) NOT NULL,
    cuentas_por_pagar_cp NUMERIC(15, 2) DEFAULT 0,
    obligaciones_financieras_cp NUMERIC(15, 2) DEFAULT 0,
    otros_pasivos_corrientes NUMERIC(15, 2) DEFAULT 0,
    total_pasivo_corriente NUMERIC(15, 2) DEFAULT 0,
    obligaciones_financieras_lp NUMERIC(15, 2) DEFAULT 0,
    otros_pasivos_no_corrientes NUMERIC(15, 2) DEFAULT 0,
    total_pasivo_no_corriente NUMERIC(15, 2) DEFAULT 0,
    total_pasivos NUMERIC(15, 2) NOT NULL,
    capital_social NUMERIC(15, 2) DEFAULT 0,
    reservas NUMERIC(15, 2) DEFAULT 0,
    resultados_acumulados NUMERIC(15, 2) DEFAULT 0,
    resultado_ejercicio NUMERIC(15, 2) DEFAULT 0,
    total_patrimonio NUMERIC(15, 2) NOT NULL
);

COMMENT ON TABLE financiero.estado_situacion IS 'Detalle de cuentas del Balance General';

-- Tabla de Estado de Resultados Integral
CREATE TABLE IF NOT EXISTS financiero.estado_resultados (
    resultado_id SERIAL PRIMARY KEY,
    carga_id INTEGER NOT NULL REFERENCES financiero.cargas(carga_id) ON DELETE CASCADE,
    ingresos_actividades_ordinarias NUMERIC(15, 2) NOT NULL,
    costo_ventas NUMERIC(15, 2) DEFAULT 0,
    ganancia_bruta NUMERIC(15, 2) NOT NULL,
    gastos_ventas NUMERIC(15, 2) DEFAULT 0,
    gastos_administracion NUMERIC(15, 2) DEFAULT 0,
    otros_gastos_operativos NUMERIC(15, 2) DEFAULT 0,
    otros_ingresos_operativos NUMERIC(15, 2) DEFAULT 0,
    ganancia_operativa NUMERIC(15, 2) NOT NULL,
    ingresos_financieros NUMERIC(15, 2) DEFAULT 0,
    costos_financieros NUMERIC(15, 2) DEFAULT 0,
    ganancia_antes_impuestos NUMERIC(15, 2) NOT NULL,
    gasto_impuesto_renta NUMERIC(15, 2) DEFAULT 0,
    ganancia_neta NUMERIC(15, 2) NOT NULL
);

COMMENT ON TABLE financiero.estado_resultados IS 'Detalle del Estado de Perdidas y Ganancias';

-- ========================================================
-- ESQUEMA: ANALISIS
-- ========================================================

-- Tabla de Ratios Financieros
CREATE TABLE IF NOT EXISTS analisis.ratios_financieros (
    ratio_id SERIAL PRIMARY KEY,
    carga_id INTEGER NOT NULL REFERENCES financiero.cargas(carga_id) ON DELETE CASCADE,
    ratio_liquidez NUMERIC(10, 4),
    prueba_acida NUMERIC(10, 4),
    capital_trabajo NUMERIC(15, 2),
    ratio_endeudamiento NUMERIC(10, 4),
    ratio_apalancamiento NUMERIC(10, 4),
    cobertura_intereses NUMERIC(10, 4),
    rotacion_inventario NUMERIC(10, 4),
    dias_inventario NUMERIC(10, 2),
    rotacion_cuentas_cobrar NUMERIC(10, 4),
    periodo_medio_cobro NUMERIC(10, 2),
    rotacion_activos NUMERIC(10, 4),
    margen_bruto NUMERIC(10, 4),
    margen_operativo NUMERIC(10, 4),
    margen_neto NUMERIC(10, 4),
    roa NUMERIC(10, 4),
    roe NUMERIC(10, 4),
    score_dupont NUMERIC(10, 4),
    ebitda NUMERIC(15, 2),
    calculado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE analisis.ratios_financieros IS 'Indicadores financieros calculados para la carga';

-- Tabla de Reportes
CREATE TABLE IF NOT EXISTS analisis.reportes (
    reporte_id SERIAL PRIMARY KEY,
    empresa_id INTEGER NOT NULL REFERENCES empresas.empresas(empresa_id) ON DELETE CASCADE,
    usuario_id INTEGER NOT NULL REFERENCES seguridad.usuarios(usuario_id),
    titulo VARCHAR(255) NOT NULL,
    tipo_reporte VARCHAR(50) NOT NULL,
    formato VARCHAR(10) NOT NULL,
    parametros JSON,
    ruta_archivo TEXT NOT NULL,
    generado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE analisis.reportes IS 'Informes ejecutivos exportados por los usuarios';

-- Tabla de Comparativas
CREATE TABLE IF NOT EXISTS analisis.comparativas (
    comparativa_id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    tipo VARCHAR(50) NOT NULL,
    criterios JSON,
    cargas_incluidas INTEGER[],
    usuario_id INTEGER NOT NULL REFERENCES seguridad.usuarios(usuario_id),
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE analisis.comparativas IS 'Analisis comparativos entre empresas o periodos';

-- ========================================================
-- ESQUEMA: MACHINE_LEARNING
-- ========================================================

-- Tabla de Modelos Entrenados
CREATE TABLE IF NOT EXISTS machine_learning.modelos (
    modelo_id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    version VARCHAR(20) NOT NULL,
    algoritmo VARCHAR(100) NOT NULL,
    metricas JSON,
    parametros JSON,
    ruta_archivo TEXT NOT NULL,
    activo BOOLEAN DEFAULT FALSE,
    entrenado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    entrenado_por INTEGER REFERENCES seguridad.usuarios(usuario_id)
);

COMMENT ON TABLE machine_learning.modelos IS 'Modelos de deteccion entrenados en el sistema';

-- Tabla de Resultados de Deteccion de Fraude
CREATE TABLE IF NOT EXISTS machine_learning.resultados_fraude (
    resultado_id SERIAL PRIMARY KEY,
    carga_id INTEGER NOT NULL REFERENCES financiero.cargas(carga_id) ON DELETE CASCADE,
    modelo_id INTEGER REFERENCES machine_learning.modelos(modelo_id),
    es_fraude BOOLEAN NOT NULL,
    probabilidad_fraude NUMERIC(5, 4) NOT NULL,
    nivel_riesgo VARCHAR(20) NOT NULL,
    factores_riesgo JSON,
    anomalias_detectadas JSON,
    explicacion_ia TEXT,
    estado_alerta VARCHAR(20) DEFAULT 'abierta',
    analizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE machine_learning.resultados_fraude IS 'Diagnosticos de fraude y anomalias por ML';

-- Tabla de Alertas de Fraude / Riesgo
CREATE TABLE IF NOT EXISTS machine_learning.alertas (
    alerta_id SERIAL PRIMARY KEY,
    empresa_id INTEGER NOT NULL REFERENCES empresas.empresas(empresa_id) ON DELETE CASCADE,
    resultado_id INTEGER REFERENCES machine_learning.resultados_fraude(resultado_id),
    tipo_alerta VARCHAR(50) NOT NULL,
    severidad VARCHAR(20) NOT NULL,
    titulo VARCHAR(255) NOT NULL,
    descripcion TEXT NOT NULL,
    estado VARCHAR(20) DEFAULT 'Pendiente',
    asignado_a INTEGER REFERENCES seguridad.usuarios(usuario_id),
    fecha_deteccion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_resolucion TIMESTAMP,
    notas_resolucion TEXT
);

COMMENT ON TABLE machine_learning.alertas IS 'Alertas operativas emitidas para el equipo auditor';

-- ========================================================
-- ESQUEMA: AUDITORIA
-- ========================================================

-- Tabla de Logs de Auditoria
CREATE TABLE IF NOT EXISTS auditoria.logs (
    log_id BIGSERIAL PRIMARY KEY,
    usuario_id INTEGER REFERENCES seguridad.usuarios(usuario_id),
    accion VARCHAR(100) NOT NULL,
    modulo VARCHAR(50) NOT NULL,
    tabla_afectada VARCHAR(100),
    registro_id INTEGER,
    datos_anteriores JSON,
    datos_nuevos JSON,
    ip_address VARCHAR(45),
    user_agent TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

COMMENT ON TABLE auditoria.logs IS 'Trazabilidad y registro de eventos en el sistema';

-- Tabla de Historial de Modificaciones
CREATE TABLE IF NOT EXISTS auditoria.historial_cambios (
    historial_id BIGSERIAL PRIMARY KEY,
    tabla_origen VARCHAR(100) NOT NULL,
    registro_id INTEGER NOT NULL,
    campo_modificado VARCHAR(100) NOT NULL,
    valor_anterior TEXT,
    valor_nuevo TEXT,
    motivo TEXT,
    modificado_por INTEGER NOT NULL REFERENCES seguridad.usuarios(usuario_id),
    fecha_modificacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    aprobado_por INTEGER REFERENCES seguridad.usuarios(usuario_id),
    fecha_aprobacion TIMESTAMP
);

COMMENT ON TABLE auditoria.historial_cambios IS 'Historial de modificaciones a datos financieros';

-- ========================================================
-- INDICES PARA RENDIMIENTO
-- ========================================================

CREATE INDEX IF NOT EXISTS idx_usuarios_email ON seguridad.usuarios(email);
CREATE INDEX IF NOT EXISTS idx_usuarios_cedula ON seguridad.usuarios(cedula);
CREATE INDEX IF NOT EXISTS idx_sesiones_usuario ON seguridad.sesiones(usuario_id);
CREATE INDEX IF NOT EXISTS idx_sesiones_activa ON seguridad.sesiones(activa);
CREATE INDEX IF NOT EXISTS idx_notif_usuario ON seguridad.notificaciones(usuario_id);
CREATE INDEX IF NOT EXISTS idx_notif_leido ON seguridad.notificaciones(leido);
CREATE INDEX IF NOT EXISTS idx_notif_tipo ON seguridad.notificaciones(tipo_notificacion);
CREATE INDEX IF NOT EXISTS idx_notif_prioridad ON seguridad.notificaciones(prioridad);
CREATE INDEX IF NOT EXISTS idx_notif_usuario_leido ON seguridad.notificaciones(usuario_id, leido);

CREATE INDEX IF NOT EXISTS idx_empresas_ruc ON empresas.empresas(ruc);
CREATE INDEX IF NOT EXISTS idx_periodos_empresa ON financiero.periodos_fiscales(empresa_id);
CREATE INDEX IF NOT EXISTS idx_periodos_año ON financiero.periodos_fiscales("año");
CREATE INDEX IF NOT EXISTS idx_cargas_usuario ON financiero.cargas(usuario_id);
CREATE INDEX IF NOT EXISTS idx_cargas_empresa ON financiero.cargas(empresa_id);
CREATE INDEX IF NOT EXISTS idx_cargas_periodo ON financiero.cargas(periodo_id);
CREATE INDEX IF NOT EXISTS idx_cargas_estado ON financiero.cargas(estado);
CREATE INDEX IF NOT EXISTS idx_cargas_fecha ON financiero.cargas(fecha_carga DESC);
CREATE INDEX IF NOT EXISTS idx_cargas_empresa_periodo ON financiero.cargas(empresa_id, periodo_id);
CREATE INDEX IF NOT EXISTS idx_estado_sit_carga ON financiero.estado_situacion(carga_id);
CREATE INDEX IF NOT EXISTS idx_estado_res_carga ON financiero.estado_resultados(carga_id);

CREATE INDEX IF NOT EXISTS idx_ratios_carga ON analisis.ratios_financieros(carga_id);
CREATE INDEX IF NOT EXISTS idx_reportes_empresa ON analisis.reportes(empresa_id);

CREATE INDEX IF NOT EXISTS idx_fraude_carga ON machine_learning.resultados_fraude(carga_id);
CREATE INDEX IF NOT EXISTS idx_alertas_empresa ON machine_learning.alertas(empresa_id);
CREATE INDEX IF NOT EXISTS idx_alertas_estado ON machine_learning.alertas(estado);
CREATE INDEX IF NOT EXISTS idx_alertas_severidad ON machine_learning.alertas(severidad);
CREATE INDEX IF NOT EXISTS idx_alertas_empresa_estado ON machine_learning.alertas(empresa_id, estado);

CREATE INDEX IF NOT EXISTS idx_logs_usuario ON auditoria.logs(usuario_id);
CREATE INDEX IF NOT EXISTS idx_logs_tabla ON auditoria.logs(tabla_afectada);
CREATE INDEX IF NOT EXISTS idx_logs_timestamp ON auditoria.logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_historial_tabla ON auditoria.historial_cambios(tabla_origen);
CREATE INDEX IF NOT EXISTS idx_historial_usuario ON auditoria.historial_cambios(modificado_por);

-- ========================================================
-- VISTAS
-- ========================================================

CREATE OR REPLACE VIEW analisis.v_empresas_ultimo_analisis AS
SELECT 
    e.empresa_id,
    e.nombre,
    e.ruc,
    c.carga_id,
    c.fecha_carga,
    rf.es_fraude,
    rf.probabilidad_fraude,
    rf.nivel_riesgo
FROM empresas.empresas e
LEFT JOIN financiero.cargas c ON e.empresa_id = c.empresa_id
LEFT JOIN machine_learning.resultados_fraude rf ON c.carga_id = rf.carga_id
WHERE c.carga_id = (
    SELECT MAX(carga_id) 
    FROM financiero.cargas 
    WHERE empresa_id = e.empresa_id
);

COMMENT ON VIEW analisis.v_empresas_ultimo_analisis IS 'Vista consolidada del ultimo analisis de cada empresa';

CREATE OR REPLACE VIEW machine_learning.v_alertas_pendientes AS
SELECT 
    a.alerta_id,
    a.tipo_alerta,
    a.severidad,
    a.titulo,
    e.nombre as empresa,
    a.fecha_deteccion,
    u.nombre || ' ' || u.apellido as asignado_a
FROM machine_learning.alertas a
JOIN empresas.empresas e ON a.empresa_id = e.empresa_id
LEFT JOIN seguridad.usuarios u ON a.asignado_a = u.usuario_id
WHERE a.estado = 'Pendiente'
ORDER BY a.severidad DESC, a.fecha_deteccion DESC;

COMMENT ON VIEW machine_learning.v_alertas_pendientes IS 'Vista de alertas pendientes de resolucion';
