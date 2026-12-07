// Copyright 2026 LinkedNodeDigital
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

package com.openvie.api.tenant.service;

import com.openvie.api.common.enums.LogAction;
import com.openvie.api.common.event.AuditLogEvent;
import com.openvie.api.common.exception.custom.ConflictException;
import com.openvie.api.tenant.api.OrgRole;
import com.openvie.api.tenant.api.TenantCredentials;
import com.openvie.api.tenant.api.TenantIdentityApi.AcceptedAccount;
import com.openvie.api.tenant.api.TenantStatus;
import com.openvie.api.tenant.api.UserStatus;
import com.openvie.api.tenant.api.WorkspaceRole;
import com.openvie.api.tenant.enums.WorkspaceVisibility;
import com.openvie.api.tenant.model.Organization;
import com.openvie.api.tenant.model.Tenant;
import com.openvie.api.tenant.model.User;
import com.openvie.api.tenant.model.WorkspaceMember;
import com.openvie.api.tenant.repository.OrganizationRepository;
import com.openvie.api.tenant.repository.TenantRepository;
import com.openvie.api.tenant.repository.UserRepository;
import com.openvie.api.tenant.repository.WorkspaceMemberRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * One-time installation setup: creates the organization, its default workspace,
 * and the owner account that claimed it.
 *
 * <p>Setup is available only while no account exists and closes permanently on
 * first success. Concurrent submissions are serialized by a transaction-scoped
 * advisory lock, so exactly one wins and the rest are refused rather than
 * silently ignored.
 */
@Service
@Slf4j(topic = "SETUP")
@RequiredArgsConstructor
public class SetupService {

    private static final String DEFAULT_WORKSPACE_NAME = "General";
    private static final String DEFAULT_WORKSPACE_SLUG = "general";
    private static final int MAX_ORG_SLUG_BASE_LENGTH = 85;

    private final OrganizationRepository organizationRepository;
    private final TenantRepository workspaceRepository;
    private final UserRepository userRepository;
    private final WorkspaceMemberRepository memberRepository;
    private final TenantWorkspaceService provisioning;
    private final TenantCredentials credentials;
    private final ApplicationEventPublisher eventPublisher;

    @Value("${app.multi-org.enabled:true}")
    private boolean multiOrgEnabled = true;

    public boolean isMultiOrgEnabled() {
        return multiOrgEnabled;
    }

    @Transactional(readOnly = true)
    public boolean required() {
        return userRepository.count() == 0;
    }

    @Transactional
    public SetupResult complete(SetupCommand command) {
        // Serializes concurrent submissions; the loser blocks here, then the
        // count check below sees the committed winner and refuses.
        organizationRepository.lockSetup();
        if (userRepository.count() > 0 || organizationRepository.count() > 0) {
            throw new ConflictException("This installation has already been set up");
        }
        String passwordHash = credentials.hashNewPassword(command.password());
        AcceptedAccount account = provisionOrganizationWithOwner(
                command.organizationName(),
                command.fullName(),
                command.email(),
                passwordHash,
                command.allowSelfRegistration(),
                LogAction.SETUP_COMPLETED);

        log.info("Installation set up: orgId={}, workspaceId={}, owner={}",
                account.orgId(), account.workspaceId(), account.email());
        return new SetupResult(account.orgId(), account.workspaceId(), account.userId());
    }

    /**
     * Hosted multi-organization self-signup (Level 1: 1 email = 1 organization).
     * Provisions an isolated organization, its default {@code general} workspace
     * (with Knowledge Base + Chatbot), and the {@code ORG_OWNER} account.
     */
    @Transactional
    public AcceptedAccount registerOrganization(
            String organizationName, String fullName, String email, String passwordHash) {
        if (!multiOrgEnabled) {
            throw new ConflictException("Multi-organization registration is not enabled");
        }
        AcceptedAccount account = provisionOrganizationWithOwner(
                organizationName,
                fullName,
                email,
                passwordHash,
                false,
                LogAction.ORGANIZATION_REGISTERED);

        log.info("Organization registered: orgId={}, workspaceId={}, owner={}",
                account.orgId(), account.workspaceId(), account.email());
        return account;
    }

