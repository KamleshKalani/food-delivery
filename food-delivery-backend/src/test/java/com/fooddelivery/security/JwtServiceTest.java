package com.fooddelivery.security;

import com.fooddelivery.user.Role;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class JwtServiceTest {

    private static final String SECRET = "unit-test-secret-that-is-at-least-32-characters";
    private final UserPrincipal user = new UserPrincipal(7L, "ali@example.com", "hash", Role.CUSTOMER, true);

    @Test
    void validTokenReturnsTheEmail() {
        JwtService jwt = new JwtService(new JwtProperties(SECRET, 60_000));
        String token = jwt.generateToken(user);
        assertThat(jwt.extractValidSubject(token)).contains("ali@example.com");
    }

    @Test
    void tamperedTokenIsRejected() {
        JwtService jwt = new JwtService(new JwtProperties(SECRET, 60_000));
        String token = jwt.generateToken(user);
        String tampered = token.substring(0, token.length() - 2) + (token.endsWith("A") ? "BB" : "AA");
        assertThat(jwt.extractValidSubject(tampered)).isEmpty();
    }

    @Test
    void tokenSignedWithAnotherKeyIsRejected() {
        String token = new JwtService(new JwtProperties("another-secret-that-is-also-32-characters-long", 60_000))
                .generateToken(user);
        assertThat(new JwtService(new JwtProperties(SECRET, 60_000)).extractValidSubject(token)).isEmpty();
    }

    @Test
    void expiredTokenIsRejected() throws InterruptedException {
        JwtService jwt = new JwtService(new JwtProperties(SECRET, 1));
        String token = jwt.generateToken(user);
        Thread.sleep(1100); // JWT expiry has one-second precision
        assertThat(jwt.extractValidSubject(token)).isEmpty();
    }

    @Test
    void garbageIsRejected() {
        JwtService jwt = new JwtService(new JwtProperties(SECRET, 60_000));
        assertThat(jwt.extractValidSubject("not-a-jwt")).isEmpty();
        assertThat(jwt.extractValidSubject("")).isEmpty();
    }
}
