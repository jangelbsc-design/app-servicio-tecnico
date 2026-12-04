/**
 * TidyBridge.gs — puente entre la extensión Dismac y la PWA.
 *
 * La extensión envía por POST un JSON:
 *   { token, tipo, columnas: [...], filas: [[...], ...] }
 * y este script reescribe la hoja correspondiente con una columna "Publicado"
 * adelante. La PWA lee esas hojas por CSV público.
 *
 * Instalación:
 *   1. Pegar este archivo en el proyecto de Apps Script del spreadsheet.
 *   2. Cambiar TOKEN por una clave larga y usar la misma en Opciones de la extensión.
 *   3. Implementar > Nueva implementación > Aplicación web.
 *      - Ejecutar como: yo
 *      - Quién tiene acceso: cualquier persona
 *   4. Copiar la URL /exec en Opciones de la extensión.
 */

const SPREADSHEET_ID = '1CG6jiQEjqU4FePm94Y2wPSRs6GaI5UIVuI5H4AkUNX0';
const TOKEN = 'DISMAC-TIDY-2026-CAMBIAR';

const HOJAS = {
  pendientes: 'TIDY_PENDIENTES',
  sin_derivar: 'TIDY_SIN_DERIVAR',
  fuera_horario: 'TIDY_FUERA_HORARIO'
};

function doGet() {
  return json({ ok: true, servicio: 'TidyBridge', hojas: HOJAS });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return json({ ok: false, error: 'Sin datos' });
    }

    const body = JSON.parse(e.postData.contents);
    if (String(body.token || '') !== TOKEN) {
      return json({ ok: false, error: 'Token inválido' });
    }

    const tipo = String(body.tipo || '');
    const nombreHoja = HOJAS[tipo];
    if (!nombreHoja) {
      return json({ ok: false, error: 'Tipo desconocido: ' + tipo });
    }

    const columnas = Array.isArray(body.columnas) ? body.columnas.map(String) : [];
    const filas = Array.isArray(body.filas) ? body.filas : [];
    if (!columnas.length) {
      return json({ ok: false, error: 'Faltan columnas' });
    }

    lock.waitLock(30000);
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let hoja = ss.getSheetByName(nombreHoja);
    if (!hoja) hoja = ss.insertSheet(nombreHoja);

    const ancho = columnas.length + 1;
    const datos = [['Publicado', ...columnas]];
    for (const fila of filas) {
      const valores = Array.isArray(fila) ? fila.slice(0, columnas.length) : [];
      while (valores.length < columnas.length) valores.push('');
      datos.push([new Date(), ...valores]);
    }

    hoja.clearContents();
    hoja.getRange(1, 1, datos.length, ancho).setValues(datos);

    const cabecera = hoja.getRange(1, 1, 1, ancho);
    cabecera.setFontWeight('bold');
    cabecera.setFontColor('#ffffff');
    cabecera.setBackground('#E31837');
    hoja.setFrozenRows(1);
    hoja.autoResizeColumns(1, ancho);

    return json({ ok: true, tipo, hoja: nombreHoja, filas: filas.length });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (err) {}
  }
}

function json(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
