package app.ventasfruta;

import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Base de datos local del celular (SQLite).
 * Los importes se guardan en centavos y los dias como texto AAAA-MM-DD.
 */
public class Datos extends SQLiteOpenHelper {

    /** Cada cambio de tablas sube este numero y agrega su paso en onUpgrade (como una migracion). */
    static final int VERSION = 3;

    public Datos(Context c) {
        super(c, "ventas.db", null, VERSION);
    }

    @Override
    public void onCreate(SQLiteDatabase db) {
        db.execSQL("CREATE TABLE config (clave TEXT PRIMARY KEY, valor TEXT NOT NULL)");
        crearTablasV2(db);
        agregarMotivoV3(db);
    }

    @Override
    public void onUpgrade(SQLiteDatabase db, int antes, int ahora) {
        if (antes < 2) {
            crearTablasV2(db);
            db.execSQL("INSERT INTO movimientos (id, tipo, dia, hora, monto, items, anulado)"
                    + " SELECT id, 'I', dia, hora, total, items, anulada FROM ventas");
            db.execSQL("DROP TABLE ventas");
        }
        if (antes < 3) {
            agregarMotivoV3(db);
        }
    }

    /** Por que se anulo un movimiento. */
    private void agregarMotivoV3(SQLiteDatabase db) {
        db.execSQL("ALTER TABLE movimientos ADD COLUMN motivo TEXT NOT NULL DEFAULT ''");
    }

    private void crearTablasV2(SQLiteDatabase db) {
        // tipo: 'I' ingreso, 'G' gasto. pago: 'efectivo', 'qr' o vacio.
        db.execSQL("CREATE TABLE movimientos (id INTEGER PRIMARY KEY AUTOINCREMENT, tipo TEXT NOT NULL,"
                + " dia TEXT NOT NULL, hora TEXT NOT NULL DEFAULT '', monto INTEGER NOT NULL,"
                + " pago TEXT NOT NULL DEFAULT '', categoria INTEGER, proveedor INTEGER,"
                + " nota TEXT NOT NULL DEFAULT '', items TEXT NOT NULL DEFAULT '[]',"
                + " anulado INTEGER NOT NULL DEFAULT 0)");
        db.execSQL("CREATE INDEX movimientos_dia ON movimientos (dia)");
        db.execSQL("CREATE TABLE categorias (id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT NOT NULL,"
                + " color TEXT NOT NULL, fijo INTEGER NOT NULL DEFAULT 0, activo INTEGER NOT NULL DEFAULT 1)");
        db.execSQL("CREATE TABLE proveedores (id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT NOT NULL,"
                + " telefono TEXT NOT NULL DEFAULT '', color TEXT NOT NULL, logo TEXT NOT NULL DEFAULT '',"
                + " activo INTEGER NOT NULL DEFAULT 1)");
        String[][] gastos = {
                {"Luz", "#F5C842", "1"}, {"Alquiler", "#7A4FBF", "1"}, {"Gas", "#F08A24", "1"}, {"Agua", "#1C9A9A", "1"},
                {"Compra de frutas", "#3E9B4F", "0"}, {"Compra de materiales", "#8A5A3B", "0"},
                {"Compra de ingredientes", "#E86AA6", "0"}, {"Otros", "#8C9590", "0"}};
        for (String[] g : gastos) {
            db.execSQL("INSERT INTO categorias (nombre, color, fijo) VALUES (?, ?, ?)", g);
        }
        String[][] proveedores = {{"PIL", "#1F5FBF"}, {"Delicia", "#C62F3B"}};
        for (String[] p : proveedores) {
            db.execSQL("INSERT INTO proveedores (nombre, color) VALUES (?, ?)", p);
        }
    }

    /* ---------- Configuracion ---------- */

    public String leer(String clave) {
        try (Cursor c = getReadableDatabase().rawQuery(
                "SELECT valor FROM config WHERE clave = ?", new String[]{clave})) {
            return c.moveToFirst() ? c.getString(0) : "";
        }
    }

    public void guardar(String clave, String valor) {
        ContentValues v = new ContentValues();
        v.put("clave", clave);
        v.put("valor", valor);
        getWritableDatabase().insertWithOnConflict("config", null, v, SQLiteDatabase.CONFLICT_REPLACE);
    }

    /* ---------- Movimientos (ingresos y gastos) ---------- */

    public int registrar(String json) throws JSONException {
        return (int) getWritableDatabase().insertOrThrow(
                "movimientos", null, valores("movimientos", new JSONObject(json)));
    }

