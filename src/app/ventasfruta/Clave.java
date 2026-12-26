package app.ventasfruta;

import android.util.Base64;

import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

/** Contrasena de entrada y codigo de recuperacion. Solo se guarda su hash, nunca el texto. */
class Clave {

    private final Datos datos;

    Clave(Datos datos) {
        this.datos = datos;
    }

    boolean existe() {
        return !datos.leer("clave").isEmpty();
    }

    /** Primera contrasena. Devuelve el codigo de recuperacion, que se muestra una sola vez. */
    String crear(String nueva) throws GeneralSecurityException {
        if (existe()) {
            throw new IllegalStateException("Ya hay contrasena");
        }
        String codigo = String.valueOf(10000000 + new SecureRandom().nextInt(90000000));
        datos.guardar("clave_codigo", cifrar(codigo));
        datos.guardar("clave", cifrar(nueva));
        return codigo;
    }

    boolean verificar(String texto) throws GeneralSecurityException {
        return coincide(texto, datos.leer("clave"));
    }

    /** prueba: la contrasena actual o el codigo de recuperacion. */
    boolean cambiar(String prueba, String nueva) throws GeneralSecurityException {
        if (!verificar(prueba) && !coincide(prueba, datos.leer("clave_codigo"))) {
            return false;
        }
        datos.guardar("clave", cifrar(nueva));
        return true;
    }

    private static String cifrar(String texto) throws GeneralSecurityException {
        byte[] sal = new byte[16];
        new SecureRandom().nextBytes(sal);
        return Base64.encodeToString(sal, Base64.NO_WRAP) + ":"
                + Base64.encodeToString(hash(texto, sal), Base64.NO_WRAP);
    }

    private static boolean coincide(String texto, String guardado) throws GeneralSecurityException {
        String[] p = guardado.split(":");
        return p.length == 2 && MessageDigest.isEqual(
                hash(texto, Base64.decode(p[0], Base64.NO_WRAP)), Base64.decode(p[1], Base64.NO_WRAP));
    }

    private static byte[] hash(String texto, byte[] sal) throws GeneralSecurityException {
        return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA1")
                .generateSecret(new PBEKeySpec(texto.toCharArray(), sal, 20000, 256)).getEncoded();
    }
}
