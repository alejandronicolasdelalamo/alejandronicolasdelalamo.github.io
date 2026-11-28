# Lector de códigos de barras (código de terceros, sin modificar)

Se carga solo al abrir el escáner (`js/escaner.js`). No se edita a mano.

| Archivo | Origen | Licencia |
|---|---|---|
| `ponyfill.js` | npm `barcode-detector@3.2.3`, `dist/iife/ponyfill.js` | MIT (`LICENCIA-barcode-detector.txt`) |
| `zxing_reader.wasm` | npm `zxing-wasm@3.1.6`, `dist/reader/zxing_reader.wasm` (solo lector) | MIT (`LICENCIA-zxing-wasm.txt`) |

El `.wasm` es zxing-cpp compilado (github.com/zxing-cpp/zxing-cpp, commit
`2c3dcfeffa7878950a58c1703c86774a428b0c91`), con licencia Apache-2.0
(`LICENCIA-zxing-cpp-Apache-2.0.txt`). El código que lo une a JavaScript (`ZXingWasm.cpp`,
de zxing-wasm) también es Apache-2.0. Los paquetes de npm no traen ningún archivo NOTICE
ni el texto de Apache-2.0: el incluido es la copia estándar de esa licencia.

`ponyfill.js` lleva dentro el JavaScript de `zxing-wasm@3.1.6`. Las otras dependencias que
declara ese paquete (`type-fest` y `@types/emscripten`) son solo tipos y no se usan aquí.

Integridad de los paquetes (igual a la del registro de npm):

- `barcode-detector@3.2.3`: `sha512-PLinpWGiOQoQH4X+YObWZ6iXeffXKDM3d4vnOD86481SvukIfvkf7jEE/tud9oI4HTDxtDdlHaFilA5Kn7Xa7A==`
- `zxing-wasm@3.1.6`: `sha512-mU7UNuvl+hOT+nlSOQTMHZ2tM8lRMsbjDIp5IO/+HmBl/FOq77q0OSZPJ3cm42A9c1MKU6Uve67FiGdkhsrT9g==`

SHA-256 de `zxing_reader.wasm`: `5003fb4b88c4fbd1fd518a2fd8c8ad365c519e183a08c03a322dddfea3cea84e`
(el mismo que declara `ponyfill.js` en `ZXING_WASM_SHA256`).

Por defecto la librería pediría el `.wasm` a un CDN; `js/escaner.js` le da la ruta local con
`locateFile` y la CSP (`connect-src 'self'`) impide cualquier otra. Al actualizar, cambiar
`ponyfill.js` y el `.wasm` a la vez y ejecutar `node herramientas/generar-comun.js`.
