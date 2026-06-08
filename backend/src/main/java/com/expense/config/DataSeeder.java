package com.expense.config;

import com.expense.model.User;
import com.expense.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        seedAdmin("Shane Trajeev", "shanetrajeev96@gmail.com", "shanet12#");
        seedAdmin("Super Admin",   "admin@expenseflow.com",    "Admin@123");

        if (!userRepository.existsByEmail("manager@expenseflow.com")) {
            User manager = User.builder()
                    .name("Default Manager")
                    .email("manager@expenseflow.com")
                    .password(passwordEncoder.encode("Manager@123"))
                    .role(User.Role.MANAGER)
                    .department("Management")
                    .build();
            userRepository.save(manager);
            log.info("==============================================");
            log.info("  Default manager created:");
            log.info("  Email   : manager@expenseflow.com");
            log.info("  Password: Manager@123");
            log.info("==============================================");
        }
    }

    private void seedAdmin(String name, String email, String password) {
        if (userRepository.existsByEmail(email)) return;
        userRepository.save(User.builder()
                .name(name)
                .email(email)
                .password(passwordEncoder.encode(password))
                .role(User.Role.ADMIN)
                .department("Management")
                .build());
        log.info("==============================================");
        log.info("  Admin account ready:");
        log.info("  Email   : {}", email);
        log.info("  Password: {}", password);
        log.info("==============================================");
    }
}
