package koda.helpdesk.audit.service;

import org.slf4j.MDC;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import koda.helpdesk.audit.entity.AuditLog;
import koda.helpdesk.audit.model.AuditAction;
import koda.helpdesk.audit.repository.AuditLogRepository;
import koda.helpdesk.common.filter.CorrelationIdFilter;
import koda.helpdesk.user.entity.User;
import koda.helpdesk.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;

/**
 * Writes audit logs. Only identifiers are accepted, so passwords, tokens and
 * other request content can't end up in the log.
 */
@Service
@RequiredArgsConstructor
public class AuditService {

  private static final int MAX_LENGTH = 100;

  private final AuditLogRepository auditLogRepository;
  private final UserRepository userRepository;

  /**
   * Records a business change by the signed-in user in the caller's transaction:
   * both are saved, or neither is.
   */
  @Transactional(propagation = Propagation.MANDATORY)
  public void record(AuditAction action, Object entityId) {
    save(action, entityId, currentUser());
  }

  /** Records a request that isn't part of a business transaction. */
  @Transactional(propagation = Propagation.REQUIRES_NEW)
  public void recordStandalone(AuditAction action, Object entityId) {
    save(action, entityId, currentUser());
  }

  /** Records a sign-in attempt; the user is null when the username is unknown. */
  @Transactional(propagation = Propagation.REQUIRES_NEW)
  public void recordLogin(boolean success, User user) {
    save(success ? AuditAction.LOGIN_SUCCESS : AuditAction.LOGIN_FAILED,
        user != null ? user.getId() : null,
        user != null ? userRepository.getReferenceById(user.getId()) : null);
  }

  private void save(AuditAction action, Object entityId, User actor) {
    String correlationId = MDC.get(CorrelationIdFilter.CORRELATION_ID_MDC_KEY);
    auditLogRepository.save(AuditLog.builder()
        .actor(actor)
        .action(action)
        .entityType(action.getEntityType())
        .entityId(entityId != null ? entityId.toString() : null)
        // The header is chosen by the client, so its length isn't guaranteed
        .correlationId(correlationId != null && correlationId.length() > MAX_LENGTH
            ? correlationId.substring(0, MAX_LENGTH)
            : correlationId)
        .build());
  }

  private User currentUser() {
    Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
    if (authentication instanceof JwtAuthenticationToken token
        && token.getToken().getClaim("user_id") instanceof Number userId) {
      return userRepository.getReferenceById(userId.longValue());
    }
    return null;
  }
}
