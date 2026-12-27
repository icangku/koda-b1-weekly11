package koda.helpdesk.notification.repository;

import java.time.OffsetDateTime;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import koda.helpdesk.notification.entity.Notification;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

  @EntityGraph(attributePaths = { "ticket" })
  Page<Notification> findByUserId(Long userId, Pageable pageable);

  @EntityGraph(attributePaths = { "ticket" })
  Page<Notification> findByUserIdAndIsReadFalse(Long userId, Pageable pageable);

  @EntityGraph(attributePaths = { "ticket" })
  Optional<Notification> findByIdAndUserId(Long id, Long userId);

  long countByUserIdAndIsReadFalse(Long userId);

  @Modifying
  @Query("update Notification n set n.isRead = true, n.readAt = :readAt where n.user.id = :userId and n.isRead = false")
  int markAllAsRead(Long userId, OffsetDateTime readAt);

  /** Keeps the messages of a ticket that is about to be deleted. */
  @Modifying
  @Query("update Notification n set n.ticket = null where n.ticket.id = :ticketId")
  void detachFromTicket(Long ticketId);
}
