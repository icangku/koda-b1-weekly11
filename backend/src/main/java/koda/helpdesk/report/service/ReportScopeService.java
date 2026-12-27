package koda.helpdesk.report.service;

import java.util.List;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import koda.helpdesk.user.entity.User;
import koda.helpdesk.user.service.CurrentUserService;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ReportScopeService {

  private final CurrentUserService currentUserService;

  /** Teams the user may report on, or null for all teams (Admin). */
  public List<Long> findTeamIds(String username) {
    User user = currentUserService.findActive(username);
    if (currentUserService.hasRole(user, "ADMIN")) {
      return null;
    }
    List<Long> teamIds = currentUserService.supervisedTeamIds(user);
    if (teamIds.isEmpty()) {
      throw new AccessDeniedException("Only supervisors of a support team and admins can export reports");
    }
    return teamIds;
  }
}
