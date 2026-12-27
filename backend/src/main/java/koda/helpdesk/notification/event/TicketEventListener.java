package koda.helpdesk.notification.event;

import java.util.List;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import koda.helpdesk.integration.email.EmailMessage;
import koda.helpdesk.integration.email.EmailNotificationSender;
import koda.helpdesk.notification.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Runs once the ticket change is committed, so a rolled back change notifies
 * nobody and a failing notification can't undo the change.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class TicketEventListener {

  private final NotificationService notificationService;
  private final EmailNotificationSender emailSender;

  @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
  public void onTicketEvent(TicketEvent event) {
    try {
      List<EmailMessage> emails = notificationService.create(event);
      emails.forEach(emailSender::send);
    } catch (RuntimeException ex) {
      // Also covers a full email queue (TaskRejectedException)
      log.error("Notification failed eventId={} type={} ticketId={} cause={}",
          event.eventId(), event.type(), event.ticketId(), ex.getClass().getSimpleName());
    }
  }
}
