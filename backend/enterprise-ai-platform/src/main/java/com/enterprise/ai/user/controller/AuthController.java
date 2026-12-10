package com.enterprise.ai.user.controller;

import com.enterprise.ai.user.dto.AuthResponse;
import com.enterprise.ai.user.dto.LoginRequest;
import com.enterprise.ai.user.dto.RegisterRequest;
import com.enterprise.ai.user.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("api/v1/auth")
public class AuthController {
    private AuthService authService;


    public AuthController(AuthService service){
        this.authService=service;
    }

    @PostMapping("/register")
    public ResponseEntity<Map<String,String>> regiter(@Valid @RequestBody RegisterRequest request){
        System.out.println("In Register Controller ");
        authService.register(request);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("message","User registered successfully"));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request){
        return ResponseEntity.ok(
                authService.login(request)
        );
    }
}
