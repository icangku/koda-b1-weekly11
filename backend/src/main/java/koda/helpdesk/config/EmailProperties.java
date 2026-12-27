package koda.helpdesk.config;

import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * External email API.
 *
 * @param maxRetries extra attempts after the first one fails
 * @param retryDelay wait before the first retry; doubles for each next retry
 */
@ConfigurationProperties(prefix = "app.email")
public record EmailProperties(
    @DefaultValue("false") boolean enabled,
    String baseUrl,
    String apiKey,
    String from,
    @DefaultValue("3s") Duration connectTimeout,
    @DefaultValue("5s") Duration readTimeout,
    @DefaultValue("2") int maxRetries,
    @DefaultValue("1s") Duration retryDelay) {

  /** Leaves out the API key, which the generated method would print. */
  @Override
  public String toString() {
    return "EmailProperties[enabled=" + enabled + ", baseUrl=" + baseUrl + ", from=" + from + "]";
  }
}
