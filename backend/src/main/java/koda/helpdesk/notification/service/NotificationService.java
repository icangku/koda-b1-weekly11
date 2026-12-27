package koda.helpdesk.notification.service;

import java.time.OffsetDateTime;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import koda.helpdesk.common.dto.PageResponse;
import koda.helpdesk.exception.ResourceNotFoundException;
import koda.helpdesk.integration.email.EmailMessage;
import koda.helpdesk.notification.dto.NotificationResponse;
import koda.helpdesk.notification.entity.Notification;
import koda.helpdesk.notification.event.TicketEvent;
import koda.helpdesk.notification.repository.NotificationRepository;
import koda.helpdesk.ticket.entity.Ticket;
import koda.helpdesk.ticket.repository.TicketRepository;
import koda.helpdesk.user.entity.User;
import koda.helpdesk.user.repository.UserRepository;
import koda.helpdesk.user.service.CurrentUserService;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class NotificationService {

  private static final Sort NEWEST_FIRST = Sort.by(Sort.Direction.DESC, "createdAt", "id");

  private final NotificationRepository notificationRepository;
  private final TicketRepository ticketRepository;
  private final UserRepository userRepository;
  private final CurrentUserService currentUserService;

  /**
   * Saves one notification per recipient in its own transaction.
   *
   * @return the emails to send for this event, if its type is emailed
   */
  @Transactional(propagation = Propagation.REQUIRES_NEW)
  public List<EmailMessage> create(TicketEvent event) {
    Ticket ticket = ticketRepository.getReferenceById(event.ticketId());
    List<User> recipients = userRepository.findAllById(event.recipientIds()).stream()
        .filter(user -> Boolean.TRUE.equals(user.getIsActive()))
        .toList();

    notificationRepository.saveAll(recipients.stream()
        .map(user -> Notification.builder()
            .user(user)
            .ticket(ticket)
            .type(event.type())
            .title(event.type().getTitle())
            .message(event.message())
            .build())
        .toList());

    if (!event.type().isEmailed()) {
      return List.of();
    }
    return recipients.stream()
        .map(user -> new EmailMessage(
            event.eventId() + "-" + user.getId(),
            user.getEmail(),
            "[KodaDesk] " + event.type().getTitle(),
            "Hi " + user.getFullName() + ",\n\n" + event.message()
                + "\nSign in to KodaDesk to see the details.\n"))
        .toList();
  }

  @Transactional(readOnly = true)
  public PageResponse<NotificationResponse> getMine(boolean unreadOnly, int page, int size, String username) {
    Long userId = currentUserService.findActive(username).getId();
    Pageable pageable = PageResponse.pageable(page, size, NEWEST_FIRST);
    Page<Notification> notifications = unreadOnly
        ? notificationRepository.findByUserIdAndIsReadFalse(userId, pageable)
        : notificationRepository.findByUserId(userId, pageable);
    return PageResponse.from(notifications, NotificationResponse::from);
  }

  @Transactional(readOnly = true)
  public long countUnread(String username) {
    return notificationRepository.countByUserIdAndIsReadFalse(currentUserService.findActive(username).getId());
  }

  /** Reading it again keeps the time it was first read. */
  @Transactional
  public NotificationResponse markAsRead(Long id, String username) {
    Long userId = currentUserService.findActive(username).getId();
    // Someone else's notification looks the same as one that doesn't exist
    Notification notification = notificationRepository.findByIdAndUserId(id, userId)
        .orElseThrow(() -> new ResourceNotFoundException("Notification not found with id: " + id));
    if (!Boolean.TRUE.equals(notification.getIsRead())) {
      notification.setIsRead(true);
      notification.setReadAt(OffsetDateTime.now());
    }
    return NotificationResponse.from(notification);
  }

  @Transactional
  public void markAllAsRead(String username) {
    notificationRepository.markAllAsRead(currentUserService.findActive(username).getId(), OffsetDateTime.now());
  }
}
