package koda.helpdesk.approval.service;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Sort;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import koda.helpdesk.approval.dto.ApprovalFilter;
import koda.helpdesk.approval.dto.ApprovalResponse;
import koda.helpdesk.approval.entity.TicketApproval;
import koda.helpdesk.approval.model.ApprovalStatus;
import koda.helpdesk.approval.repository.ApprovalSpecifications;
import koda.helpdesk.approval.repository.TicketApprovalRepository;
import koda.helpdesk.audit.model.AuditAction;
import koda.helpdesk.audit.service.AuditService;
import koda.helpdesk.common.dto.PageResponse;
import koda.helpdesk.exception.BusinessRuleException;
import koda.helpdesk.exception.ConflictException;
import koda.helpdesk.exception.ResourceNotFoundException;
import koda.helpdesk.notification.event.TicketEventPublisher;
import koda.helpdesk.notification.model.NotificationType;
import koda.helpdesk.ticket.entity.Ticket;
import koda.helpdesk.ticket.entity.TicketHistory;
import koda.helpdesk.ticket.model.TicketStatus;
import koda.helpdesk.ticket.repository.TicketHistoryRepository;
import koda.helpdesk.ticket.repository.TicketRepository;
import koda.helpdesk.user.entity.User;
import koda.helpdesk.user.service.CurrentUserService;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ApprovalService {

  private final TicketApprovalRepository approvalRepository;
  private final TicketRepository ticketRepository;
  private final TicketHistoryRepository historyRepository;
  private final CurrentUserService currentUserService;
  private final AuditService auditService;
  private final TicketEventPublisher eventPublisher;

  /** Asks for approval of a ticket, in the transaction that saves the ticket. */
  @Transactional(propagation = Propagation.MANDATORY)
  public void request(Ticket ticket) {
    approvalRepository.save(TicketApproval.builder()
        .ticket(ticket)
        .requestedBy(ticket.getRequester())
        .build());
    recordHistory(ticket, ticket.getRequester(), "APPROVAL_REQUESTED", null, ApprovalStatus.PENDING,
        "Approval requested from " + ticket.getSupportTeam().getName());
    eventPublisher.publish(NotificationType.APPROVAL_REQUESTED, ticket, ticket.getRequester());
  }

  @Transactional(readOnly = true)
  public PageResponse<ApprovalResponse> search(ApprovalFilter filter, String sortDir, int page, int size,
      String username) {
    User viewer = currentUserService.findActive(username);
    Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
    return PageResponse.from(
        approvalRepository.findAll(
            ApprovalSpecifications.withFilterAndScope(filter, visibleTeamIds(viewer)),
            PageResponse.pageable(page, size, Sort.by(direction, "requestedAt", "id"))),
        ApprovalResponse::from);
  }

  @Transactional(readOnly = true)
  public ApprovalResponse getById(Long id, String username) {
    User viewer = currentUserService.findActive(username);
    TicketApproval approval = findApproval(id);
    List<Long> teamIds = visibleTeamIds(viewer);
    if (teamIds != null && !teamIds.contains(approval.getTicket().getSupportTeam().getId())) {
      throw new AccessDeniedException("You do not have permission to view this approval request");
    }
    return ApprovalResponse.from(approval);
  }

  @Transactional
  public ApprovalResponse approve(Long id, Long version, String username) {
    return decide(id, version, ApprovalStatus.APPROVED, null, username);
  }

  @Transactional
  public ApprovalResponse reject(Long id, Long version, String reason, String username) {
    return decide(id, version, ApprovalStatus.REJECTED, reason.trim(), username);
  }

  private ApprovalResponse decide(Long id, Long version, ApprovalStatus decision, String reason, String username) {
    User supervisor = currentUserService.findActive(username);

    // Locking the ticket first makes simultaneous decisions and cancellations wait for each
    // other, so the checks below see the latest saved state.
    Long ticketId = approvalRepository.findTicketIdById(id).orElseThrow(() -> notFound(id));
    Ticket ticket = ticketRepository.findByIdForUpdate(ticketId).orElseThrow(() -> notFound(id));
    TicketApproval approval = findApproval(id);

    if (!currentUserService.supervisedTeamIds(supervisor).contains(ticket.getSupportTeam().getId())) {
      throw new AccessDeniedException(
          "Only an active supervisor of team " + ticket.getSupportTeam().getName() + " can decide on this request");
    }
    if (approval.getRequestedBy().getId().equals(supervisor.getId())) {
      throw new AccessDeniedException("You cannot decide on your own request");
    }
    if (approval.getStatus() != ApprovalStatus.PENDING) {
      throw new ConflictException("APPROVAL_ALREADY_DECIDED",
          "This request has already been " + approval.getStatus().name().toLowerCase());
    }
    if (ticket.getStatus() != TicketStatus.OPEN) {
      throw new BusinessRuleException("INVALID_STATUS", "Only requests of OPEN tickets can be decided");
    }
    if (!approval.getVersion().equals(version)) {
      throw new ObjectOptimisticLockingFailureException(TicketApproval.class, id);
    }

    approval.setStatus(decision);
    approval.setRejectionReason(reason);
    approval.setDecidedBy(supervisor);
    approval.setDecidedAt(OffsetDateTime.now());
    TicketApproval saved = approvalRepository.saveAndFlush(approval);

    boolean approved = decision == ApprovalStatus.APPROVED;
    recordHistory(ticket, supervisor, "APPROVAL_" + decision, ApprovalStatus.PENDING, decision,
        approved ? "Approval request approved" : "Approval request rejected: " + reason);
    auditService.record(approved ? AuditAction.APPROVAL_APPROVED : AuditAction.APPROVAL_REJECTED, id);
    eventPublisher.publish(
        approved ? NotificationType.APPROVAL_APPROVED : NotificationType.APPROVAL_REJECTED, ticket, supervisor);
    return ApprovalResponse.from(saved);
  }

  /** Null means every team. */
  private List<Long> visibleTeamIds(User viewer) {
    return currentUserService.hasRole(viewer, "ADMIN") ? null : currentUserService.supervisedTeamIds(viewer);
  }

  private void recordHistory(Ticket ticket, User actor, String action, ApprovalStatus oldStatus,
      ApprovalStatus newStatus, String description) {
    historyRepository.save(TicketHistory.builder()
        .ticket(ticket)
        .actor(actor)
        .action(action)
        .oldValues(oldStatus != null ? Map.of("approvalStatus", oldStatus.name()) : null)
        .newValues(Map.of("approvalStatus", newStatus.name()))
        .description(description)
        .build());
  }

  private TicketApproval findApproval(Long id) {
    return approvalRepository.findById(id).orElseThrow(() -> notFound(id));
  }

  private ResourceNotFoundException notFound(Long id) {
    return new ResourceNotFoundException("Approval request not found with id: " + id);
  }
}
