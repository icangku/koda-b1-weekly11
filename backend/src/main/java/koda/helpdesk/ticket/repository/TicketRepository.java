package koda.helpdesk.ticket.repository;

import jakarta.persistence.LockModeType;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import koda.helpdesk.ticket.entity.Ticket;

public interface TicketRepository extends JpaRepository<Ticket, Long>, JpaSpecificationExecutor<Ticket> {
  @Override
  @EntityGraph(attributePaths = { "requester", "category", "supportTeam", "assignee" })
  Optional<Ticket> findById(Long id);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select t from Ticket t where t.id = :id")
  Optional<Ticket> findByIdForUpdate(Long id);

  boolean existsByCategoryId(Long categoryId);

  boolean existsBySupportTeamId(Long supportTeamId);

  boolean existsByRequesterIdOrAssigneeId(Long requesterId, Long assigneeId);
}