package app.ventasfruta;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebView;

import org.json.JSONException;

import java.io.OutputStream;
import java.security.GeneralSecurityException;

/** Muestra la pantalla (assets/index.html) y la conecta con la base de datos local. */
public class MainActivity extends Activity {

    private static final int ELEGIR_ARCHIVO = 1;
    private static final int GUARDAR_COPIA = 2;

    private WebView web;
    private Datos datos;
    private Clave clave;
    private ValueCallback<Uri[]> archivoElegido;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        datos = new Datos(this);
        clave = new Clave(datos);
        web = new WebView(this);
        web.setBackgroundColor(0xFF0B5D45);
        web.getSettings().setJavaScriptEnabled(true);
        web.addJavascriptInterface(new Puente(), "Celular");
        // Permite que <input type="file"> abra la galeria o los archivos del celular.
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> alElegir, FileChooserParams p) {
                if (archivoElegido != null) {
                    archivoElegido.onReceiveValue(null);
                }
                archivoElegido = alElegir;
                if (!abrir(p.createIntent(), ELEGIR_ARCHIVO)) {
                    archivoElegido = null;
                    return false;
                }
                return true;
            }
        });
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }

    private boolean abrir(Intent i, int pedido) {
        try {
            startActivityForResult(i, pedido);
            return true;
        } catch (ActivityNotFoundException e) {
            return false;
        }
    }

    @Override
    protected void onActivityResult(int pedido, int resultado, Intent datosIntent) {
        super.onActivityResult(pedido, resultado, datosIntent);
        if (pedido == ELEGIR_ARCHIVO && archivoElegido != null) {
            archivoElegido.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultado, datosIntent));
            archivoElegido = null;
        } else if (pedido == GUARDAR_COPIA && resultado == RESULT_OK && datosIntent != null) {
            boolean ok = escribirCopia(datosIntent.getData());
            web.evaluateJavascript("copiaTerminada(" + ok + ")", null);
        }
    }

    private boolean escribirCopia(Uri destino) {
        try (OutputStream salida = getContentResolver().openOutputStream(destino)) {
            salida.write(datos.exportar().getBytes("UTF-8"));
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("atras()", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String atendido) {
                if (!"true".equals(atendido)) {
                    moveTaskToBack(true);
                }
            }
        });
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        datos.close();
        super.onDestroy();
    }

    /** Funciones que la pantalla puede llamar desde JavaScript como Celular.xxx(). */
    public class Puente {
        @JavascriptInterface
        public String leer(String nombre) {
            return datos.leer(nombre);
        }

        @JavascriptInterface
        public void guardar(String nombre, String valor) {
            datos.guardar(nombre, valor);
        }

        @JavascriptInterface
        public int registrar(String json) throws JSONException {
            return datos.registrar(json);
        }

        @JavascriptInterface
        public String registrarVarios(String json) throws JSONException {
            return datos.registrarVarios(json);
        }

        @JavascriptInterface
        public void anular(int id, String motivo) {
            datos.anular(id, motivo);
        }

        @JavascriptInterface
        public int contarMovimientos() {
            return datos.contarMovimientos();
        }

        /** Pide la contrasena aqui, no solo en la pantalla, porque no se puede deshacer. */
        @JavascriptInterface
        public boolean borrarMovimientos(String contrasena) throws GeneralSecurityException {
            if (!clave.verificar(contrasena)) {
                return false;
            }
            datos.borrarMovimientos();
            return true;
        }

        @JavascriptInterface
        public String movimientos(String desde, String hasta, int proveedor) throws JSONException {
            return datos.movimientos(desde, hasta, proveedor);
        }

        @JavascriptInterface
        public String resumen(String desde, String hasta) throws JSONException {
            return datos.resumen(desde, hasta);
        }

        @JavascriptInterface
        public String agrupado(String desde, String hasta, int largo) throws JSONException {
            return datos.agrupado(desde, hasta, largo);
        }

        @JavascriptInterface
        public String fichas(String tabla) throws JSONException {
            return datos.fichas(tabla);
        }

        @JavascriptInterface
        public int guardarFicha(String tabla, String json) throws JSONException {
            return datos.guardarFicha(tabla, json);
        }

        @JavascriptInterface
        public void quitarFicha(String tabla, int id) {
            datos.quitarFicha(tabla, id);
        }

        @JavascriptInterface
        public boolean hayClave() {
            return clave.existe();
        }

        @JavascriptInterface
        public String crearClave(String nueva) throws GeneralSecurityException {
            return clave.crear(nueva);
        }

        @JavascriptInterface
        public boolean verificarClave(String texto) throws GeneralSecurityException {
            return clave.verificar(texto);
        }

        @JavascriptInterface
        public boolean cambiarClave(String prueba, String nueva) throws GeneralSecurityException {
            return clave.cambiar(prueba, nueva);
        }

        /** Abre "Guardar como" del celular. El resultado llega a copiaTerminada(). */
        @JavascriptInterface
        public void guardarCopia(String nombre) {
            final Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType("application/json");
            i.putExtra(Intent.EXTRA_TITLE, nombre);
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (!abrir(i, GUARDAR_COPIA)) {
                        web.evaluateJavascript("copiaTerminada(false)", null);
                    }
                }
            });
        }

        @JavascriptInterface
        public boolean restaurar(String json) {
            try {
                datos.importar(json);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void compartir(String texto) {
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType("text/plain");
            i.putExtra(Intent.EXTRA_TEXT, texto);
            startActivity(Intent.createChooser(i, "Compartir reporte"));
        }

        /** Abre el marcador con el numero puesto; la persona decide si llama. */
        @JavascriptInterface
        public void llamar(String telefono) {
            abrir(new Intent(Intent.ACTION_DIAL, Uri.fromParts("tel", telefono, null)), 0);
        }
    }
}
