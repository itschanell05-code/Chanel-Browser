# Chanel Browser 0.4.0 — beta de distribución centralizada

Proyecto de prueba Windows x64, basado en el código de 0.3.2. El repositorio de prueba debe llamarse **itschanell05-code/Chanel-Browser**, rama `main`. No se ha creado ni publicado automáticamente. Las URL de distribución están fijadas a ese nombre. El instalador oficial lo genera GitHub Actions; no se incluye un EXE precompilado en este ZIP.

## 1. Crear y subir el repositorio

1. Descomprime el ZIP. Crea un repositorio vacío en https://github.com/new con nombre `Chanel-Browser`, propietario `itschanell05-code`, visibilidad **Public** para esta prueba. No añadas README, .gitignore ni licencia desde la página de creación. Si el nombre ya existe, no lo sobrescribas sin revisar.
2. Sube **el contenido** de la carpeta descomprimida, no una carpeta contenedora ni el ZIP. Es fundamental que `.github/workflows/release.yml` esté en la raíz, igual que `package.json`, `app`, `config` y `supabase`. Puedes usar GitHub → Add file → Upload files, arrastrar los archivos/carpetas y verificar que aparezcan todas, o usar Git (recomendado):

```powershell
git init
git add .
git commit -m "Chanel Browser 0.4.0"
git branch -M main
git remote add origin https://github.com/itschanell05-code/Chanel-Browser.git
git push -u origin main
```

Ejecuta desde la carpeta que contiene `package.json`, con Git instalado y autenticado en GitHub. No subas ningún token. Si el nombre de propietario/repo cambia, actualiza `package.json`, `app/remote.js` y la Edge Function antes de compilar.

## 2. Generar el instalador inicial

En el repositorio abre Actions → Publicar instalador Windows → Run workflow → rama main → Run workflow. Si Actions está deshabilitado, habilítalo en Settings → Actions → General. El workflow tiene permiso `contents: write` para el GITHUB_TOKEN de GitHub Actions; no requiere un PAT para compilar. En repositorios con restricciones de organización, un administrador puede tener que permitir ese permiso.

La tarea instala dependencias, ejecuta pruebas, genera NSIS Windows x64, publica primero como borrador y finalmente publica la release al comprobar los archivos locales. Cuando termine correctamente, ve a Releases → v0.4.0 y descarga **Chanel-Browser-Setup-0.4.0-x64.exe**. Comprueba que exista `latest.yml` y el archivo `.blockmap`. Si aparece un borrador por error, revisa el log antes de publicar manualmente o repetir. No uses el lanzador 0.3.x para probar el actualizador. El instalador de GitHub incluye Electron.

## 3. Probar actualizaciones

- Instala v0.4.0 en tu computador de prueba. En el navegador abre Configuración → Acerca de Chanel Browser → Buscar actualizaciones.
- En GitHub, edita `package.json` y cambia **solo la versión** de `0.4.0` a `0.4.1`, y realiza un cambio visible pequeño si quieres. Commit a main.
- Ejecuta de nuevo Actions → Publicar instalador Windows. No se publica por cada commit automáticamente: se hace deliberadamente con Run workflow para evitar distribuir cambios incompletos. Cada publicación debe usar una versión nueva.
- Una vez publicada v0.4.1, abre el navegador 0.4.0 o busca actualizaciones manualmente. Pulsa Actualizar, Descargar actualización y después Actualizar y reiniciar. El navegador consulta al iniciar y cada 15 minutos. El reinicio pide confirmación para no interrumpir gestiones.

## 4. Políticas de navegación sin consultas de asesores a Supabase

`config/policy.json` contiene la política inicial. Si ya tienes reglas personalizadas de la antigua tabla `browser_policy`, migra esas reglas antes de la primera compilación: consulta opcional al final de `supabase/solo-auth.sql`. La revisión GitHub inicia en 1. No se ha podido leer tu política real anterior.

Cada navegador descarga el JSON público por HTTPS al iniciar y cada 60–75 segundos. GitHub puede aplicar caché, por lo que la propagación no es instantánea. Se valida el formato, se ignoran revisiones anteriores y se conserva la última válida en disco si la red falla. Si nunca descargó ninguna, usa las reglas incluidas en la aplicación. Los bloqueos se aplican sin reinicio, y se cierran o reemplazan pestañas/popup ahora no autorizados. Para una prueba manual, edita `config/policy.json`, incrementa `revision` en uno y conserva las claves y tipos. No se requiere nueva release para políticas. No se consulta Supabase ni Realtime desde el inicio normal. Los iconos de acceso rápido siguen correspondiendo a los portales conocidos; páginas nuevas pueden abrirse desde la barra o guardarse como favoritas.

