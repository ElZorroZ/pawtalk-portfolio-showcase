# Seleccion de Contenido (Portfolio-Safe)

## Incluido

1. Infraestructura de chat en tiempo real
- Connection manager con canales + conexiones globales por usuario
- Keepalive ping/pong y limpieza de sockets rotos

2. Seguridad y autenticacion
- Utilidades JWT (access/refresh) y validacion de claims
- Cliente HTTP con refresh token y cola de reintentos

3. Caching
- Pool Redis singleton en backend
- Cache IndexedDB para historial/lista de chats en frontend

4. Estado e integracion
- Slice de Redux para chat en tiempo real
- Provider WS para web/mobile con reconexion controlada

## Excluido por criticidad o seguridad

- Variables de entorno reales (.env, credenciales, secretos JWT/OAuth)
- Endpoints internos con reglas de negocio sensibles (matching, moderacion, anti abuso)
- Scripts de despliegue, infraestructura y configuraciones de produccion
- Datos de usuarios, URLs privadas y archivos de claves

## Objetivo

Demostrar arquitectura, criterio tecnico y calidad de implementacion sin comprometer seguridad ni propiedad operativa del sistema principal.
