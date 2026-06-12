# 🏫 Plan de Desarrollo — Classroom Clone

## Stack Definitivo

| Capa | Tecnología |
|---|---|
| **Frontend** | React + Vite + TypeScript + TailwindCSS |
| **Backend** | Node.js + Express + TypeScript |
| **ORM** | Prisma |
| **Base de Datos** | PostgreSQL |
| **Realtime** | Socket.io |
| **Auth** | JWT + Google OAuth 2.0 |
| **Archivos** | Cloudinary |
| **Email** | Resend |

---

## 📁 Estructura del Proyecto

```
classroom/
├── frontend/          # React + Vite + TypeScript
├── backend/           # Node.js + Express + TypeScript
├── docker-compose.yml # PostgreSQL + Redis local
└── README.md
```

---

## 🗺️ Fases del Proyecto

---

### FASE 1 — Configuración del Entorno
- [x] Inicializar monorepo con estructura `frontend/` y `backend/`
- [x] Configurar `backend/` con Node.js + Express + TypeScript
  - [x] `tsconfig.json`, `nodemon`, `ts-node`
  - [x] ESLint + Prettier
- [x] Configurar `frontend/` con Vite + React + TypeScript
  - [x] TailwindCSS v3
  - [x] React Router v6
  - [x] React Query (TanStack)
- [x] Levantar PostgreSQL con Docker Compose
- [x] Configurar Prisma ORM con schema base
- [x] Variables de entorno (`.env`) para ambos proyectos

---

### FASE 2 — Base de Datos y Modelos
- [x] Diseñar el schema de Prisma
  - [x] `User` (id, nombre, email, rol: TEACHER | STUDENT, avatar)
  - [x] `Class` (id, nombre, sección, código único, portada)
  - [x] `Enrollment` (relación User ↔ Class)
  - [x] `Post` (anuncios del tablón de la clase)
  - [x] `Assignment` (tarea, fecha límite, puntos máximos)
  - [x] `Submission` (entrega de alumno, estado, calificación)
  - [x] `Comment` (en posts y assignments)
  - [x] `Attachment` (archivos adjuntos, URL de Cloudinary)
  - [x] `Notification` (notificaciones del sistema)
- [x] Generar migraciones con `prisma migrate dev`
- [x] Crear seed de datos de prueba

---

### FASE 3 — Autenticación
- [x] Endpoint `POST /auth/register` (email + password)
- [x] Endpoint `POST /auth/login` → JWT Access Token + Refresh Token
- [x] Endpoint `POST /auth/refresh` → renovar access token
- [x] Endpoint `POST /auth/logout`
- [x] Google OAuth 2.0 (`passport.js` con estrategia Google)
- [x] Middleware `authGuard` para rutas protegidas
- [x] Middleware `roleGuard` (TEACHER / STUDENT)
- [x] Hash de contraseñas con `bcrypt`
- [x] Frontend: contexto de autenticación + rutas protegidas
- [x] Páginas: Login, Register, OAuth callback

---

### FASE 4 — Gestión de Clases
- [x] **Backend**
  - [x] `POST /classes` — crear clase (solo TEACHER)
  - [x] `GET /classes` — listar clases del usuario
  - [x] `GET /classes/:id` — detalle de clase
  - [x] `POST /classes/join` — unirse con código (STUDENT)
  - [x] `DELETE /classes/:id` — archivar/eliminar clase
  - [x] `GET /classes/:id/members` — listar integrantes
  - [x] `DELETE /classes/:id/members/:userId` — expulsar alumno
- [x] **Frontend**
  - [x] Dashboard principal con tarjetas de clases
  - [x] Modal "Crear clase" con selector de color/portada
  - [x] Modal "Unirse a clase" con código
  - [x] Página de detalle de clase con tabs (Tablón, Trabajo, Personas, Calificaciones)

---

### FASE 5 — Tablón de Anuncios (Stream)
- [x] **Backend**
  - [x] `POST /classes/:id/posts` — publicar anuncio
  - [x] `GET /classes/:id/posts` — listar anuncios (paginado)
  - [x] `PATCH /posts/:id` — editar anuncio
  - [x] `DELETE /posts/:id` — eliminar anuncio
  - [x] `POST /posts/:id/comments` — comentar
  - [x] `DELETE /comments/:id` — eliminar comentario
- [x] **Frontend**
  - [x] Feed cronológico de anuncios
  - [x] Editor de texto con soporte de adjuntos
  - [x] Comentarios expandibles por post
  - [ ] Soporte de archivos adjuntos (Cloudinary) - *Pendiente integrar Phase 9*

---

### FASE 6 — Tareas y Entregas
- [x] **Backend**
  - [x] `POST /classes/:id/assignments` — crear tarea
  - [x] `GET /classes/:id/assignments` — listar tareas
  - [x] `GET /assignments/:id` — detalle de tarea
  - [x] `PATCH /assignments/:id` — editar tarea
  - [x] `DELETE /assignments/:id` — eliminar tarea
  - [x] `POST /assignments/:id/submit` — entregar tarea (alumno)
  - [x] `GET /assignments/:id/submissions` — ver entregas (profesor)
  - [x] `PATCH /submissions/:id/grade` — calificar entrega
  - [x] `PATCH /submissions/:id/return` — devolver tarea
