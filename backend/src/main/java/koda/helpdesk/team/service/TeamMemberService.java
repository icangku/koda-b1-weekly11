package koda.helpdesk.team.service;

import java.util.List;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import koda.helpdesk.team.dto.MyTeamResponse;
import koda.helpdesk.team.dto.TeamMemberResponse;
import koda.helpdesk.team.repository.SupportTeamMemberRepository;
import koda.helpdesk.user.entity.User;
import koda.helpdesk.user.service.CurrentUserService;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TeamMemberService {

  private final SupportTeamMemberRepository teamMemberRepository;
  private final CurrentUserService currentUserService;

  /** Teams in which the user is an active member. */
  @Transactional(readOnly = true)
  public List<MyTeamResponse> getMyTeams(String username) {
    User user = currentUserService.findActive(username);
    return teamMemberRepository.findByUserIdAndIsActiveTrue(user.getId()).stream()
        .map(MyTeamResponse::from)
        .toList();
  }

  /** For admins and the supervisors who choose an assignee from their team. */
  @Transactional(readOnly = true)
  public List<TeamMemberResponse> getMembers(Long teamId, String username) {
    User viewer = currentUserService.findActive(username);
    if (!currentUserService.hasRole(viewer, "ADMIN")
        && !currentUserService.supervisedTeamIds(viewer).contains(teamId)) {
      throw new AccessDeniedException("You do not have permission to view the members of this team");
    }
    return teamMemberRepository.findBySupportTeamIdOrderByIdAsc(teamId).stream()
        .map(TeamMemberResponse::from)
        .toList();
  }
}
