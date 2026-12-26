# Snack Energía

App Android para un negocio de ensaladas de frutas: ingresos, gastos, proveedores, reportes y gráficos.
Funciona sin internet y guarda todo en el celular.

## Dónde está cada cosa

| Archivo | Qué es |
|---|---|
| `assets/index.html`, `estilo.css`, `app.js` | Las pantallas (HTML, CSS y JavaScript) |
| `assets/grafico.js` | El gráfico de meses |
| `src/app/ventasfruta/Datos.java` | Base de datos SQLite: tablas, consultas y migraciones |
| `src/app/ventasfruta/Clave.java` | Contraseña de entrada y código de recuperación |
| `src/app/ventasfruta/MainActivity.java` | Conecta las pantallas con el celular (`Celular.xxx()` en `app.js`) |

## Compilar

En Ubuntu o WSL, con `firma.jks` y `firma.clave` en esta carpeta (no están en Git):

```bash
sudo apt install default-jdk aapt apksigner zipalign dalvik-exchange zip
```

```bash
ANDROID_JAR=/ruta/android.jar ./compilar.sh
```

## Cambiar la base de datos

Los celulares ya tienen datos, así que las tablas se cambian con una migración: subir `VERSION` en
`Datos.java`, agregar el paso en `onUpgrade` y subir `versionCode` en `AndroidManifest.xml`.