- [x] **Frontend**
  - [x] Formulario crear tarea (título, instrucciones, fecha límite, puntos, adjuntos)
  - [x] Vista alumno: entregar tarea con archivos
  - [x] Vista profesor: lista de entregas con estado (Entregado / Pendiente / Calificado)
  - [x] Panel de calificación con input de nota y comentario

---

### FASE 7 — Calificaciones
- [x] **Backend**
  - [x] `GET /classes/:id/grades` — libro de calificaciones completo
  - [x] Calcular promedio por alumno
- [x] **Frontend**
  - [x] Tabla de calificaciones estilo spreadsheet
  - [x] Filtro por tarea / por alumno
  - [x] Exportar a CSV

---

### FASE 8 — Notificaciones en Tiempo Real
- [x] Configurar Socket.io en backend
- [x] Eventos:
  - [x] `new_post` — nuevo anuncio en clase
  - [x] `new_assignment` — nueva tarea publicada
  - [x] `submission_graded` — tarea calificada
  - [x] `new_comment` — nuevo comentario
- [x] Frontend: toast de notificaciones + campana con contador
- [x] Historial de notificaciones persistido en BD

---

### FASE 9 — Gestión de Archivos
- [x] Integrar SDK de Cloudinary en backend
- [x] `POST /upload` — subir archivo → retorna URL segura
- [x] Soporte de tipos: PDF, imágenes, DOCX, MP4
- [x] Vista previa de archivos en el frontend
- [x] Límite de tamaño por archivo (ej. 50MB)

---

### FASE 10 — Perfil de Usuario
- [x] `GET /users/me` — perfil actual
- [x] `PATCH /users/me` — editar nombre, avatar
- [x] Subida de avatar a Cloudinary
- [x] Página de configuración de cuenta

---

### FASE 11 — Calendario
- [x] Backend: Crear `GET /assignments/upcoming` (todas las tareas asignadas al usuario con fecha de entrega).
- [x] Frontend: Instalar e integrar `react-big-calendar`.
- [x] Frontend: Crear `CalendarPage.tsx` con vista mensual y semanal.
- [x] Frontend: Añadir filtro por clase (ej. mostrar solo tareas de Matemáticas).
- [x] Frontend: Agregar botón "Ver Calendario" en el Dashboard.

---

## Preguntas abiertas para el usuario (Review Required)
> [!IMPORTANT]
> **Sobre el Calendario:**
> 1. ¿Quieres que al hacer clic en un evento del calendario te lleve directamente a la página de la tarea?
> 2. ¿Te parece bien que agreguemos un botón con el icono de un 📅 Calendario en la barra de navegación superior (junto a la campana de notificaciones) para poder acceder desde cualquier parte de la aplicación?

---

### FASE 12 — Emails Transaccionales (Resend)
- [ ] Backend: Instalar paquete `resend` y configurar clave API.
- [ ] Backend: Crear servicio `email.service.ts` para enviar correos estandarizados.
- [ ] Backend: Enviar email al invitar a un usuario a una clase.
- [ ] Backend: Enviar email cuando se publica una nueva tarea.
- [ ] Backend: Enviar email cuando se califica una tarea.

---

## Preguntas abiertas para el usuario (Review Required)
> [!IMPORTANT]
> **Sobre los Correos Electrónicos:**
> Para enviar correos de verdad, necesitamos usar **Resend** (es gratuito).
> 1. ¿Deseas que te ayude a crear una cuenta en Resend para obtener tu API Key y enviar correos reales a tu bandeja de entrada? 
> 2. Si prefieres no hacer esto ahora, puedo simular el envío de correos (solo se imprimirían en la consola del servidor de desarrollo). ¿Cuál prefieres: **Correos reales** o **Simulación**?

---

### FASE 13 — Seguridad y Optimización
- [x] Rate limiting con `express-rate-limit` (global + estricto en auth)
- [x] Helmet.js para headers HTTP seguros
- [x] Validación de inputs con `zod` (backend y frontend)
- [x] CORS configurado correctamente
- [x] Paginación en todos los listados
- [x] Índices en PostgreSQL para queries frecuentes

---

### FASE 14 — Testing
- [ ] Backend: tests de integración con `vitest` + `supertest`
  - [ ] Auth endpoints
  - [ ] CRUD de clases y tareas
- [ ] Frontend: tests de componentes con `React Testing Library`
- [ ] E2E con `Playwright` (flujos críticos)

---

### FASE 15 — Deploy
- [ ] Contenedores Docker para backend y base de datos
- [ ] Frontend en **Vercel**
- [ ] Backend en **Railway** o **Render**
- [ ] PostgreSQL en **Supabase** o **Railway**
- [ ] Variables de entorno de producción
- [ ] CI/CD con GitHub Actions

---

## 📊 Estimación de Tiempo

| Fase | Estimado |
|---|---|
| Fases 1-2 (Setup + BD) | 1-2 días |
| Fases 3 (Auth) | 2-3 días |
| Fases 4-5 (Clases + Tablón) | 3-4 días |
| Fases 6-7 (Tareas + Calificaciones) | 4-5 días |
| Fases 8-9 (Realtime + Archivos) | 2-3 días |
| Fases 10-12 (Extras) | 2-3 días |
| Fases 13-15 (QA + Deploy) | 2-3 días |
| **Total estimado** | **~3-4 semanas** |
