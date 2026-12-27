package koda.helpdesk.notification.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import koda.helpdesk.common.dto.PageResponse;
import koda.helpdesk.notification.dto.NotificationResponse;
import koda.helpdesk.notification.dto.UnreadCountResponse;
import koda.helpdesk.notification.service.NotificationService;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
@Tag(name = "Notifications", description = "In-app notifications of the signed-in user")
public class NotificationController {

  private final NotificationService notificationService;

  @GetMapping
  @Operation(summary = "Get my notifications, newest first")
  public ResponseEntity<PageResponse<NotificationResponse>> getMine(
      @RequestParam(defaultValue = "false") boolean unreadOnly,
      @RequestParam(defaultValue = "1") int page,
      @RequestParam(defaultValue = "10") int size,
      @AuthenticationPrincipal Jwt jwt) {
    return ResponseEntity.ok(notificationService.getMine(unreadOnly, page, size, jwt.getSubject()));
  }

  @GetMapping("/unread-count")
  @Operation(summary = "Count my unread notifications")
  public ResponseEntity<UnreadCountResponse> countUnread(@AuthenticationPrincipal Jwt jwt) {
    return ResponseEntity.ok(new UnreadCountResponse(notificationService.countUnread(jwt.getSubject())));
  }

  @PatchMapping("/{id}/read")
  @Operation(summary = "Mark one of my notifications as read")
  public ResponseEntity<NotificationResponse> markAsRead(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
    return ResponseEntity.ok(notificationService.markAsRead(id, jwt.getSubject()));
  }

  @PatchMapping("/read-all")
  @Operation(summary = "Mark all my notifications as read")
  public ResponseEntity<Void> markAllAsRead(@AuthenticationPrincipal Jwt jwt) {
    notificationService.markAllAsRead(jwt.getSubject());
    return ResponseEntity.noContent().build();
  }
}
