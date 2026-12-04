# Agregar talleres desde la app

Este script es el único camino de **escritura** de la PWA hacia Google Sheets.
La app sigue leyendo las hojas como siempre (CSV público); para agregar un
taller le pega un POST a este Web App y el script escribe la fila.

## 1. Pegar el script

1. Abrir la hoja **RED DE TALLERES**:
   `https://docs.google.com/spreadsheets/d/1wV3Ch5U-HWfsnvDoc56mL-4JCy22e7STdYzvJgFoI2I`
2. Menú **Extensiones → Apps Script**.
3. Borrar el `function myFunction() {}` que viene por defecto.
4. Pegar todo el contenido de `AgregarTaller.gs`.
5. Cambiar la línea:
   ```js
   TOKEN: 'CAMBIA-ESTA-CLAVE',
   ```
   por una clave propia, por ejemplo `dismac-talleres-2026`. Es la que se va a
   pedir una sola vez en la app. No hace falta que sea larga, pero no la
   compartas.
6. Guardar (Ctrl+S).

## 2. Publicar el Web App

1. Botón **Implementar → Nueva implementación**.
2. Engranaje → **Aplicación web**.
3. Completar:
   - **Descripción:** `Agregar taller`
   - **Ejecutar como:** `Yo (tu cuenta)`
   - **Quién tiene acceso:** `Cualquier persona`
4. **Implementar**. Google va a pedir autorización la primera vez:
   *Revisar permisos → Avanzado → Ir a (nombre del proyecto) (no seguro)*.
   Es normal: el script es tuyo y solo toca tu hoja.
5. Copiar la **URL de la aplicación web**. Termina en `/exec`.

> Si más adelante cambiás el código, no alcanza con guardar: hay que ir a
> **Implementar → Administrar implementaciones → lápiz → Versión: Nueva versión**.

## 3. Comprobación rápida

Abrir la URL `/exec` en el navegador. Tiene que responder:

```json
{"ok":true,"servicio":"agregar-taller","version":1}
```

Si en cambio aparece una pantalla de login de Google, el acceso quedó en
"Cualquier persona con cuenta de Google": hay que volver a implementar con
**Cualquier persona**.

## 4. Usarla desde la app

1. Entrar como administrador.
2. **Red de talleres → Conectar Drive** (una sola vez por dispositivo):
   pegar la **URL del Web App** (`.../exec`) y la **clave** (el `TOKEN` del
   paso 1) → **Guardar conexión**.
3. **Red de talleres → Agregar taller**: completar ciudad, taller, marca,
   contacto y ubicación. Se guarda al final de `RED DE TALLERES`, con la ciudad
   escrita explícitamente (importante: la hoja arrastra la ciudad hacia abajo y
   una celda vacía haría que el taller herede la ciudad anterior).
4. La app recarga los datos y ofrece **Ver talleres de [ciudad]**.

### Agregar una marca a un taller existente

1. **Red de talleres → Editar taller**.
2. Elegir la ciudad y el taller. La app muestra la marca actual.
3. Escribir la marca nueva en **Agregar marca**. Se suma al final de la lista,
   separada por coma, sin borrar las anteriores y sin repetirla si ya estaba.
4. También se puede corregir el **contacto** o la **ubicación GPS**.
5. Guardar. La app recarga los datos y permite ver los talleres de esa ciudad.

> Esta acción usa `accion: "actualizar"` en el mismo Web App. Si el script
> desplegado es el anterior (solo crea), la app muestra un aviso pidiendo
> actualizarlo: pegar el nuevo `AgregarTaller.gs`, guardar y publicar
> **Nueva versión** (la URL `/exec` no cambia).

Cada actualización queda registrada en la pestaña **LOG CAMBIOS** (se crea sola):
fecha, usuario, ciudad, taller, fila y el detalle de lo que cambió.

> Si tocás **Agregar taller** sin conexión configurada, la app abre primero
> **Conectar Drive**. Para cambiarla después, usá la tarjeta **Conectar Drive**
> o el enlace **Cambiar** del formulario de alta o de edición.

## Qué valida el script

- Clave correcta.
- Ciudad y nombre del taller obligatorios.
- Al menos un teléfono **o** una ubicación.
- **Duplicados:** mismo nombre normalizado (sin tildes, mayúsculas ni signos)
  en la misma ciudad. Devuelve la fila donde ya existe.
- **Actualizar:** busca la fila por taller + ciudad (arrastrando la ciudad),
  suma la marca sin repetirla y solo escribe las celdas que cambiaron.
- Escribe como texto, así no se pierden ceros ni se interpretan fórmulas.
- `LockService` evita que dos altas simultáneas se pisen.
- Deja registro en la pestaña `LOG AGREGADOS` (altas) y `LOG CAMBIOS`
  (actualizaciones): fecha, usuario, ciudad, taller, fila y detalle.

## Seguridad

El token viaja en el cuerpo del POST y queda guardado en el `localStorage` del
dispositivo del administrador. Alcanza para una herramienta interna, pero no es
autenticación real: quien tenga la URL y la clave puede agregar filas. Si eso
preocupa, el siguiente paso es validar un ID token de Google en el script
(Opción B del análisis). Para revocar el acceso: cambiar `TOKEN` y publicar una
versión nueva.

