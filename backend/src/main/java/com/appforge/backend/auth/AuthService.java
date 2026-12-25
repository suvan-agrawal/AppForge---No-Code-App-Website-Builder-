package com.appforge.backend.auth;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.appforge.backend.auth.AuthDtos.AuthResponse;
import com.appforge.backend.auth.AuthDtos.LoginRequest;
import com.appforge.backend.auth.AuthDtos.RegisterRequest;
import com.appforge.backend.auth.AuthDtos.UserResponse;
import com.appforge.backend.common.ApiException;
import com.appforge.backend.user.User;
import com.appforge.backend.user.UserRepository;

import org.springframework.http.HttpStatus;

@Service
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwt;

    public AuthService(UserRepository users, PasswordEncoder passwordEncoder, JwtService jwt) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.jwt = jwt;
    }

    public AuthResponse register(RegisterRequest req) {
        String email = normalize(req.email());
        if (users.existsByEmail(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "Email is already registered");
        }
        User saved = users.save(new User(email, passwordEncoder.encode(req.password()), req.displayName().trim()));
        return toResponse(saved);
    }

    public AuthResponse login(LoginRequest req) {
        // Same error for unknown email and wrong password so attackers can't probe which emails exist
        User user = users.findByEmail(normalize(req.email()))
                .filter(u -> passwordEncoder.matches(req.password(), u.getPasswordHash()))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));
        return toResponse(user);
    }

    public UserResponse currentUser(long userId) {
        User user = users.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "User no longer exists"));
        return toUserResponse(user);
    }

    private AuthResponse toResponse(User user) {
        return new AuthResponse(jwt.createToken(user), "Bearer", jwt.ttlSeconds(), toUserResponse(user));
    }

    private UserResponse toUserResponse(User u) {
        return new UserResponse(u.getId(), u.getEmail(), u.getDisplayName());
    }

    private String normalize(String email) {
        return email.trim().toLowerCase();
    }
}
