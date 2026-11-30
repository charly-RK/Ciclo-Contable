-- ========================================================
-- Database Initialization Script for PostgreSQL
-- Sistema de Analisis de Estados Financieros y Deteccion de Fraude
-- Run as PostgreSQL superuser (postgres)
-- ========================================================

CREATE DATABASE ciclocontable
    WITH 
    OWNER = postgres
    ENCODING = 'UTF8'
    LC_COLLATE = 'C'
    LC_CTYPE = 'C'
    TABLESPACE = pg_default
    CONNECTION LIMIT = -1;

\connect ciclocontable;

COMMENT ON DATABASE ciclocontable IS 'Base de datos para el sistema de analisis de estados financieros y deteccion de fraudes con ML';