---

# Publicar reportes de Tidy Work (`TidyBridge.gs`)

Segundo Web App, independiente del anterior. Lo usa la **extensión Dismac** para
publicar los reportes de Tidy Work y que la PWA los muestre en las tarjetas
**Tidy · Pendientes** y **Tidy · Citas**.

La extensión calcula los reportes (igual que para el Excel) y, al apretar
**Publicar en la app**, manda las filas a este script. El script reescribe la
hoja correspondiente y la PWA la lee como cualquier otra hoja pública.

## 1. Dónde va

Va en el proyecto de Apps Script del spreadsheet **REPORTE GLOBAL**:
`https://docs.google.com/spreadsheets/d/1CG6jiQEjqU4FePm94Y2wPSRs6GaI5UIVuI5H4AkUNX0`

1. Abrir esa hoja → **Extensiones → Apps Script**.
2. Crear un archivo nuevo (`+` → Secuencia de comandos) y llamarlo `TidyBridge`.
3. Pegar todo el contenido de `TidyBridge.gs`.
4. Cambiar la línea:
   ```js
   const TOKEN = 'DISMAC-TIDY-2026-CAMBIAR';
   ```
   por una clave propia y larga. Es la misma que se escribe en Opciones de la
   extensión.
5. Guardar (Ctrl+S).

> Puede convivir en el mismo proyecto que `AgregarTaller.gs`, pero son dos
> implementaciones distintas y cada una tiene su propia URL `/exec`. Si se pega
> en el mismo archivo, los `doPost` chocan: dejarlos en archivos separados.

## 2. Publicar el Web App

Igual que el anterior:

1. **Implementar → Nueva implementación**.
2. Engranaje → **Aplicación web**.
3. Completar:
   - **Descripción:** `Tidy Bridge`
   - **Ejecutar como:** `Yo (tu cuenta)`
   - **Quién tiene acceso:** `Cualquier persona`
4. **Implementar** y autorizar.
5. Copiar la **URL de la aplicación web** (termina en `/exec`).

> Al cambiar el código hay que publicar **Nueva versión**; la URL no cambia.

## 3. Comprobación rápida

Abrir la URL `/exec` en el navegador. Tiene que responder:

```json
{"ok":true,"servicio":"TidyBridge","hojas":{"pendientes":"TIDY_PENDIENTES","sin_derivar":"TIDY_SIN_DERIVAR","fuera_horario":"TIDY_FUERA_HORARIO"}}
```

Si aparece el login de Google, el acceso quedó restringido: volver a implementar
con **Cualquier persona**.

## 4. Configurarla en la extensión

1. Abrir **Opciones** de la extensión (clic derecho en el icono → Opciones).
2. Desbloquear con el PIN.
3. Bajar hasta la tarjeta **Publicar en la app**.
4. Pegar la **URL `/exec`** y el **token** → **Guardar publicación**.
5. Recargar la extensión si se acaba de actualizar (los permisos nuevos de
   `script.google.com` se piden al recargar).

Se guarda en `chrome.storage.local`, clave `dmcTidyPublicacion`, y sirve para
los tres reportes.

## 5. Qué escribe

El script crea las hojas si no existen y **las reemplaza completas** en cada
publicación (no acumula histórico). Cada hoja lleva una primera columna
`Publicado` con la fecha y hora del envío.

| Tipo enviado   | Hoja                 | Columnas                                                                 |
| -------------- | -------------------- | ------------------------------------------------------------------------ |
| `pendientes`   | `TIDY_PENDIENTES`    | las 16 de `COLUMNAS_PENDIENTES` en `reportes.js`                          |
| `sin_derivar`  | `TIDY_SIN_DERIVAR`   | Regional, Cita, Orden, Técnico, Cliente, Ciudad, Estado, Fecha            |
| `fuera_horario`| `TIDY_FUERA_HORARIO` | las 13 de `COLUMNAS_FUERA` en `reportes.js`                               |

Cuerpo del POST:

```json
{ "token": "...", "tipo": "pendientes", "columnas": ["Regional", "..."], "filas": [["Santa Cruz", "..."]] }
```

Respuesta:

```json
{ "ok": true, "tipo": "pendientes", "hoja": "TIDY_PENDIENTES", "filas": 18 }
```

Si el token no coincide: `{ "ok": false, "error": "Token inválido" }`.

## 6. Cómo lo lee la app

La PWA tiene las tres hojas en `SHEETS_CONFIG` (`tidyPendientes`,
`tidySinDerivar`, `tidyFueraHorario`) como **opcionales**: si no existen o están
vacías, la app funciona igual y las tarjetas dicen «Sin datos publicados».
Se leen por nombre con `/gviz/tqx=out:csv&sheet=...`, así que **no hace falta
publicar la hoja como CSV ni compartirla de otra forma**: el spreadsheet ya es
público de lectura como el resto.

## 7. Seguridad

Mismo modelo que `AgregarTaller.gs`: token en el cuerpo del POST, guardado en el
`localStorage` de Chrome. Quien tenga la URL y el token puede reescribir esas
tres hojas (no toca `REPORTE GLOBAL` ni las demás). Para revocar: cambiar
`TOKEN` en el script, publicar **Nueva versión** y actualizar el token en
Opciones de la extensión.
