package koda.helpdesk.user.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import koda.helpdesk.exception.BusinessRuleException;
import koda.helpdesk.exception.ResourceNotFoundException;
import koda.helpdesk.team.model.TeamMemberRole;
import koda.helpdesk.team.repository.SupportTeamMemberRepository;
import koda.helpdesk.user.entity.User;
import koda.helpdesk.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;

/** Looks up the signed-in user with the roles and teams stored in the database. */
@Service
@RequiredArgsConstructor
public class CurrentUserService {

  private final UserRepository userRepository;
  private final SupportTeamMemberRepository teamMemberRepository;

  @Transactional(readOnly = true)
  public User findActive(String username) {
    User user = userRepository.findByUsername(username)
        .orElseThrow(() -> new ResourceNotFoundException("User not found: " + username));
    if (!Boolean.TRUE.equals(user.getIsActive())) {
      throw new BusinessRuleException("INACTIVE_USER", "User account is inactive");
    }
    return user;
  }

  public boolean hasRole(User user, String roleCode) {
    return user.getUserRoles().stream()
        .anyMatch(ur -> roleCode.equals(ur.getRole().getCode()));
  }

  /** Teams the user is responsible for as an active supervisor. */
  @Transactional(readOnly = true)
  public List<Long> supervisedTeamIds(User user) {
    return teamMemberRepository.findByUserIdAndIsActiveTrue(user.getId()).stream()
        .filter(member -> member.getMemberRole() == TeamMemberRole.SUPERVISOR)
        .map(member -> member.getSupportTeam().getId())
        .toList();
  }
}
