# PawTalk Portfolio Showcase (Safe Edition)

Este repositorio contiene ejemplos tecnicos inspirados en mi trabajo real en PawTalk,
curados para portfolio y sin informacion sensible ni logica critica de negocio.

## Que demuestra

- Backend con arquitectura de mensajeria en tiempo real con WebSockets
- Autenticacion basada en OAuth + JWT (flujo y utilidades)
- Cache en Redis para acelerar lecturas y reducir carga
- Cliente web/mobile con reconexion WS y estado global de chat
- Cache local en IndexedDB para experiencia offline-friendly
- Integracion frontend-backend con refresh token y cola de reintentos

## Importante

- Codigo despersonalizado: sin secretos, sin endpoints privados reales, sin datos de usuarios
- Estructura orientada a mostrar criterio tecnico y patrones de implementacion
- No incluye activos, llaves, credenciales ni configuraciones de produccion

## Estructura

- backend/: ejemplos de seguridad, WS y cache
- frontend/: ejemplos de cliente HTTP, estado de chat y cache local

## Autor

Thiago (ElZorroZ)
