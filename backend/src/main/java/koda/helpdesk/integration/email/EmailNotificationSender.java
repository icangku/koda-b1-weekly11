package koda.helpdesk.integration.email;

import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

import koda.helpdesk.config.AsyncConfiguration;
import koda.helpdesk.config.EmailProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/** Sends emails in the background. A failure is logged and doesn't affect the ticket. */
@Slf4j
@Component
@RequiredArgsConstructor
public class EmailNotificationSender {

  private final EmailApiClient emailApiClient;
  private final EmailProperties properties;

  @Async(AsyncConfiguration.EMAIL_EXECUTOR)
  public void send(EmailMessage message) {
    if (!properties.enabled()) {
      log.debug("Email API is disabled, skipped email key={}", message.idempotencyKey());
      return;
    }
    try {
      SendEmailResponse response = emailApiClient.send(message);
      log.info("Email sent key={} providerId={}", message.idempotencyKey(), response != null ? response.id() : null);
    } catch (EmailApiException ex) {
      log.error("Email failed key={} cause={}", message.idempotencyKey(), ex.getMessage());
    } catch (RuntimeException ex) {
      log.error("Email failed key={} cause={}", message.idempotencyKey(), ex.getClass().getSimpleName());
    }
  }
}
