import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (nombre) => readFileSync(new URL(`../${nombre}`, import.meta.url));

function textoUtf8(nombre) {
    const bytes = leer(nombre);
    const tieneBom = bytes.length >= 3 && bytes[0] === 0xEF && bytes[1] === 0xBB && bytes[2] === 0xBF;
    assert.equal(tieneBom, false, `${nombre} no debe tener BOM`);
    try {
        return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch (err) {
        assert.fail(`${nombre} no es UTF-8 válido: ${err.message}`);
    }
}

function capturar(texto, regex, etiqueta) {
    const match = texto.match(regex);
    assert.ok(match, `No se encontró ${etiqueta}`);
    return Number(match[1]);
}

test('el shell de la app es UTF-8 sin BOM', () => {
    for (const archivo of ['app.js', 'index.html', 'style.css', 'sw.js']) {
        textoUtf8(archivo);
    }
});

test('las versiones de caché de index.html y sw.js coinciden', () => {
    const index = textoUtf8('index.html');
    const sw = textoUtf8('sw.js');

    const versionesApp = [
        capturar(index, /app\.js\?v=(\d+)/, 'app.js?v= en index.html'),
        capturar(sw, /CACHE_VERSION\s*=\s*'dismac-app-v(\d+)'/, 'CACHE_VERSION en sw.js'),
        capturar(sw, /\.\/app\.js\?v=(\d+)/, 'app.js?v= en PRECACHE_LOCAL')
    ];
    const versionesCss = [
        capturar(index, /style\.css\?v=(\d+)/, 'style.css?v= en index.html'),
        capturar(sw, /\.\/style\.css\?v=(\d+)/, 'style.css?v= en PRECACHE_LOCAL')
    ];

    assert.equal(new Set(versionesApp).size, 1, `Versiones de app desalineadas: ${versionesApp.join(', ')}`);
    assert.equal(new Set(versionesCss).size, 1, `Versiones de CSS desalineadas: ${versionesCss.join(', ')}`);
});

test('no se cargan Firebase ni librerías pesadas en el arranque', () => {
    const index = textoUtf8('index.html');
    const sw = textoUtf8('sw.js');

    assert.doesNotMatch(index, /firebase-app\.js|firebase-messaging\.js|firebase\.initializeApp/);
    assert.doesNotMatch(index, /chart\.js@|chart\.umd\.min\.js/);
    assert.doesNotMatch(index, /jspdf@|jspdf\.umd\.min\.js|jspdf\.plugin\.autotable\.min\.js/);

    assert.doesNotMatch(sw, /firebasejs|firebase\.initializeApp|onBackgroundMessage/);
    assert.doesNotMatch(sw, /chart\.umd\.min\.js|jspdf\.umd\.min\.js|jspdf\.plugin\.autotable\.min\.js/);
});

test('la búsqueda global delega clicks y no interpola datos en onclick', () => {
    const app = textoUtf8('app.js');

    assert.doesNotMatch(app, /onclick="window\.handleGlobalOrderClick/);
    assert.doesNotMatch(app, /window\.open\('\$\{mapUrl\}'/);
    assert.match(app, /data-odt="\$\{escapeAttr/);
});
