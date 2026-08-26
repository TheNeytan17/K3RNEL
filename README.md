# K3RNEL

![Angular](https://img.shields.io/badge/Angular-21.2-DD0031?logo=angular&logoColor=white)
![Express](https://img.shields.io/badge/Express-5.2-000000?logo=express&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7.8-2D3748?logo=prisma&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-MariaDB--compatible-4479A1?logo=mysql&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT-000000?logo=jsonwebtokens&logoColor=white)

> Plataforma web de agendado de citas para especialistas en implantes biónicos, prótesis y mejoras cibernéticas — con estética *cyberpunk* de neón sobre fondo oscuro.

**Autor y creador:** Neitan Morales

---

## Tabla de contenidos

1. [Sobre el proyecto](#sobre-el-proyecto)
2. [Funcionalidades](#funcionalidades)
3. [Stack tecnológico](#stack-tecnológico)
4. [Arquitectura](#arquitectura)
5. [Estructura del repositorio](#estructura-del-repositorio)
6. [Requisitos previos](#requisitos-previos)
7. [Instalación](#instalación)
8. [Variables de entorno](#variables-de-entorno)
9. [Comandos disponibles](#comandos-disponibles)
10. [Referencia de la API](#referencia-de-la-api)
11. [Roles y permisos](#roles-y-permisos)
12. [Roadmap](#roadmap)
13. [Problemas conocidos](#problemas-conocidos)
14. [Licencia](#licencia)

---

## Sobre el proyecto

K3RNEL conecta a **profesionales** (cirujanos-rigger, operadores de mejoras corporales) con **clientes** que buscan instalarse o mantener implantes cibernéticos. El cliente explora un catálogo de ciberware con hologramas anatómicos interactivos, arma su *loadout* de implantes y reserva una cita con el especialista y horario de su preferencia.

El sistema gestiona el ciclo completo de la cita: solicitud, aceptación o rechazo por parte del profesional, historial de cambios de estado, valoraciones post-servicio (`Review`) y cálculo automático del precio total (servicio base + implantes asociados).

### Módulos principales

| Módulo | Descripción |
| --- | --- |
| Catálogo de ciberware | Grilla proporcional de implantes con cards compactas, holograma anatómico interactivo (`BodyHologramTall.jpg`) y hotspots clickeables por zona del cuerpo |
| Armado de cita (*loadout handoff*) | El catálogo envía los implantes seleccionados al formulario de reserva vía query params; chips removibles, filtrado de servicios elegibles y panel de resumen con subtotal + total en tiempo real |
| Citas | Estados `PENDING → ACCEPTED / REJECTED / CANCELLED / COMPLETED`, historial auditable de cambios, validación anti-solapamiento del horario del profesional |
| Perfiles profesionales | Perfiles con especialidades, categorías, agenda propia y reportes |
| Configuración de usuario | Página self-service para editar nombre/teléfono y cambiar contraseña con verificación de la actual |
| Internacionalización | Español e inglés vía Transloco, incluyendo títulos de página traducidos dinámicamente |

---

## Stack tecnológico

### Frontend (`APP/`) — Angular

| Tecnología | Versión | Uso |
| --- | --- | --- |
| Angular | ^21.2 | Framework SPA (standalone por defecto, OnPush, signals) |
| TypeScript | ~5.x | Lenguaje |
| Transloco (`@jsverse/transloco`) | ^8.4 | i18n (es/en) + títulos de página |
| Angular Material + CDK | ^21.2 | Componentes base |
| Schedule-X | ^4.x | Calendario de agenda |
| Chart.js + ng2-charts + jsPDF | ^4 / ^10 / ^4 | Gráficos y reportes PDF |
| ngx-sonner | ^3.1 | Notificaciones toast |
| RxJS | ~7.8 | Reactividad HTTP |

### Backend (`API/`) — Node.js

| Tecnología | Versión | Uso |
| --- | --- | --- |
| Express | ^5.2 | Servidor HTTP REST |
| TypeScript | ~5.x | Lenguaje |
| Prisma + `@prisma/adapter-mariadb` | ^7.8 | ORM con driver adapter para MySQL/MariaDB |
| zod | ^4.4 | Validación de DTOs por esquema |
| jsonwebtoken | ^9.0 | Autenticación JWT Bearer |
| bcryptjs | ^3.0 | Hash de contraseñas (costo 10) |
| multer | ^2.2 | Carga de imágenes |
| winston (+ daily-rotate-file) | ^3.19 | Logging con rotación diaria |
| morgan | ^1.10 | Request logging en desarrollo |

Base de datos: **MySQL / MariaDB** (esquema gestionado por migraciones de Prisma).

---

## Arquitectura

Monorepo de dos aplicaciones desplegables e independientes:

```mermaid
flowchart LR
    subgraph APP["APP - Angular 21 SPA"]
        UI["Pages + Shared components"]
        CORE["Core: models, services, interceptors"]
        UI --> CORE
    end
    subgraph API["API - Express 5"]
        R["Routes"] --> C["Controllers"]
        C --> S["Services"]
        V["zod validateRequest"] -.-> R
        A["authenticateToken"] -.-> R
        S --> P["Prisma Client"]
    end
    DB[("MySQL / MariaDB")]
    FS[("assets/uploads")]
    CORE -- "HTTP + JWT Bearer" --> R
    P --> DB
    API -- "/images static" --> FS
```

Capas del backend: `routes → controllers → services → prisma`. Los DTOs se validan con esquemas zod antes de llegar al controlador y la identidad del usuario autenticado se extrae siempre del token, nunca del body.

---

## Estructura del repositorio

```
K3RNEL/
├── APP/                          # Frontend Angular 21
│   ├── src/app/
│   │   ├── pages/                # Vistas por módulo (cyberware, appointment, perfil, settings...)
│   │   ├── shared/components/    # header-profile, appointment-form, body-skeleton...
│   │   ├── core/
│   │   │   ├── models/           # Interfaces de dominio
│   │   │   ├── services/         # Servicios HTTP (auth, user, appointment...)
│   │   │   ├── interceptors/     # auth.interceptor (Bearer), http-error.interceptor (toasts)
│   │   │   └── title/            # TitleStrategy traducida
│   │   └── environments/
│   └── public/i18n/              # es.json / en.json (paridad estricta de claves)
├── API/                          # Backend Express 5
│   ├── src/
│   │   ├── routes/               # Un router por recurso
│   │   ├── controllers/
│   │   ├── services/             # Lógica de negocio + reglas de dominio
│   │   ├── dtos/                 # Esquemas zod
│   │   ├── middlewares/          # auth, validate-request, async-handler, error
│   │   └── config/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   └── assets/uploads/           # Imágenes servidas en /images
└── AGENTS.md                     # Convenciones para agentes de código
```

---

## Requisitos previos

| Herramienta | Versión recomendada |
| --- | --- |
| Node.js | >= 20 LTS (desarrollado con v26) |
| npm | >= 10 |
| MySQL o MariaDB | 8.x / 10.x corriendo localmente o accesible por red |

---

## Instalación

```bash
# 1. Clonar el repositorio
git clone <url-del-repo>
cd K3RNEL

# 2. Instalar dependencias del backend
cd API
npm install

# 3. Configurar variables de entorno (ver sección siguiente)
cp .env.example .env   # o crear .env manualmente

# 4. Aplicar migraciones y poblar la base de datos con datos demo
npx prisma migrate deploy
npx prisma db seed

# 5. Generar el cliente de Prisma (si no se generó con migrate)
npx prisma generate

# 6. Instalar dependencias del frontend
cd ../APP
npm install
```

### Ejecutar en desarrollo

```bash
# Terminal 1 — API en http://localhost:3000
cd API && npm run dev

# Terminal 2 — APP en http://localhost:4200
cd APP && npm start
```

---

## Variables de entorno

### `API/.env`

| Variable | Descripción | Ejemplo |
| --- | --- | --- |
| `DATABASE_HOST` | Host de MySQL | `localhost` |
| `DATABASE_PORT` | Puerto de MySQL | `3306` |
| `DATABASE_USER` | Usuario de la base | `k3rnel_user` |
| `DATABASE_PASSWORD` | Contraseña | `********` |
| `DATABASE_NAME` | Nombre de la base | `k3rnel` |
| `DATABASE_URL` | URL completa usada por Prisma CLI/migraciones | `mysql://user:pass@host:3306/k3rnel` |
| `PORT` | Puerto del servidor Express | `3000` |
| `JWT_SECRET` | Secreto de firma de tokens JWT | cadena aleatoria larga |

> [!IMPORTANT] Define siempre `JWT_SECRET` en producción. El código incluye un fallback hardcodeado solo para desarrollo.

### `APP/src/environments/environment.development.ts`

```ts
export const environment = {
    production: false,
    apiUrl: 'http://localhost:3000',
    imageUrl: 'http://localhost:3000/images',
};
```

---

## Comandos disponibles

### API

| Comando | Acción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con nodemon + tsx (hot reload) |
| `npm run build` | Compila a JavaScript en `dist/` |
| `npm start` | Ejecuta el build de producción (`node dist/server.js`) |

### APP

| Comando | Acción |
| --- | --- |
| `npm start` | Servidor de desarrollo en `http://localhost:4200` |
| `npm run build` | Build de producción |
| `npm run watch` | Build en modo watch (configuración development) |
| `npm test` | Test unitarios (Vitest vía `@angular/build:unit-test`) |

---

## Referencia de la API

URL base: `http://localhost:3000`. Respuesta estándar JSON: `{ success, message, data }`.

| Grupo | Prefijo | Auth | Descripción |
| --- | --- | --- | --- |
| Usuarios | `/user` | Parcial | Registro, login, `GET /perfil` (JWT), `PUT /perfil`, `PUT /perfil/password` (JWT), listado y estado (admin) |
| Citas | `/appointment` | Creación/edición con JWT | CRUD completo, historial de estados, agenda; valida solapamiento de horario del profesional |
| Servicios | `/service` | Pública | CRUD de servicios con flag `allowsImplants` |
| Profesionales | `/professional` | Pública | Perfiles, agenda y reportes |
| Implantes | `/implant` | Pública | Catálogo de ciberware |
| Categorías | `/category` | Pública | Categorías de servicios |
| Especialidades | `/specialties` | Pública | Especialidades profesionales |
| Imágenes | `/images` | — | Archivos estáticos de `assets/uploads` |

Reglas destacadas del dominio:

- Al crear o editar una cita se rechaza (HTTP 400) cualquier horario que se solape con otra cita **no cancelada** del mismo profesional.
- Solo los servicios con `allowsImplants = true` aceptan implantes en la cita; el precio total se calcula server-side (servicio base + implantes x cantidad).
- La identidad del usuario en operaciones protegidas sale siempre del token JWT; un usuario no admin no puede crear citas a nombre de otro.

---

## Roles y permisos

| Rol | Capacidades |
| --- | --- |
| `USER` | Explorar catálogo, armar loadout, reservar y seguir sus citas, editar su perfil y contraseña |
| `PROFESSIONAL` | Gestionar su agenda, aceptar/rechazar/completar citas, comentarios profesionales, reportes |
| `ADMIN` | Administración completa de usuarios, servicios, profesionales y catálogo |

---

## Roadmap

- [ ] Preparar build productivo del frontend (`environment.ts` + file replacements) y desplegarlo en Vercel / Cloudflare Pages
- [ ] Desplegar la API (Vercel Functions o Koyeb/Render free tier)
- [ ] Migrar la base a un proveedor gratuito administrado (TiDB Cloud Serverless / Aiven)
- [ ] Storage externo para imágenes subidas (Cloudinary / Cloudflare R2)
- [ ] Restringir CORS al dominio productivo
- [ ] Disponibilidad de horarios visible antes de reservar (feedback preventivo de conflictos)
- [ ] Rate limiting, refresh tokens y verificación de email

---

## Problemas conocidos

- `GET /user` está expuesto sin autenticación (listado público de usuarios).
- El login no verifica el campo `state` del usuario.
- CORS abierto (`cors()` sin configuración) — restringir antes de exponer públicamente.
- Las rutas estáticas de imágenes resuelven relativas a `process.cwd()`: ejecutar la API desde su propio directorio.

---

## Licencia

Copyright © 2026 Neitan Morales. Todos los derechos reservados.

Este proyecto es privado. Si deseas utilizarlo como base para distribución open source, agrega una licencia explícita (por ejemplo MIT).
