# 🚀 DEPLOYMENT CHECKLIST - ORGTRACK

## Pre-Deployment Verification

Antes de ejecutar `docker-compose up`, verifica estos puntos críticos:

---

### ✅ Archivos de Configuración Docker

```bash
# Verificar que existen todos los archivos necesarios
ls -la docker/nginx/default.conf
ls -la docker/api/Dockerfile
ls -la docker/api/entrypoint.sh
ls -la docker-compose.yml
```

**Resultado esperado:** Todos los archivos deben existir

---

### ✅ Permisos de Entrypoint

```bash
# El entrypoint DEBE ser ejecutable
chmod +x docker/api/entrypoint.sh
```

---

### ✅ Variables de Entorno

```bash
# Verificar que .env existe o copiar desde .env.example
cp .env.example .env  # Si no existe .env

# Verificar contenido
cat .env
```

**Variables críticas:**
- `MSSQL_PASSWORD` - Password de SQL Server
- `MONGO_PASSWORD` - Password de MongoDB
- `JWT_SECRET` - Secret para JWT tokens

---

### ✅ Node Modules (CRÍTICO)

```bash
# Instalar dependencias en el HOST (NO en Docker)
npm install

# Verificar que node_modules existe
ls -la node_modules/
```

**⚠️ IMPORTANTE:** En desarrollo, node_modules debe instalarse en Windows/macOS, NO en el contenedor Docker.

---

## Deployment Steps

### 1. Detener contenedores antiguos
```bash
docker-compose down
```

### 2. Limpiar imágenes antiguas (opcional)
```bash
docker rmi orgtrack-api orgtrack-nginx 2>/dev/null || true
```

### 3. Construir imágenes nuevas
```bash
docker-compose build --no-cache
```

**Tiempo esperado:** 2-5 minutos

### 4. Iniciar servicios
```bash
docker-compose up -d
```

### 5. Monitorear logs
```bash
# Ver todos los logs
docker-compose logs -f

# Ver logs específicos
docker-compose logs -f api
docker-compose logs -f nginx
```

**Buscar en logs:**
- ✅ "SQL Server is ready!"
- ✅ "MongoDB is ready!"
- ✅ "OrgTrack API initialization complete!"
- ✅ "Starting Node.js server..."
- ✅ "Servidor corriendo en el puerto 3000"

---

## Post-Deployment Verification

### ✅ 1. Verificar Estado de Servicios

```bash
docker-compose ps
```

**Resultado esperado:**
```
NAME                  STATUS              PORTS
orgtrack-api          Up (healthy)        3000/tcp
orgtrack-nginx        Up (healthy)        0.0.0.0:8000->80/tcp
orgtrack-sqlserver    Up (healthy)        0.0.0.0:1433->1433/tcp
orgtrack-mongodb      Up (healthy)        0.0.0.0:27017->27017/tcp
```

**⏱️ Nota:** SQL Server puede tardar 60-120 segundos en estar "healthy"

---

### ✅ 2. Probar Health Checks

**Nginx Health (nativo):**
```bash
curl http://localhost:8000/health
```

**Respuesta esperada:**
```
healthy
```

**API Health (con verificación DBs):**
```bash
curl http://localhost:8000/api/health
```

**Respuesta esperada:**
```json
{
  "status": "ok",
  "timestamp": "2025-12-04T...",
  "service": "OrgTrack API",
  "checks": {
    "sqlserver": "connected",
    "mongodb": "connected"
  }
}
```

---

### ✅ 3. Probar Endpoints de API

```bash
# Test endpoint
curl http://localhost:8000/api/auth/test

# Root endpoint
curl http://localhost:8000/

# SQL test endpoint
curl http://localhost:8000/api/test-sql
```

**Resultado esperado:** Todos deben retornar respuestas válidas (no errores 502/503)

---

### ✅ 4. Verificar Healthchecks Internos

```bash
# Inspeccionar healthcheck de API
docker inspect orgtrack-api --format='{{json .State.Health}}' | jq

# Inspeccionar healthcheck de Nginx
docker inspect orgtrack-nginx --format='{{json .State.Health}}' | jq
```

**Resultado esperado:** `"Status": "healthy"`

---

### ✅ 5. Verificar Logs sin Errores

```bash
# Últimas 50 líneas de cada servicio
docker-compose logs --tail=50 api
docker-compose logs --tail=50 nginx
docker-compose logs --tail=50 sqlserver
docker-compose logs --tail=50 mongodb
```

**Buscar:** NO debe haber errores críticos (puede haber warnings iniciales de SQL Server)

---

