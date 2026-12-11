# Extensiones y Plan de trabajo

- Plan de trabajo se instala como módulo local en los tres portales CC permitidos; se activa por perfil y requiere PIN. Desactivarlo desmonta el módulo. Power Text conserva sus atajos y abre su propio panel desde el botón de lista.
- El inicio original de 2.8 s se activa por defecto; `--no-startup-splash` o `NE_NO_STARTUP_SPLASH=1` lo desactivan.
- Los PIN se validan en el proceso principal y se publican como digest en la política, sin guardar los PIN en texto plano. Una política pública con PIN corto no es una barrera de seguridad: se puede recuperar por fuerza bruta. El acceso real a administración continúa protegido por Supabase.
- **Antes de distribuir:** desplegar el servicio Supabase actualizado con `supabase functions deploy browser-publish --project-ref ejljjmzdbwaczhauuktt` desde una sesión autorizada. El servidor mantiene los campos de extensiones si un cliente anterior no los envía. Cambiar claves afecta próximas activaciones; no desactiva extensiones ya activadas. Los navegadores reciben nuevas políticas al sincronizar.
- Ejecutar `npm test`, comprobar inicio en Windows y probar activar/desactivar cada módulo en portales de prueba, sin datos reales. Probar cambios de PIN y sincronización de un segundo perfil. Solo entonces preparar versión y release con el procedimiento habitual; esta rama no publica una actualización automática.
