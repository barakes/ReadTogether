package io.github.barakes.readtogether.accounts;

import org.springframework.stereotype.Component;

import io.github.barakes.readtogether.Errors;

/** Reads "Authorization: Bearer <token>" and finds whose it is. */
@Component
public class CurrentParent {

    private static final String PREFIX = "Bearer ";

    private final AccountService accounts;

    public CurrentParent(AccountService accounts) {
        this.accounts = accounts;
    }

    public Parent of(String authorization) {
        return accounts.parentOf(tokenOf(authorization));
    }

    static String tokenOf(String authorization) {
        if (authorization == null || !authorization.startsWith(PREFIX)) {
            throw new Errors.Unauthorized();
        }
        return authorization.substring(PREFIX.length()).trim();
    }
}
