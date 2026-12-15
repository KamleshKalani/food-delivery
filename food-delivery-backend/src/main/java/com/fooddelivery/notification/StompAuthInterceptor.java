package com.fooddelivery.notification;

import com.fooddelivery.security.CustomUserDetailsService;
import com.fooddelivery.security.JwtService;
import com.fooddelivery.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Component;

/**
 * Secures the STOMP channel:
 * CONNECT needs a valid JWT ("Authorization: Bearer ..." native header),
 * SUBSCRIBE is allowed only to the user's own queues (/user/queue/...),
 * SEND is not allowed at all (the server only pushes).
 */
@Component
@RequiredArgsConstructor
public class StompAuthInterceptor implements ChannelInterceptor {

    private static final String BEARER = "Bearer ";

    private final JwtService jwtService;
    private final CustomUserDetailsService userDetailsService;

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null || accessor.getCommand() == null) {
            return message;
        }
        switch (accessor.getCommand()) {
            case CONNECT -> accessor.setUser(authenticate(accessor.getFirstNativeHeader("Authorization")));
            case SUBSCRIBE -> {
                String destination = accessor.getDestination();
                if (accessor.getUser() == null || destination == null || !destination.startsWith("/user/queue/")) {
                    throw new AccessDeniedException("Subscription not allowed");
                }
            }
            case SEND -> throw new AccessDeniedException("Sending messages is not allowed");
            default -> {
                // DISCONNECT, UNSUBSCRIBE, ACK etc. need no checks
            }
        }
        return message;
    }

    private UsernamePasswordAuthenticationToken authenticate(String header) {
        if (header == null || !header.startsWith(BEARER)) {
            throw new AccessDeniedException("Missing token");
        }
        String email = jwtService.extractValidSubject(header.substring(BEARER.length()))
                .orElseThrow(() -> new AccessDeniedException("Invalid or expired token"));
        try {
            UserPrincipal user = userDetailsService.loadUserByUsername(email);
            if (!user.isEnabled()) {
                throw new AccessDeniedException("Account disabled");
            }
            // Principal name = email, which is what convertAndSendToUser targets.
            return new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities());
        } catch (UsernameNotFoundException e) {
            throw new AccessDeniedException("User not found");
        }
    }
}
