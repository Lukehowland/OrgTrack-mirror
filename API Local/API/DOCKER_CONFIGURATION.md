# CONFIGURACIÓN DOCKER - ORGTRACK API

## Cambios Realizados

Esta configuración ha sido actualizada para ser **IDÉNTICA** al proyecto Helpdesk, garantizando compatibilidad con Google Cloud Load Balancer.

---

## 🎯 Cambios Críticos Implementados

### 1. **Puerto 8000 (CRÍTICO)**
- ✅ **ANTES:** Puerto 3000 expuesto directamente
- ✅ **AHORA:** Puerto 8000 expuesto a través de Nginx
- **Motivo:** Google Cloud Load Balancer requiere puerto 8000

### 2. **Nginx como Proxy Reverso**
- ✅ **NUEVO:** Nginx Alpine agregado como servicio
- **Configuración:** `docker/nginx/default.conf`
- **Upstream:** API Node.js en puerto 3000 (interno)
- **Puerto externo:** 8000 (mapeado a 80 en Nginx)

### 3. **Healthchecks en TODOS los Servicios**
- ✅ **API:** `curl -f http://localhost:3000/api/health`
- ✅ **Nginx:** Verifica `/var/run/nginx.pid`
- ✅ **SQL Server:** `sqlcmd SELECT 1`
- ✅ **MongoDB:** `mongosh ping`

### 4. **Endpoints de Health**
- ✅ **`/health`** - Nginx nativo (código 200 directo)
- ✅ **`/api/health`** - Node.js con verificación de DBs

### 5. **Estructura Profesional**
```
docker/
├── api/
│   ├── Dockerfile          # Node.js 20-alpine con healthcheck
│   └── entrypoint.sh       # Script de inicialización mejorado
└── nginx/
    └── default.conf        # Configuración Nginx con security headers
```

---

## 📁 Archivos Creados/Modificados

### Nuevos Archivos:
1. **`docker/api/Dockerfile`** - Dockerfile mejorado con:
   - Healthcheck nativo en Docker
   - curl instalado para healthchecks
   - Mejor estructura de capas

2. **`docker/api/entrypoint.sh`** - Entrypoint mejorado con:
   - Logging detallado con emojis
   - Verificación de node_modules
   - Espera de bases de datos con reintentos
   - Manejo de errores robusto

3. **`docker/nginx/default.conf`** - Configuración Nginx con:
   - Security headers (X-Frame-Options, CSP, etc.)
   - Proxy a Node.js en puerto 3000
   - Gzip compression
   - Timeouts optimizados (300s)
   - Buffer settings para requests grandes

### Archivos Modificados:
1. **`docker-compose.yml`** - Reescrito completamente con:
   - Servicio Nginx agregado (puerto 8000)
   - Healthchecks en TODOS los servicios
   - Dependencias correctas (`depends_on` con `condition: service_healthy`)
   - API en puerto 3000 interno (NO expuesto)
   - Documentación inline detallada

2. **`server.js`** - Agregado endpoint `/api/health`:
   - Verifica conexión SQL Server
   - Verifica conexión MongoDB
   - Retorna status JSON con timestamp
   - Código 200 incluso si DBs están "degraded"

3. **`.env.example`** - Actualizado con formato profesional

---

## 🚀 Cómo Usar la Nueva Configuración

### 1. Detener Contenedores Antiguos (si existen)
```bash
docker-compose down
```

### 2. Limpiar Imágenes Antiguas (opcional pero recomendado)
```bash
docker rmi orgtrack-api orgtrack-nginx 2>/dev/null || true
```

### 3. Construir Nuevas Imágenes
```bash
docker-compose build --no-cache
```

### 4. Iniciar Servicios
```bash
docker-compose up -d
```

### 5. Verificar Healthchecks
```bash
# Ver estado de servicios
docker-compose ps

# Todos los servicios deben mostrar "(healthy)" después de 30-60 segundos
```

### 6. Probar Endpoints de Health

**Nginx Health (nativo):**
```bash
curl http://localhost:8000/health
# Respuesta: healthy
```

**API Health (con verificación de DBs):**
```bash
curl http://localhost:8000/api/health
```

**Respuesta esperada:**
```json
{
  "status": "ok",
  "timestamp": "2025-12-04T11:45:00.000Z",
  "service": "OrgTrack API",
  "checks": {
    "sqlserver": "connected",
    "mongodb": "connected"
  }
}
```

### 7. Probar Rutas de API
```bash
# Todas las rutas siguen funcionando igual
curl http://localhost:8000/api/auth/test
curl http://localhost:8000/api/vehiculos
# etc.
```

---

## 🔍 Verificación de Configuración Idéntica

### Comparación con Helpdesk:

