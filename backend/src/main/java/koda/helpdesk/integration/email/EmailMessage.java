package koda.helpdesk.integration.email;

/** @param idempotencyKey the same for every attempt, so a retry can't send the email twice */
public record EmailMessage(String idempotencyKey, String to, String subject, String text) {
}
