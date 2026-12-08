# InfinitySip original — integración privada

Este flujo conserva el ejecutable y las dependencias del archivo original sin incluir cuentas, historial ni desinstalador. El repositorio público no almacena los binarios.

1. Extraer el ZIP limpio facilitado al administrador, en un directorio local fuera del repositorio.
2. Verificar el derecho de redistribuir esta compilación de InfinitySip y sus dependencias, y obtener el código fuente correspondiente y las licencias aplicables. MicroSIP publica su código GPL v2 en https://www.microsip.org/source ; no se presupone que ese código sea idéntico al de InfinitySip.
3. En Windows, desde esta rama, instalar dependencias y ejecutar npm test.
4. Una vez verificados los permisos de distribución, ejecutar en PowerShell:
   ```powershell
   $env:CHANEL_PHONE_DISTRIBUTION_APPROVED='1'
   npm run dist:phone -- "C:\ruta\InfinitySip"
   ```
   El instalador se genera en dist-private-phone, sin publicarse. La lista y los SHA-256 de los 17 archivos deben coincidir. No modifica release-version.json ni el workflow de publicación.
5. En Phone > Settings, la administración puede activar el motor incluido o vincular una instalación existente. La primera opción empieza sin credenciales; la segunda conserva los datos originales en su ubicación.
6. Probar registro, llamada desde los tres portales, llamada entrante, colgar, audio y actualización. No lanzar una segunda instancia si la telefonía existente está activa.

La interfaz compacta aún no controla el estado SIP, el número activo, el volumen ni colgar. El botón abre el ejecutable nativo. Para conservar exactamente el comportamiento con una interfaz nueva se necesita código fuente de la variante o una API/IPC compatible y comprobada. No se habilita un actualizador SIP independiente por defecto; en el archivo original el intervalo está configurado en never. Los datos locales del motor activado quedan fuera de la carpeta del instalador; verificar persistencia y actualizaciones antes de desplegar a empleados.