## Troubleshooting Guide

### ❌ Problema: API no pasa healthcheck

**Síntomas:**
```bash
docker-compose ps
# orgtrack-api    Up (unhealthy)
```

**Diagnóstico:**
```bash
# Ver logs de API
docker-compose logs -f api

# Verificar si node_modules existe
docker-compose exec api ls -la /app/node_modules
```

**Soluciones:**
1. Si falta node_modules:
   ```bash
   npm install  # En el host, NO en Docker
   docker-compose restart api
   ```

2. Si las DBs no están listas:
   ```bash
   # Esperar 60-120 segundos adicionales
   docker-compose ps  # Verificar que sqlserver y mongodb estén (healthy)
   ```

3. Si el endpoint /api/health falla:
   ```bash
   # Probar directamente en el contenedor
   docker-compose exec api curl -f http://localhost:3000/api/health
   ```

---

### ❌ Problema: Nginx retorna 502 Bad Gateway

**Causa:** API no está lista o no responde

**Solución:**
```bash
# 1. Verificar que API esté healthy
docker-compose ps api

# 2. Ver logs de Nginx
docker-compose logs nginx

# 3. Probar conexión desde Nginx a API
docker-compose exec nginx wget -O- http://api:3000/api/health
```

---

### ❌ Problema: Puerto 8000 ya está en uso

**Diagnóstico:**
```bash
# Windows
netstat -ano | findstr :8000

# Linux/Mac
lsof -i :8000
```

**Solución:**
```bash
# Opción 1: Matar proceso que usa puerto 8000
# Windows:
taskkill /PID <PID> /F

# Linux/Mac:
kill -9 <PID>

# Opción 2: Cambiar puerto en docker-compose.yml
# Editar línea 62: "8001:80"
```

---

### ❌ Problema: SQL Server no inicia

**Síntomas:**
```bash
docker-compose logs sqlserver
# Error: SQL Server failed to start
```

**Soluciones:**
1. Aumentar memoria de Docker (mínimo 4GB)
2. Verificar que no hay otro SQL Server corriendo en puerto 1433
3. Limpiar volumen:
   ```bash
   docker-compose down -v
   docker-compose up -d
   ```

---

## Performance Benchmarks

Después del deployment, verifica estos tiempos:

| Métrica | Tiempo Esperado | Comando |
|---------|-----------------|---------|
| **Build time** | 2-5 minutos | `docker-compose build` |
| **Start time** | 60-120 segundos | `docker-compose up -d` |
| **API healthcheck** | 30-40 segundos | Primera vez que pasa a (healthy) |
| **Request /api/health** | <100ms | `curl http://localhost:8000/api/health` |
| **Request /health** | <10ms | `curl http://localhost:8000/health` |

---

## Final Verification Matrix

| Check | Command | Expected Result | Status |
|-------|---------|-----------------|--------|
| Todos los servicios UP | `docker-compose ps` | 4 servicios running | ☐ |
| Todos los servicios HEALTHY | `docker-compose ps` | (healthy) en todos | ☐ |
| Puerto 8000 responde | `curl localhost:8000/health` | "healthy" | ☐ |
| API health OK | `curl localhost:8000/api/health` | JSON con status ok | ☐ |
| API test endpoint | `curl localhost:8000/api/auth/test` | JSON response | ☐ |
| SQL Server conectado | Ver /api/health | sqlserver: connected | ☐ |
| MongoDB conectado | Ver /api/health | mongodb: connected | ☐ |
| Logs sin errores | `docker-compose logs` | No hay errores críticos | ☐ |
| Nginx security headers | `curl -I localhost:8000` | X-Frame-Options, CSP | ☐ |

---

## 🎯 Success Criteria

El deployment es exitoso cuando:

- ✅ Todos los servicios muestran `Up (healthy)`
- ✅ `/health` retorna 200 con "healthy"
- ✅ `/api/health` retorna 200 con JSON correcto
- ✅ Al menos 3 endpoints de API funcionan correctamente
- ✅ Logs no muestran errores críticos
- ✅ Healthchecks pasan consistentemente (no intermitentes)

---

## 📞 Support

Si después de seguir este checklist aún tienes problemas:

1. Recolecta logs: `docker-compose logs > debug.log`
2. Recolecta estado: `docker-compose ps > status.txt`
3. Verifica configuración vs proyecto Helpdesk
4. Revisa `DOCKER_CONFIGURATION.md` para troubleshooting adicional

---

**¡Listo para deployment!** 🚀

Una vez completado el checklist, tu aplicación estará lista para Google Cloud Load Balancer.
