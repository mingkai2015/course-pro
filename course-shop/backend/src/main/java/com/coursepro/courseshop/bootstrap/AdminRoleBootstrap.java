package com.coursepro.courseshop.bootstrap;

import com.coursepro.courseshop.config.AdminProperties;
import com.coursepro.courseshop.enums.UserRole;
import com.coursepro.courseshop.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Component
@RequiredArgsConstructor
@Slf4j
public class AdminRoleBootstrap implements ApplicationRunner {

    private final AdminProperties adminProperties;
    private final UserRepository userRepository;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        var emails = adminProperties.grantAdminEmailList();
        if (emails.isEmpty()) {
            return;
        }
        for (String email : emails) {
            userRepository.findByEmailIgnoreCase(email).ifPresentOrElse(
                    u -> {
                        if (u.getRole() != UserRole.ADMIN) {
                            u.setRole(UserRole.ADMIN);
                            u.setUpdatedAt(Instant.now());
                            log.info("Granted ADMIN role to user {}", email);
                        }
                    },
                    () -> log.warn("Admin bootstrap: no user with email {}, skip", email)
            );
        }
    }
}