    /** Guarda varios movimientos juntos: o entran todos o ninguno. Devuelve sus id. */
    public String registrarVarios(String json) throws JSONException {
        JSONArray lista = new JSONArray(json);
        JSONArray ids = new JSONArray();
        SQLiteDatabase db = getWritableDatabase();
        db.beginTransaction();
        try {
            for (int i = 0; i < lista.length(); i++) {
                ids.put(registrar(lista.getJSONObject(i).toString()));
            }
            db.setTransactionSuccessful();
        } finally {
            db.endTransaction();
        }
        return ids.toString();
    }

    /** No se borra: queda tachado en el historial, con su motivo, y deja de sumar. */
    public void anular(int id, String motivo) {
        ContentValues v = new ContentValues();
        v.put("anulado", 1);
        v.put("motivo", motivo);
        getWritableDatabase().update("movimientos", v, "id = ?", new String[]{String.valueOf(id)});
    }

    public int contarMovimientos() {
        try (Cursor c = getReadableDatabase().rawQuery("SELECT COUNT(*) FROM movimientos", null)) {
            c.moveToFirst();
            return c.getInt(0);
        }
    }

    /** Borra ingresos y gastos. Quedan productos, proveedores, tipos de gasto y ajustes. */
    public void borrarMovimientos() {
        getWritableDatabase().delete("movimientos", null, null);
    }

    /** Movimientos entre dos dias, el mas reciente primero. proveedor 0 = todos. */
    public String movimientos(String desde, String hasta, int proveedor) throws JSONException {
        return lista("SELECT m.id, m.tipo, m.dia, m.hora, m.monto, m.pago, m.nota, m.items, m.anulado, m.motivo,"
                + " COALESCE(p.nombre, c.nombre, '') AS nombre, COALESCE(p.color, c.color, '') AS color"
                + " FROM movimientos m LEFT JOIN categorias c ON c.id = m.categoria"
                + " LEFT JOIN proveedores p ON p.id = m.proveedor"
                + " WHERE m.dia BETWEEN ? AND ?" + (proveedor > 0 ? " AND m.proveedor = " + proveedor : "")
                + " ORDER BY m.dia DESC, m.id DESC", desde, hasta).toString();
    }

    /** Totales de un periodo: ingresos por forma de pago y por producto, gastos por tipo y proveedor. */
    public String resumen(String desde, String hasta) throws JSONException {
        JSONObject r = new JSONObject();
        r.put("pagos", lista("SELECT pago, SUM(monto) AS total, COUNT(*) AS n FROM movimientos"
                + " WHERE tipo = 'I' AND anulado = 0 AND dia BETWEEN ? AND ? GROUP BY pago", desde, hasta));
        r.put("gastos", lista("SELECT m.categoria, m.proveedor, COALESCE(p.nombre, c.nombre, 'Sin tipo') AS nombre,"
                + " COALESCE(p.color, c.color, '#8C9590') AS color, SUM(m.monto) AS total, COUNT(*) AS n,"
                + " MAX(m.dia) AS ultimo FROM movimientos m LEFT JOIN categorias c ON c.id = m.categoria"
                + " LEFT JOIN proveedores p ON p.id = m.proveedor"
                + " WHERE m.tipo = 'G' AND m.anulado = 0 AND m.dia BETWEEN ? AND ?"
                + " GROUP BY m.categoria, m.proveedor ORDER BY total DESC", desde, hasta));

        Map<String, long[]> productos = new LinkedHashMap<>();
        long general = 0;
        try (Cursor c = getReadableDatabase().rawQuery("SELECT items, monto FROM movimientos"
                + " WHERE tipo = 'I' AND anulado = 0 AND dia BETWEEN ? AND ?", new String[]{desde, hasta})) {
            while (c.moveToNext()) {
                JSONArray items = new JSONArray(c.getString(0));
                if (items.length() == 0) {
                    general += c.getLong(1);
                }
                for (int i = 0; i < items.length(); i++) {
                    JSONObject o = items.getJSONObject(i);
                    long[] t = productos.get(o.getString("nombre"));
                    if (t == null) {
                        t = new long[2];
                        productos.put(o.getString("nombre"), t);
                    }
                    t[0] += o.getLong("cant");
                    t[1] += o.getLong("cant") * o.getLong("precio");
                }
            }
        }
        JSONArray ps = new JSONArray();
        for (Map.Entry<String, long[]> e : productos.entrySet()) {
            ps.put(new JSONObject().put("nombre", e.getKey())
                    .put("cant", e.getValue()[0]).put("total", e.getValue()[1]));
        }
        r.put("productos", ps);
        r.put("general", general);
        return r.toString();
    }

    /** Ingresos y gastos agrupados: largo 10 = por dia, largo 7 = por mes. */
    public String agrupado(String desde, String hasta, int largo) throws JSONException {
        return lista("SELECT substr(dia, 1, " + largo + ") AS periodo,"
                + " SUM(CASE WHEN tipo = 'I' THEN monto ELSE 0 END) AS ingresos,"
                + " SUM(CASE WHEN tipo = 'G' THEN monto ELSE 0 END) AS gastos"
                + " FROM movimientos WHERE anulado = 0 AND dia BETWEEN ? AND ?"
                + " GROUP BY periodo ORDER BY periodo", desde, hasta).toString();
    }

