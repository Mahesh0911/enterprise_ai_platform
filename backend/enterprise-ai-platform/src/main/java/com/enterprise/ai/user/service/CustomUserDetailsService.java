package com.enterprise.ai.user.service;

import com.enterprise.ai.user.entity.AppUser;
import com.enterprise.ai.user.repository.UserRepository;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    public CustomUserDetailsService(UserRepository userRepository){
        this.userRepository=userRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        AppUser user=userRepository.findByEmail(email)
                .orElseThrow(()->new UsernameNotFoundException("User Not Found"));
        String[] authorities= user.getRoles()
                .stream()
                .map(role-> "ROLE_"+role.name())
                .toArray(String[]::new);

        return User.withUsername(user.getEmail())
                .password(user.getPassword_hash())
                .authorities(authorities)
                .disabled(!user.getEnabled())
                .build();
    }
}
