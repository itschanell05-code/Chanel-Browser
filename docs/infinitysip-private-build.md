# InfinitySip original — integración privada

Este flujo conserva el ejecutable y las dependencias del archivo original con INI nativo saneado, sin cuentas, historial ni desinstalador. El repositorio público no almacena los binarios.

1. Extraer el ZIP limpio facilitado al administrador, en un directorio local fuera del repositorio.
2. Verificar el derecho de redistribuir esta compilación de InfinitySip y sus dependencias, y obtener el código fuente correspondiente y las licencias aplicables. MicroSIP publica su código GPL v2 en https://www.microsip.org/source ; no se presupone que ese código sea idéntico al de InfinitySip.
3. En Windows, desde esta rama, instalar dependencias y ejecutar npm test.
4. Una vez verificados los permisos de distribución, ejecutar en PowerShell:
   ```powershell
   $env:CHANEL_PHONE_DISTRIBUTION_APPROVED='1'
   npm run dist:phone -- "C:\ruta\InfinitySip"
   ```
   El instalador se genera en dist-private-phone, sin publicarse. La lista y los SHA-256 de los 19 archivos deben coincidir. No modifica release-version.json ni el workflow de publicación.
5. En Phone > Settings, la administración puede activar el motor incluido o vincular una instalación existente. Si no hay motor empaquetado, la opción Instalar motor limpio permite importar la carpeta InfinitySip del ZIP verificado. La primera opción conserva los ajustes originales del INI limpio, sin credenciales; la segunda conserva los datos originales en su ubicación.
6. Probar registro, llamada desde los tres portales, llamada entrante, colgar, audio y actualización. No lanzar una segunda instancia si la telefonía existente está activa.

La interfaz compacta aún no controla el estado SIP, el número activo, el volumen ni colgar. El botón abre el ejecutable nativo. Para conservar exactamente el comportamiento con una interfaz nueva se necesita código fuente de la variante o una API/IPC compatible y comprobada. No se habilita un actualizador SIP independiente por defecto; en el archivo original el intervalo está configurado en never. Los datos locales del motor activado quedan fuera de la carpeta del instalador; verificar persistencia y actualizaciones antes de desplegar a empleados.

## Plantilla limpia revisada

Se conservaron los 17 archivos de ejecución y recursos byte por byte. Se agregó el INI con secciones Calls y Dialed vacías, sin Account1 ni Account2, accountId=0, lastCallNumber vacío y contadores de historial reiniciados, así como Contacts.xml vacío. Se reajustaron coordenadas iniciales de ventanas fuera de pantalla. Los ajustes de codecs, audio, callbacks y registro del proveedor no se sustituyeron. El endpoint de registro original usa HTTP; confirmar con el proveedor si admite HTTPS antes de cambiarlo. El desinstalador Inno Setup no se incorpora porque corresponde a la instalación anterior.

La importación y activación requieren administración y no sobrescriben un directorio de motor existente. La aplicación nativa conserva sus opciones propias. El panel compacto no es todavía una interfaz de control SIP completa. Validar primero en Windows, con una cuenta de prueba, el registro, las llamadas desde las tres CC, el audio y el comportamiento singleMode.

## 0.6.5: inicio portátil automático

Si el motor viene en resources/InfinitySip, se prepara automáticamente en el perfil en el primer uso; las cuentas existentes no se sobrescriben. También se reconoce una carpeta local InfinitySip-native con los binarios exactos verificados. Si el motor no está incluido, cualquier usuario puede importar exclusivamente el paquete limpio fijado por hashes, sin autenticación administrativa. La vinculación de otra ubicación sigue reservada a administración. El motor original se abre al terminar la importación. No se cambia el actualizador del navegador ni se habilitan comandos SIP no probados.
