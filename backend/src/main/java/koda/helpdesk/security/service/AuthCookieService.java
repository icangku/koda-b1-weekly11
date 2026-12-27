package koda.helpdesk.security.service;

import java.time.Duration;

import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseCookie;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;
import org.springframework.security.oauth2.server.resource.web.DefaultBearerTokenResolver;
import org.springframework.stereotype.Component;
import org.springframework.web.util.WebUtils;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import koda.helpdesk.config.AuthCookieProperties;
import lombok.RequiredArgsConstructor;

/**
 * Keeps the JWT of a browser in an HttpOnly cookie, out of reach of JavaScript.
 * Other clients can still send it in the Authorization header, which goes first.
 */
@Component
@RequiredArgsConstructor
public class AuthCookieService implements BearerTokenResolver {
  public static final String COOKIE_NAME = "kodadesk_token";

  private final AuthCookieProperties properties;
  private final BearerTokenResolver headerResolver = new DefaultBearerTokenResolver();

  public ResponseCookie create(String token, long expirationSeconds) {
    return cookie(token, Duration.ofSeconds(expirationSeconds));
  }

  /** Makes the browser delete the cookie. */
  public ResponseCookie clear() {
    return cookie("", Duration.ZERO);
  }

  @Override
  public String resolve(HttpServletRequest request) {
    String token = headerResolver.resolve(request);
    if (token != null || isLoginOrLogout(request)) {
      return token;
    }
    Cookie cookie = WebUtils.getCookie(request, COOKIE_NAME);
    return cookie != null && !cookie.getValue().isBlank() ? cookie.getValue() : null;
  }

  /** An outdated cookie must not keep anyone from signing in, registering or signing out. */
  private boolean isLoginOrLogout(HttpServletRequest request) {
    return HttpMethod.POST.matches(request.getMethod())
        && request.getRequestURI().startsWith(request.getContextPath() + "/api/auth/");
  }

  private ResponseCookie cookie(String value, Duration maxAge) {
    return ResponseCookie.from(COOKIE_NAME, value)
        .httpOnly(true)
        .secure(properties.secure())
        .sameSite(properties.sameSite())
        .path("/api")
        .maxAge(maxAge)
        .build();
  }
}
