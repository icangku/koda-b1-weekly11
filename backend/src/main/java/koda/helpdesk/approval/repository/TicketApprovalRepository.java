package koda.helpdesk.approval.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import koda.helpdesk.approval.entity.TicketApproval;

public interface TicketApprovalRepository
    extends JpaRepository<TicketApproval, Long>, JpaSpecificationExecutor<TicketApproval> {

  @Override
  @EntityGraph(attributePaths = { "ticket.category", "ticket.supportTeam", "ticket.assignee", "requestedBy", "decidedBy" })
  Optional<TicketApproval> findById(Long id);

  @Override
  @EntityGraph(attributePaths = { "ticket.category", "ticket.supportTeam", "ticket.assignee", "requestedBy", "decidedBy" })
  Page<TicketApproval> findAll(Specification<TicketApproval> spec, Pageable pageable);

  @EntityGraph(attributePaths = { "decidedBy" })
  Optional<TicketApproval> findByTicketId(Long ticketId);

  @EntityGraph(attributePaths = { "decidedBy" })
  List<TicketApproval> findByTicketIdIn(Collection<Long> ticketIds);

  boolean existsByTicketId(Long ticketId);

  @Query("select a.ticket.id from TicketApproval a where a.id = :id")
  Optional<Long> findTicketIdById(Long id);
}
