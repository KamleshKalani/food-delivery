package com.fooddelivery.config;

import com.fooddelivery.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;

class AdminSeederTest {

    @Test
    void refusesToCreateAnAdminWithThePlaceholderPassword() {
        UserRepository users = mock(UserRepository.class);
        AdminSeeder seeder = new AdminSeeder(users, mock(PasswordEncoder.class));
        ReflectionTestUtils.setField(seeder, "adminEmail", "admin@fooddash.local");
        ReflectionTestUtils.setField(seeder, "adminPassword", "change-me");

        assertThatThrownBy(() -> seeder.run(null))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("ADMIN_PASSWORD");
        verifyNoInteractions(users);
    }
}