    /* ---------- Fichas: categorias de gasto y proveedores ---------- */

    public String fichas(String tabla) throws JSONException {
        columnas(tabla);
        return lista("SELECT * FROM " + tabla + " WHERE activo = 1 ORDER BY id").toString();
    }

    /** Crea la ficha si no trae id; si lo trae, la actualiza. */
    public int guardarFicha(String tabla, String json) throws JSONException {
        JSONObject o = new JSONObject(json);
        ContentValues v = valores(tabla, o);
        int id = o.optInt("id");
        if (id == 0) {
            return (int) getWritableDatabase().insertOrThrow(tabla, null, v);
        }
        getWritableDatabase().update(tabla, v, "id = ?", new String[]{String.valueOf(id)});
        return id;
    }

    /** Se oculta en vez de borrarse, para que los reportes anteriores sigan completos. */
    public void quitarFicha(String tabla, int id) {
        columnas(tabla);
        getWritableDatabase().execSQL("UPDATE " + tabla + " SET activo = 0 WHERE id = " + id);
    }

    /* ---------- Copia de seguridad ---------- */

    private static final String[] TABLAS = {"categorias", "proveedores", "movimientos"};

    /** Todo menos la contrasena, en JSON. */
    public String exportar() throws JSONException {
        JSONObject o = new JSONObject();
        o.put("app", "ventasfruta");
        o.put("version", VERSION);
        o.put("config", lista("SELECT clave, valor FROM config WHERE clave NOT LIKE 'clave%'"));
        for (String t : TABLAS) {
            o.put(t, lista("SELECT * FROM " + t + " ORDER BY id"));
        }
        return o.toString();
    }

    /** Reemplaza todos los datos. Si algo falla no cambia nada. */
    public void importar(String json) throws JSONException {
        JSONObject o = new JSONObject(json);
        if (!"ventasfruta".equals(o.optString("app")) || o.getInt("version") > VERSION) {
            throw new JSONException("No es una copia compatible");
        }
        SQLiteDatabase db = getWritableDatabase();
        db.beginTransaction();
        try {
            db.delete("config", "clave NOT LIKE 'clave%'", null);
            JSONArray config = o.getJSONArray("config");
            for (int i = 0; i < config.length(); i++) {
                JSONObject f = config.getJSONObject(i);
                if (!f.getString("clave").startsWith("clave")) {
                    guardar(f.getString("clave"), f.getString("valor"));
                }
            }
            for (String t : TABLAS) {
                db.delete(t, null, null);
                JSONArray filas = o.getJSONArray(t);
                for (int i = 0; i < filas.length(); i++) {
                    ContentValues v = valores(t, filas.getJSONObject(i));
                    v.put("id", filas.getJSONObject(i).getInt("id"));
                    db.insertOrThrow(t, null, v);
                }
            }
            db.setTransactionSuccessful();
        } finally {
            db.endTransaction();
        }
    }

    /* ---------- Ayudas ---------- */

    private static String[] columnas(String tabla) {
        switch (tabla) {
            case "categorias":
                return new String[]{"nombre", "color", "fijo", "activo"};
            case "proveedores":
                return new String[]{"nombre", "telefono", "color", "logo", "activo"};
            case "movimientos":
                return new String[]{"tipo", "dia", "hora", "monto", "pago", "categoria", "proveedor",
                        "nota", "items", "anulado", "motivo"};
            default:
                throw new IllegalArgumentException(tabla);
        }
    }

    private static ContentValues valores(String tabla, JSONObject o) throws JSONException {
        ContentValues v = new ContentValues();
        for (String col : columnas(tabla)) {
            if (o.isNull(col)) {
                continue;
            }
            Object x = o.get(col);
            if (x instanceof Number) {
                v.put(col, ((Number) x).longValue());
            } else {
                v.put(col, x.toString());
            }
        }
        return v;
    }

    private JSONArray lista(String sql, String... args) throws JSONException {
        JSONArray filas = new JSONArray();
        try (Cursor c = getReadableDatabase().rawQuery(sql, args)) {
            while (c.moveToNext()) {
                JSONObject o = new JSONObject();
                for (int i = 0; i < c.getColumnCount(); i++) {
                    if (c.getType(i) == Cursor.FIELD_TYPE_INTEGER) {
                        o.put(c.getColumnName(i), c.getLong(i));
                    } else if (c.getType(i) != Cursor.FIELD_TYPE_NULL) {
                        o.put(c.getColumnName(i), c.getString(i));
                    }
                }
                filas.put(o);
            }
        }
        return filas;
    }
}
