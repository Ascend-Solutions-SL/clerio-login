# Login Ascend Solutions

Aplicación Next.js responsable de registrar e iniciar sesión con Supabase y entregar un token firmado al dashboard externo.

## Requisitos previos

- **Node.js 18+**
- **Cuenta de Supabase** con autenticación por email habilitada
- **Repositorio del dashboard** con un endpoint que valide el token firmado

## Configuración inicial

1. Instala dependencias:

   ```bash
   npm install
   ```

2. Copia el archivo de ejemplo de variables de entorno y completa los valores reales:

   ```bash
   cp env.example .env.local
   ```

   - `NEXT_PUBLIC_APP_BASE_URL`: URL base del login (ej. `http://localhost:3000` en local, `https://app.ascendsolutions.es` en producción)
   - `NEXT_PUBLIC_DASHBOARD_BASE_URL`: URL base del dashboard (ej. `http://localhost:3001` en local, `https://dashboard.ascendsolutions.es` en producción)
   - `NEXT_PUBLIC_SUPABASE_URL`: URL del proyecto Supabase
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: clave pública anon de Supabase
   - `SUPABASE_SERVICE_ROLE_KEY`: clave service role (solo usada en backend)
   - `DASHBOARD_SIGNING_SECRET`: secreto fuerte compartido con el dashboard

3. Configura en Supabase la URL de redirección (`Authentication > URL Config > Redirect URLs`) con la dirección del dashboard.

## Ejecutar en local

```bash
npm run dev
```

La aplicación estará disponible en `http://localhost:3000` y, tras iniciar sesión correctamente, redirige al dashboard configurado en `NEXT_PUBLIC_DASHBOARD_BASE_URL`.

## Entornos

- **Local**:
  - `NEXT_PUBLIC_APP_BASE_URL=http://localhost:3000`
  - `NEXT_PUBLIC_DASHBOARD_BASE_URL=http://localhost:3001`
- **Producción**:
  - `NEXT_PUBLIC_APP_BASE_URL=https://app.ascendsolutions.es`
  - `NEXT_PUBLIC_DASHBOARD_BASE_URL=https://dashboard.ascendsolutions.es`

Configura las mismas variables en Vercel (Project Settings → Environment Variables) usando `Production` y opcionalmente `Preview`.

## Comandos útiles

- `npm run dev`: servidor de desarrollo
- `npm run build`: generar build de producción
- `npm run start`: servir build de producción
- `npm run lint`: ejecutar ESLint

## Flujo de autenticación

- `src/app/page.tsx` muestra el formulario de login/registro y obtiene el `access_token` de Supabase.
- `src/app/api/dashboard-token/route.ts` valida el `access_token` usando el cliente admin (`src/lib/supabase/server.ts`).
- Se firma un JWT de corta duración con `DASHBOARD_SIGNING_SECRET` y se redirige al dashboard añadiendo el token como query string.

## Integración en el dashboard externo

1. **Callback** (`/auth/callback`): lee el parámetro `token`, lo envía al backend del dashboard para validación y, si es válido, crea la sesión interna.
2. **Endpoint de verificación** (ej. `/api/auth/verify`):

   - Decodifica el token con `jsonwebtoken.verify(token, process.env.DASHBOARD_SIGNING_SECRET)`.
   - Rechaza tokens expirados o con firma inválida.
   - Usa `payload.sub` (ID del usuario Supabase) y `payload.email` para establecer la identidad.

3. **Sesiones**: guarda un token/cookie propio del dashboard tras la verificación y limpia el query string para evitar exponer el JWT en el historial.

4. **Seguridad adicional**:

- Configura HTTPS en ambas aplicaciones.
- Rotar periódicamente `DASHBOARD_SIGNING_SECRET` coordinando con el dashboard.
- Opcional: limitar el token a un solo uso marcando el `jti` en una tabla compartida (no implementado aquí).

## Despliegue

Puedes desplegar en Vercel, Netlify u otra plataforma. Asegúrate de definir las mismas variables de entorno que en `.env.local` en tu proveedor.
