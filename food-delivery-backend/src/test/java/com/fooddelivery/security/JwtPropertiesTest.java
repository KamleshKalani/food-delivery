package com.fooddelivery.security;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class JwtPropertiesTest {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    @Test
    void thePlaceholderSecretFromEnvExampleIsRejected() {
        var props = new JwtProperties("change-me-to-a-long-random-string-of-at-least-32-chars", 3_600_000);
        assertThat(validator.validate(props))
                .extracting(v -> v.getMessage())
                .anyMatch(m -> m.contains("placeholder"));
    }

    @Test
    void aRealSecretIsAccepted() {
        var props = new JwtProperties("x7Qp2Lm9Vt4Rk8Wn3Hs6Jd1Fb5Gc0Ya2Ze7Uo4Ii", 3_600_000);
        assertThat(validator.validate(props)).isEmpty();
    }
}
