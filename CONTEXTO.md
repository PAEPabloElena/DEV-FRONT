# Contexto del proyecto

Este archivo resume el estado conocido del proyecto para retomar trabajo en futuras sesiones. Actualízalo cuando cambien la arquitectura, los contratos de API o las decisiones importantes.

## Proyecto

- Aplicación frontend llamada `mi-aplicacion-front`, creada con Angular 22 y TypeScript.
- Usa componentes standalone, Angular Router, formularios reactivos, signals y RxJS.
- Incluye renderizado del lado del servidor mediante Angular SSR/Express.
- Gestor de paquetes: npm (`packageManager: npm@11.19.1`).
- Comandos: `npm start` para desarrollo, `npm run build` para compilar y `npm test` para pruebas.
- El README es el texto inicial generado por Angular CLI; no documenta todavía el producto.

## Funcionalidad y estructura observadas

- `src/app/pages/login`: inicio de sesión.
- `src/app/pages/index`: área principal autenticada y contenedora de páginas.
- `src/app/pages/users`: listado y gestión de usuarios.
- `src/app/pages/ui-demo`: página de demostración de componentes.
- `src/app/shared/components`: biblioteca UI propia: botón, input, checkbox, select, modal, tabla, datepicker y toast.
- `src/app/services`: servicios de autenticación, usuarios, roles y menú.
- `src/app/guards/auth.guard.ts`: redirige a `/login` si no hay sesión.
- `src/app/interceptors/auth.interceptor.ts`: añade Bearer token a peticiones `/api` (excepto login) y cierra sesión ante HTTP 401.

## Rutas

- `/login`: pantalla de acceso.
- `/index`: zona protegida; contiene `users` y `ui-demo`.
- `/ui-demo`: también está disponible como ruta superior sin guard.
- La ruta raíz redirige a `/login`.

## API y sesión (según el código actual)

- Las llamadas usan rutas relativas `/api/...`; el código comenta que el proxy de desarrollo las dirige a la API.
- `POST /api/Auth/login`: envía `{ usuario, password }`; el servicio extrae usuario, token y roles de la respuesta o claims JWT.
- `GET /api/Usuarios`, `POST /api/Usuarios` (requiere `{ email, nombre, password, estado, roles }` y permiso `usuarios.crear`), `PUT /api/Usuarios/{email}`, `PUT /api/Usuarios/{email}/password`, `DELETE /api/Usuarios/{email}`.
- `GET /api/Roles`, `GET /api/Menu`, `GET /api/Menu/{id}/submenu`.
- La sesión se guarda en `sessionStorage` bajo `session-user`, `session-token` y `session-roles`.
- La pantalla de usuarios usa email como identificador, permite CRUD y muestra acciones de edición/borrado si el rol es `administrador` o `admin`.
- Los DTO de usuario traducen `nombre` de la API a `name` en frontend.

## Archivo abierto al crear este contexto

`src/app/shared/components/ui-select/ui-select.ts`: componente `UiSelect`, compatible con formularios mediante `ControlValueAccessor`; define opciones tipadas, placeholder, hint, tamaño, requerido y mensajes de error. Mantiene el valor pendiente con signal para que la selección se recalcule cuando llegan las opciones.

## Pendientes de confirmar

- El propósito/nombre funcional de la aplicación y sus usuarios objetivo.
- URL, configuración y contrato real de la API, incluido el formato exacto de login y roles.
- Reglas de negocio que no estén expresadas en el código.
- La tarea activa al retomar: al crear este archivo no se había solicitado ningún cambio funcional.

## Cómo retomar

Al comenzar una sesión, leer primero este archivo y revisar los archivos implicados en la tarea nueva. Tratar el código como fuente de verdad si contradice este resumen y actualizar este documento cuando haya decisiones duraderas nuevas.