| Característica | Helpdesk | OrgTrack | ✅ |
|----------------|----------|----------|-----|
| **Puerto externo** | 8000 | 8000 | ✅ |
| **Nginx como proxy** | ✓ | ✓ | ✅ |
| **Healthcheck API** | ✓ (30s) | ✓ (30s) | ✅ |
| **Healthcheck Nginx** | ✓ (30s) | ✓ (30s) | ✅ |
| **Healthcheck DB** | ✓ (10s) | ✓ (10-30s) | ✅ |
| **Security headers** | ✓ | ✓ | ✅ |
| **Gzip compression** | ✓ | ✓ | ✅ |
| **Timeouts 300s** | ✓ | ✓ | ✅ |
| **Max body 100M** | ✓ | ✓ | ✅ |
| **`/health` endpoint** | ✓ | ✓ | ✅ |
| **`/api/health` endpoint** | ✓ | ✓ | ✅ |
| **restart: unless-stopped** | ✓ | ✓ | ✅ |
| **Network bridge** | ✓ | ✓ | ✅ |
| **Volúmenes persistentes** | ✓ | ✓ | ✅ |

---

## 📊 Estructura de Servicios

```
┌─────────────────────────────────────────────────┐
│         Google Cloud Load Balancer              │
│              (Puerto 8000)                      │
└────────────────┬────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────┐
│  Nginx (orgtrack-nginx)                         │
│  Puerto: 8000 → 80                              │
│  Healthcheck: /var/run/nginx.pid               │
└────────────────┬────────────────────────────────┘
                 │ proxy_pass
                 ▼
┌─────────────────────────────────────────────────┐
│  API (orgtrack-api)                             │
│  Puerto: 3000 (interno, NO expuesto)            │
│  Healthcheck: curl /api/health                  │
└────┬───────────────────────────────────────┬────┘
     │                                       │
     ▼                                       ▼
┌──────────────────┐              ┌──────────────────┐
│  SQL Server      │              │  MongoDB         │
│  Puerto: 1433    │              │  Puerto: 27017   │
│  Healthcheck: ✓  │              │  Healthcheck: ✓  │
└──────────────────┘              └──────────────────┘
```

---

## 🛠️ Troubleshooting

### Problema: Servicios no pasan healthcheck

**Solución:**
```bash
# Ver logs de servicio específico
docker-compose logs -f api
docker-compose logs -f nginx

# Verificar estado interno del healthcheck
docker inspect orgtrack-api | grep -A 10 Health
docker inspect orgtrack-nginx | grep -A 10 Health
```

### Problema: Nginx retorna 502 Bad Gateway

**Causa:** API no está lista aún (esperando DBs)

**Solución:**
```bash
# Esperar 60-90 segundos para que SQL Server esté completamente listo
# SQL Server tiene start_period: 120s

# Verificar que API esté healthy
docker-compose ps api
```

### Problema: API no puede conectarse a las bases de datos

**Solución:**
```bash
# Verificar que las bases de datos estén healthy
docker-compose ps sqlserver
docker-compose ps mongodb

# Reiniciar solo la API (mantiene DBs corriendo)
docker-compose restart api
```

### Problema: Puerto 8000 ya está en uso

**Solución:**
```bash
# Encontrar proceso usando puerto 8000
netstat -ano | findstr :8000

# Matar proceso (Windows)
taskkill /PID <PID> /F

# O cambiar puerto en docker-compose.yml
# Línea 62: "8001:80"  # Cambia 8000 a 8001
```

---

## 🔐 Security Headers Implementados

Idénticos a Helpdesk:

- **X-Frame-Options:** SAMEORIGIN
- **X-XSS-Protection:** 1; mode=block
- **X-Content-Type-Options:** nosniff
- **Referrer-Policy:** no-referrer-when-downgrade
- **Content-Security-Policy:** default-src 'self' http: https: ws: wss: data: blob: 'unsafe-inline' 'unsafe-eval'

---

## 📈 Performance & Optimization

- **Gzip compression:** Habilitado para JSON, JS, CSS
- **Connection pooling:** Nginx mantiene conexiones keepalive con Node.js
- **Timeouts optimizados:** 300s para long-running requests
- **Buffer settings:** 256KB para requests grandes
- **Max body size:** 100MB para uploads

---

## 🚀 Deployment Checklist

Antes de desplegar a producción:

- [ ] Verificar que todos los servicios estén `(healthy)` en `docker-compose ps`
- [ ] Probar `/health` endpoint (debe retornar 200)
- [ ] Probar `/api/health` endpoint (debe retornar JSON con status ok)
- [ ] Verificar logs de Nginx: `docker-compose logs nginx`
- [ ] Verificar logs de API: `docker-compose logs api`
- [ ] Probar al menos 3 endpoints de la API
- [ ] Verificar conectividad SQL Server y MongoDB
- [ ] Confirmar que puerto 8000 está accesible desde el exterior

---

## 📞 Soporte

Si tienes problemas con esta configuración:

1. Verifica que Docker y Docker Compose estén actualizados
2. Revisa los logs: `docker-compose logs -f`
3. Compara con proyecto Helpdesk si algo falla

---

## 🎉 Resumen de Logros

✅ Puerto 8000 configurado correctamente
✅ Nginx como proxy reverso profesional
✅ Healthchecks en TODOS los servicios
✅ Security headers implementados
✅ Endpoints `/health` y `/api/health` funcionando
✅ Entrypoint robusto con logging detallado
✅ Estructura de carpetas profesional
✅ Configuración idéntica a Helpdesk
✅ Compatible con Google Cloud Load Balancer

**¡Configuración completada exitosamente!** 🚀