    private AcceptedAccount provisionOrganizationWithOwner(
            String rawOrganizationName,
            String rawFullName,
            String rawEmail,
            String passwordHash,
            boolean allowSelfRegistration,
            LogAction auditAction) {
        String organizationName = requireText(rawOrganizationName, "Organization name is required");
        String fullName = requireText(rawFullName, "Your name is required");
        String normalizedEmail = requireText(rawEmail, "Email must not be blank").toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("An account already exists for this email");
        }

        Organization organization = new Organization();
        organization.setName(organizationName);
        organization.setSlug(uniqueOrganizationSlug(organizationName));
        organization.setAllowSelfRegistration(allowSelfRegistration);
        organizationRepository.save(organization);

        Tenant workspace = new Tenant();
        workspace.setOrganization(organization);
        workspace.setName(DEFAULT_WORKSPACE_NAME);
        workspace.setSlug(DEFAULT_WORKSPACE_SLUG);
        workspace.setStatus(TenantStatus.ACTIVE);
        workspace.setVisibility(WorkspaceVisibility.PUBLIC);
        workspace.setDefaultWorkspace(true);
        workspaceRepository.save(workspace);

        User owner = new User();
        owner.setOrganization(organization);
        owner.setEmail(normalizedEmail);
        owner.setPasswordHash(passwordHash);
        owner.setFullName(fullName);
        owner.setRole(OrgRole.ORG_OWNER);
        owner.setStatus(UserStatus.ACTIVE);
        owner.setMustChangePassword(false);
        userRepository.save(owner);

        WorkspaceMember membership = new WorkspaceMember();
        membership.setUser(owner);
        membership.setWorkspace(workspace);
        membership.setRole(WorkspaceRole.WORKSPACE_ADMIN);
        memberRepository.save(membership);

        provisioning.provisionWorkspaceAssets(workspace);

        eventPublisher.publishEvent(AuditLogEvent.builder(this)
                .tenantId(workspace.getId())
                .userId(owner.getId())
                .action(auditAction)
                .resourceType("organization")
                .resourceId(organization.getId())
                .metadata(Map.of("workspace", workspace.getSlug(), "orgSlug", organization.getSlug()))
                .build());

        return new AcceptedAccount(
                owner.getId(),
                organization.getId(),
                workspace.getId(),
                owner.getEmail(),
                owner.getFullName(),
                owner.getRole(),
                WorkspaceRole.WORKSPACE_ADMIN,
                owner.getStatus().name(),
                owner.isMustChangePassword());
    }

    private String requireText(String value, String message) {
        String trimmed = value == null ? "" : value.trim();
        if (trimmed.isEmpty()) {
            throw new com.openvie.api.common.exception.custom.BadRequestException(message);
        }
        return trimmed;
    }

    private String uniqueOrganizationSlug(String name) {
        String base = slugify(name);
        if (base.isBlank()) {
            base = "organization";
        }
        if (base.length() > MAX_ORG_SLUG_BASE_LENGTH) {
            base = base.substring(0, MAX_ORG_SLUG_BASE_LENGTH).replaceAll("-+$", "");
            if (base.isBlank()) {
                base = "organization";
            }
        }
        String slug = base;
        int suffix = 1;
        while (organizationRepository.existsBySlug(slug)) {
            slug = base + "-" + suffix++;
        }
        return slug;
    }

    /** Accent-folded, lowercase, hyphen-separated identifier. */
    static String slugify(String value) {
        String preFolded = value.replace('đ', 'd').replace('Đ', 'D');
        String normalized = java.text.Normalizer.normalize(preFolded, java.text.Normalizer.Form.NFD);
        return java.util.regex.Pattern.compile("\\p{InCOMBINING_DIACRITICAL_MARKS}+")
                .matcher(normalized)
                .replaceAll("")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9\\s-]", "")
                .replaceAll("\\s+", "-")
                .replaceAll("-+", "-")
                .replaceAll("^-|-$", "");
    }

    public record SetupCommand(
            String organizationName,
            String fullName,
            String email,
            String password,
            boolean allowSelfRegistration) {
    }

    public record SetupResult(UUID organizationId, UUID workspaceId, UUID ownerId) {
    }
}
