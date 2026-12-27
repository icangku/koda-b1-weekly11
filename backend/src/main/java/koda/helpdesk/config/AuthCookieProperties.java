package koda.helpdesk.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * @param secure   send the cookie over HTTPS only; browsers require this for sameSite "None"
 * @param sameSite "Strict", "Lax" or "None"
 */
@ConfigurationProperties(prefix = "app.auth-cookie")
public record AuthCookieProperties(
    @DefaultValue("true") boolean secure,
    @DefaultValue("Strict") String sameSite) {
}
