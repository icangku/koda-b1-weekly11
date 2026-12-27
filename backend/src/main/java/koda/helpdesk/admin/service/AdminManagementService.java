package koda.helpdesk.admin.service;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import koda.helpdesk.admin.dto.AddTeamMemberRequest;
import koda.helpdesk.admin.dto.AdminUserResponse;
import koda.helpdesk.admin.dto.SupportTeamRequest;
import koda.helpdesk.admin.dto.SupportTeamResponse;
import koda.helpdesk.audit.model.AuditAction;
import koda.helpdesk.audit.service.AuditService;
import koda.helpdesk.exception.BusinessRuleException;
import koda.helpdesk.exception.ResourceNotFoundException;
import koda.helpdesk.team.entity.SupportTeam;
import koda.helpdesk.team.entity.SupportTeamMember;
import koda.helpdesk.team.repository.SupportTeamMemberRepository;
import koda.helpdesk.team.repository.SupportTeamRepository;
import koda.helpdesk.user.entity.Role;
import koda.helpdesk.user.entity.User;
import koda.helpdesk.user.entity.UserRole;
import koda.helpdesk.user.entity.UserRoleId;
import koda.helpdesk.user.repository.RoleRepository;
import koda.helpdesk.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AdminManagementService {

  private final UserRepository userRepository;
  private final RoleRepository roleRepository;
  private final SupportTeamRepository supportTeamRepository;
  private final SupportTeamMemberRepository teamMemberRepository;
  private final AuditService auditService;

  // --- User Management ---
  @Transactional(readOnly = true)
  public List<AdminUserResponse> getAllUsers() {
    return userRepository.findAll().stream()
        .map(AdminUserResponse::from)
        .toList();
  }

  @Transactional
  public AdminUserResponse assignRole(Long userId, String roleCode) {
    User user = userRepository.findById(userId)
        .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));
    Role role = roleRepository.findByCode(roleCode.trim().toUpperCase())
        .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + roleCode));

    boolean alreadyAssigned = user.getUserRoles().stream()
        .anyMatch(ur -> ur.getRole().getId().equals(role.getId()));
    if (!alreadyAssigned) {
      UserRole userRole = UserRole.builder()
          .id(new UserRoleId(user.getId(), role.getId()))
          .user(user)
          .role(role)
          .build();
      user.getUserRoles().add(userRole);
      userRepository.saveAndFlush(user);
      auditService.record(AuditAction.USER_ROLE_CHANGED, userId);
    }
    return AdminUserResponse.from(user);
  }

  /** Replaces all roles of a user. */
  @Transactional
  public AdminUserResponse setRoles(Long userId, Set<String> roleCodes, String currentUsername) {
    User user = userRepository.findById(userId)
        .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));
    Set<String> requested = roleCodes.stream().map(code -> code.trim().toUpperCase()).collect(Collectors.toSet());
    Set<String> current = user.getUserRoles().stream().map(ur -> ur.getRole().getCode()).collect(Collectors.toSet());

    if (user.getUsername().equals(currentUsername) && !requested.contains("ADMIN")) {
      throw new BusinessRuleException("CANNOT_REMOVE_OWN_ADMIN", "You cannot remove your own ADMIN role");
    }
    if (requested.equals(current)) {
      return AdminUserResponse.from(user);
    }

    user.getUserRoles().removeIf(ur -> !requested.contains(ur.getRole().getCode()));
    for (String code : requested) {
      if (!current.contains(code)) {
        Role role = roleRepository.findByCode(code)
            .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + code));
        user.getUserRoles().add(UserRole.builder()
            .id(new UserRoleId(user.getId(), role.getId()))
            .user(user)
            .role(role)
            .build());
      }
    }
    userRepository.saveAndFlush(user);
    auditService.record(AuditAction.USER_ROLE_CHANGED, userId);
    return AdminUserResponse.from(user);
  }

  @Transactional
  public AdminUserResponse setUserActive(Long userId, boolean active) {
    User user = userRepository.findById(userId)
        .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));
    if (!user.getIsActive().equals(active)) {
      user.setIsActive(active);
      auditService.record(active ? AuditAction.USER_ACTIVATED : AuditAction.USER_DEACTIVATED, userId);
    }
    return AdminUserResponse.from(userRepository.saveAndFlush(user));
  }

  // --- Support Team Management ---
  @Transactional(readOnly = true)
  public List<SupportTeamResponse> getAllTeams() {
    return supportTeamRepository.findAll().stream()
        .map(SupportTeamResponse::from)
        .toList();
  }

  @Transactional
  public SupportTeamResponse createTeam(SupportTeamRequest request) {
    String code = request.code().trim().toUpperCase();
    if (supportTeamRepository.existsByCode(code)) {
      throw new BusinessRuleException("DUPLICATE_TEAM_CODE", "Support team code already exists: " + code);
    }

    SupportTeam team = SupportTeam.builder()
        .code(code)
        .name(request.name().trim())
        .description(request.description())
        .isActive(true)
        .build();
    SupportTeam saved = supportTeamRepository.save(team);
    auditService.record(AuditAction.SUPPORT_TEAM_CHANGED, saved.getId());
    return SupportTeamResponse.from(saved);
  }

  @Transactional
  public SupportTeamResponse updateTeam(Long teamId, SupportTeamRequest request) {
    SupportTeam team = supportTeamRepository.findById(teamId)
        .orElseThrow(() -> new ResourceNotFoundException("Support team not found with id: " + teamId));
    String code = request.code().trim().toUpperCase();
    if (!code.equals(team.getCode()) && supportTeamRepository.existsByCode(code)) {
      throw new BusinessRuleException("DUPLICATE_TEAM_CODE", "Support team code already exists: " + code);
    }

    team.setCode(code);
    team.setName(request.name().trim());
    team.setDescription(request.description());
    auditService.record(AuditAction.SUPPORT_TEAM_CHANGED, teamId);
    return SupportTeamResponse.from(supportTeamRepository.saveAndFlush(team));
  }

  @Transactional
  public SupportTeamResponse setTeamActive(Long teamId, boolean active) {
    SupportTeam team = supportTeamRepository.findById(teamId)
        .orElseThrow(() -> new ResourceNotFoundException("Support team not found with id: " + teamId));
    team.setIsActive(active);
    auditService.record(AuditAction.SUPPORT_TEAM_CHANGED, teamId);
    return SupportTeamResponse.from(supportTeamRepository.saveAndFlush(team));
  }

  @Transactional
  public void addTeamMember(Long teamId, AddTeamMemberRequest request) {
    SupportTeam team = supportTeamRepository.findById(teamId)
        .orElseThrow(() -> new ResourceNotFoundException("Support team not found with id: " + teamId));
    User user = userRepository.findById(request.userId())
        .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + request.userId()));

    if (!Boolean.TRUE.equals(user.getIsActive())) {
      throw new BusinessRuleException("INACTIVE_USER", "Cannot add an inactive user to a support team");
    }

    SupportTeamMember existingMember = teamMemberRepository
        .findBySupportTeamIdAndUserId(teamId, user.getId())
        .orElse(null);

    if (existingMember != null) {
      if (Boolean.TRUE.equals(existingMember.getIsActive())) {
        throw new BusinessRuleException("DUPLICATE_MEMBER", "User is already an active member of this team");
      }
      existingMember.setIsActive(true);
      existingMember.setMemberRole(request.memberRole());
      teamMemberRepository.save(existingMember);
      auditService.record(AuditAction.SUPPORT_TEAM_CHANGED, teamId);
      return;
    }

    SupportTeamMember member = SupportTeamMember.builder()
        .supportTeam(team)
        .user(user)
        .memberRole(request.memberRole())
        .isActive(true)
        .build();
    teamMemberRepository.save(member);
    auditService.record(AuditAction.SUPPORT_TEAM_CHANGED, teamId);
  }

  @Transactional
  public void setTeamMemberActive(Long teamId, Long userId, boolean active) {
    SupportTeamMember member = teamMemberRepository.findBySupportTeamIdAndUserId(teamId, userId)
        .orElseThrow(() -> new ResourceNotFoundException("User " + userId + " is not a member of team " + teamId));
    if (active && !Boolean.TRUE.equals(member.getUser().getIsActive())) {
      throw new BusinessRuleException("INACTIVE_USER", "Cannot activate the membership of an inactive user");
    }
    if (!member.getIsActive().equals(active)) {
      member.setIsActive(active);
      auditService.record(AuditAction.SUPPORT_TEAM_CHANGED, teamId);
    }
  }
}