## 5. Publicación desde el candado

La lectura de políticas y la actualización del programa funcionan sin este paso. Para escribir desde el panel:

1. Usa el proyecto Supabase `ejljjmzdbwaczhauuktt`. Si ya ejecutaste el SQL de la 0.3.x y autorizaste tu usuario, **no repitas nada**. Si no, ejecuta `supabase/solo-auth.sql` y autoriza tu cuenta siguiendo su comentario. Se mantiene la tabla `browser_admins` como verificación de autorización. No se utiliza `browser_policy` para esta beta.
2. En https://github.com/settings/personal-access-tokens/new crea un fine-grained PAT con caducidad, acceso solamente a `Chanel-Browser`, permiso Repository permissions → Contents: Read and write (Metadata read es automático). No lo pegues en el chat, repositorio, código, archivo JSON ni ejecutable. El token puede escribir contenido de ese repositorio: protégelo y rótalo.
3. En Supabase Dashboard → Edge Functions → Secrets agrega `BROWSER_GITHUB_TOKEN` con el valor del PAT. No cambies las credenciales actuales de Chanel Proyección.
4. Crea una Edge Function llamada `browser-publish` en el mismo proyecto y pega el contenido de `supabase/functions/browser-publish/index.ts` en su index.ts. Desactiva **Verify JWT with legacy secret** si está habilitado: la función verifica por sí misma cada JWT de usuario consultando `/auth/v1/user` y comprueba `browser_admins` mediante RLS antes de acceder a GitHub. No es una función abierta para escritura. Despliega. Alternativa CLI desde este proyecto: `supabase login`, `supabase link --project-ref ejljjmzdbwaczhauuktt`, `supabase functions deploy browser-publish --no-verify-jwt`. Configura el secreto en Dashboard, no en un comando que quede en el historial.
5. Abre el candado, inicia sesión, modifica un dominio y pulsa Publicar cambios. Comprueba un nuevo commit en `config/policy.json` y revisa la propagación a otro equipo. Si aparece revisión desactualizada, sincroniza y vuelve a recargar el formulario antes de guardar. La función utiliza el SHA de GitHub y la revisión para prevenir sobrescrituras concurrentes.

## 6. Pruebas y límites

- `npm test` comprueba las reglas de dominios, popups, historial, y prueba con respuestas simuladas la lectura de GitHub y la máquina de estados del actualizador. No valida el comportamiento de Windows, la compilación NSIS real, la función desplegada ni la autenticación real.
- El ZIP no incluye dependencias instaladas ni lockfile generado; GitHub debe descargarlas. Guarda el lockfile de una compilación exitosa y luego utiliza `npm ci` en futuras compilaciones para mayor reproducibilidad.
- La beta usa HTTPS y controles de integridad propios de electron-updater, pero **no** incorpora firma independiente de la política ni certificado Authenticode. No distribuir a empleados sin revisión de Sistemas, firma de código, canal de publicación seguro, protección del repositorio y pruebas de seguridad. Un repositorio público expone el código y la lista de dominios; no subas datos de clientes, credenciales, archivos de sesión ni configuraciones sensibles. Para producción, separar fuente privada de canal público/empresarial y firmar las políticas.
- Perfil estable nuevo en `%APPDATA%\ChanelBrowserOfficial` y partición persistente para conservar preferencias y cookies entre futuras actualizaciones; las sesiones de las betas antiguas no se migran automáticamente. Se restauran las pestañas fijadas, no todas las pestañas abiertas. Cierra sesión de trabajo antes de entregar el equipo a otro asesor. La sesión administrativa se conserva solo en memoria.
- El bloqueo OAuth de Google en Electron continúa pendiente de comprobar. Se mantienen los popups nativos de 0.3.2. No se simula ni se elude la política de Google; un flujo OAuth externo autorizado puede requerir cambios en Chanel Proyección.
- El navegador no reemplaza políticas corporativas de Windows ni un filtro de red. Los asesores aún podrían usar otros navegadores si el área de Sistemas no restringe el sistema. No se cambió la configuración real de Supabase ni GitHub.
