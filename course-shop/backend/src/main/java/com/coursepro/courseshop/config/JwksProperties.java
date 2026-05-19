package com.coursepro.courseshop.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.NoSuchAlgorithmException;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.security.spec.InvalidKeySpecException;
import java.security.spec.PKCS8EncodedKeySpec;
import java.security.spec.X509EncodedKeySpec;
import java.util.Base64;

import jakarta.annotation.PostConstruct;

@Data
@Component
@ConfigurationProperties(prefix = "app.jwks")
public class JwksProperties {

    private String publicKeyPem = "";
    private String privateKeyPem = "";

    private transient RSAPublicKey publicKey;
    private transient RSAPrivateKey privateKey;

    @PostConstruct
    public void init() throws NoSuchAlgorithmException, InvalidKeySpecException {
        if (publicKeyPem == null || publicKeyPem.isBlank()) {
            generateKeyPair();
        } else {
            loadKeyPair();
        }
    }

    private void generateKeyPair() throws NoSuchAlgorithmException {
        KeyPairGenerator keyGen = KeyPairGenerator.getInstance("RSA");
        keyGen.initialize(2048);
        KeyPair pair = keyGen.generateKeyPair();
        this.publicKey = (RSAPublicKey) pair.getPublic();
        this.privateKey = (RSAPrivateKey) pair.getPrivate();
        this.publicKeyPem = toPem(publicKey.getEncoded());
        this.privateKeyPem = toPem(privateKey.getEncoded());
    }

    private void loadKeyPair() throws NoSuchAlgorithmException, InvalidKeySpecException {
        KeyFactory keyFactory = KeyFactory.getInstance("RSA");
        byte[] publicKeyBytes = Base64.getDecoder().decode(publicKeyPem);
        byte[] privateKeyBytes = Base64.getDecoder().decode(privateKeyPem);
        this.publicKey = (RSAPublicKey) keyFactory.generatePublic(new X509EncodedKeySpec(publicKeyBytes));
        this.privateKey = (RSAPrivateKey) keyFactory.generatePrivate(new PKCS8EncodedKeySpec(privateKeyBytes));
    }

    private String toPem(byte[] encoded) {
        return "-----BEGIN PUBLIC KEY-----\n" +
                Base64.getMimeEncoder(64, "\n".getBytes()).encodeToString(encoded) +
                "\n-----END PUBLIC KEY-----";
    }

    public RSAPublicKey getPublicKey() {
        if (publicKey == null) {
            try {
                loadKeyPair();
            } catch (Exception e) {
                throw new RuntimeException("Failed to load JWKS public key", e);
            }
        }
        return publicKey;
    }

    public RSAPrivateKey getPrivateKey() {
        if (privateKey == null) {
            try {
                loadKeyPair();
            } catch (Exception e) {
                throw new RuntimeException("Failed to load JWKS private key", e);
            }
        }
        return privateKey;
    }
}
