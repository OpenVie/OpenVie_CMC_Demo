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

package com.openvie.api.database;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.openvie.api.common.exception.custom.UnauthorizedException;
import com.openvie.api.tenant.api.TenantIdentityApi;
import com.openvie.api.testsupport.PostgresTestContainer;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/**
 * End-to-end PostgreSQL verification of hosted multi-organization mode
 * (Level 1: 1 email = 1 isolated organization).
 *
 * <p>Proves that two independent users can register two separate organizations
 * through {@code POST /api/v1/auth/register-org}, each receives its own
 * {@code general} default workspace with provisioned Knowledge Base and
 * Chatbot, and users/workspaces/data are strictly isolated between organizations.
 */
@SpringBootTest(properties = {
        "spring.flyway.enabled=true",
        "spring.jpa.hibernate.ddl-auto=validate",
        "spring.jpa.database-platform=org.hibernate.dialect.PostgreSQLDialect",
        "spring.jpa.show-sql=false",
        "spring.datasource.driver-class-name=org.postgresql.Driver",
        "app.multi-org.enabled=true",
        "jwt.token-key=test-multi-org-integration-signing-key-32-bytes-minimum"
})
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class MultiOrgRegistrationIntegrationTest {

    private static final String JDBC_URL =
            PostgresTestContainer.createDatabase("openvie_multi_org");
    private static final String PASSWORD_A = "AlphaSecurePass#2026";
    private static final String PASSWORD_B = "BetaSecurePass#2026!";

    @DynamicPropertySource
    static void datasource(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> JDBC_URL);
        registry.add("spring.datasource.username", PostgresTestContainer::username);
        registry.add("spring.datasource.password", PostgresTestContainer::password);
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private TenantIdentityApi identityApi;

    private final ObjectMapper mapper = new ObjectMapper();

    private static String tokenA;
    private static UUID orgIdA;
    private static UUID workspaceIdA;
    private static UUID userIdA;
    private static String orgSlugA;

    private static String tokenB;
    private static UUID orgIdB;
    private static UUID workspaceIdB;
    private static UUID userIdB;

    @Test
    @Order(1)
    void registrationStatusReportsMultiOrgEnabledWithoutGlobalSelfRegistration() throws Exception {
        mockMvc.perform(get("/api/v1/auth/registration-status"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.multiOrgEnabled").value(true))
                .andExpect(jsonPath("$.selfRegistrationAllowed").value(false));
    }

    @Test
    @Order(2)
    void registerOrgRejectsWeakAndKnownDevPasswords() throws Exception {
        mockMvc.perform(post("/api/v1/auth/register-org")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "organizationName", "Weak Corp",
                                "fullName", "Weak User",
                                "email", "weak@corp.test",
                                "password", "short"))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/auth/register-org")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "organizationName", "Dev Seed Corp",
                                "fullName", "Seed User",
                                "email", "seed@corp.test",
                                "password", "OpenVie@123"))))
                .andExpect(status().isBadRequest());

        assertEquals(0, jdbc.queryForObject("select count(*) from organizations", Integer.class).intValue());
    }

    @Test
    @Order(3)
    void twoUsersRegisterTwoSeparateOrganizationsWithOwnGeneralWorkspacesAndAssets() throws Exception {
        // Org A
        MvcResult resultA = mockMvc.perform(post("/api/v1/auth/register-org")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "organizationName", "Công ty Alpha",
                                "fullName", "Nguyễn Văn Alpha",
                                "email", "alpha@org-a.test",
                                "password", PASSWORD_A))))
                .andExpect(status().isCreated())
                .andExpect(cookie().exists("refresh_token"))
                .andExpect(cookie().httpOnly("refresh_token", true))
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.user.orgRole").value("ORG_OWNER"))
                .andExpect(jsonPath("$.user.workspaceRole").value("WORKSPACE_ADMIN"))
                .andExpect(jsonPath("$.user.mustChangePassword").value(false))
                .andReturn();

        JsonNode bodyA = mapper.readTree(resultA.getResponse().getContentAsString());
        tokenA = bodyA.path("accessToken").asText();
        orgIdA = UUID.fromString(bodyA.path("user").path("orgId").asText());
        workspaceIdA = UUID.fromString(bodyA.path("user").path("activeWorkspaceId").asText());
        userIdA = UUID.fromString(bodyA.path("user").path("userId").asText());

        // Org B with identical organization display name -> must get unique slug with suffix
        MvcResult resultB = mockMvc.perform(post("/api/v1/auth/register-org")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "organizationName", "Công ty Alpha",
                                "fullName", "Trần Thị Beta",
                                "email", "beta@org-b.test",
                                "password", PASSWORD_B))))
                .andExpect(status().isCreated())
                .andExpect(cookie().exists("refresh_token"))
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.user.orgRole").value("ORG_OWNER"))
                .andExpect(jsonPath("$.user.workspaceRole").value("WORKSPACE_ADMIN"))
                .andExpect(jsonPath("$.user.mustChangePassword").value(false))
                .andReturn();

        JsonNode bodyB = mapper.readTree(resultB.getResponse().getContentAsString());
        tokenB = bodyB.path("accessToken").asText();
        orgIdB = UUID.fromString(bodyB.path("user").path("orgId").asText());
        workspaceIdB = UUID.fromString(bodyB.path("user").path("activeWorkspaceId").asText());
        userIdB = UUID.fromString(bodyB.path("user").path("userId").asText());

        assertNotEquals(orgIdA, orgIdB, "each registration must create a distinct organization");
        assertNotEquals(workspaceIdA, workspaceIdB, "each organization must own its own general workspace");
        assertNotEquals(userIdA, userIdB);

        // Both orgs have unique slugs, allowSelfRegistration=false
        orgSlugA = jdbc.queryForObject("select slug from organizations where id = ?", String.class, orgIdA);
        String orgSlugB = jdbc.queryForObject("select slug from organizations where id = ?", String.class, orgIdB);
        assertEquals("cong-ty-alpha", orgSlugA);
        assertEquals("cong-ty-alpha-1", orgSlugB);
        assertFalse(jdbc.queryForObject(
                "select allow_self_registration from organizations where id = ?", Boolean.class, orgIdA));
        assertFalse(jdbc.queryForObject(
                "select allow_self_registration from organizations where id = ?", Boolean.class, orgIdB));

        // Both default workspaces are slug='general', is_default=true, visibility=PUBLIC
        for (UUID wsId : List.of(workspaceIdA, workspaceIdB)) {
            Map<String, Object> ws = jdbc.queryForMap(
                    "select slug, is_default, visibility, status from tenants where id = ?", wsId);
            assertEquals("general", ws.get("slug"));
            assertEquals(Boolean.TRUE, ws.get("is_default"));
            assertEquals("PUBLIC", ws.get("visibility"));
            assertEquals("ACTIVE", ws.get("status"));
            assertEquals(1, jdbc.queryForObject(
                    "select count(*) from knowledge_bases where tenant_id = ?", Integer.class, wsId).intValue());
            assertEquals(1, jdbc.queryForObject(
                    "select count(*) from chatbots where tenant_id = ?", Integer.class, wsId).intValue());
        }
    }

    @Test
    @Order(4)
    void duplicateEmailIsRejectedAcrossOrganizations() throws Exception {
        mockMvc.perform(post("/api/v1/auth/register-org")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "organizationName", "Another Org",
                                "fullName", "Duplicate",
                                "email", "ALPHA@ORG-A.TEST",
                                "password", "AnotherValidPass#2026"))))
                .andExpect(status().isConflict());
    }

    @Test
    @Order(5)
    void workspacesUsersAndSwitchRequestsAreStrictlyIsolatedBetweenOrganizations() throws Exception {
        // Org A creates an additional workspace
        mockMvc.perform(post("/api/v1/admin/workspaces")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "name", "Finance Alpha",
                                "visibility", "PUBLIC"))))
                .andExpect(status().isCreated());

        // Org A sees 2 workspaces (General + Finance Alpha); Org B sees only 1 (its own General)
        MvcResult wsListA = mockMvc.perform(get("/api/v1/admin/workspaces")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode arrA = mapper.readTree(wsListA.getResponse().getContentAsString());
        assertEquals(2, arrA.size());
        for (JsonNode ws : arrA) {
            assertNotEquals(workspaceIdB.toString(), ws.path("id").asText());
        }

        MvcResult wsListB = mockMvc.perform(get("/api/v1/admin/workspaces")
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode arrB = mapper.readTree(wsListB.getResponse().getContentAsString());
        assertEquals(1, arrB.size());
        assertEquals(workspaceIdB.toString(), arrB.get(0).path("id").asText());

        // Org A's admin users endpoint lists only Org A's user
        MvcResult usersA = mockMvc.perform(get("/api/v1/admin/users/organization")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode usersArrA = mapper.readTree(usersA.getResponse().getContentAsString());
        assertEquals(1, usersArrA.size());
        assertEquals("alpha@org-a.test", usersArrA.get(0).path("email").asText());

        // Org A cannot switch into Org B's workspace
        mockMvc.perform(post("/api/v1/auth/workspaces/switch")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("workspaceId", workspaceIdB.toString()))))
                .andExpect(status().isUnauthorized());

        // Identity API refuses cross-org membership check
        assertThrows(UnauthorizedException.class,
                () -> identityApi.requireMembership(userIdA, workspaceIdB));
        assertThrows(UnauthorizedException.class,
                () -> identityApi.requireMembership(userIdB, workspaceIdA));
    }

    @Test
    @Order(6)
    void selfRegistrationWithoutOrgSlugIsRejectedAndScopedSelfRegistrationStaysIsolated() throws Exception {
        // Org A enables self-registration
        mockMvc.perform(patch("/api/v1/admin/workspaces/organization/self-registration")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("allowed", true))))
                .andExpect(status().isOk());

        // Unscoped /api/v1/auth/register (no orgSlug) is rejected in multi-org mode
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "email", "unscoped@test.local",
                                "fullName", "Unscoped User",
                                "password", "ValidLongPass#2026"))))
                .andExpect(status().isBadRequest());

        // Scoped /api/v1/auth/register with orgSlug joins ONLY Org A's public/default workspaces
        MvcResult scopedResult = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "email", "member-a@org-a.test",
                                "fullName", "Member Alpha",
                                "password", "ValidLongPass#2026",
                                "orgSlug", orgSlugA))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.orgId").value(orgIdA.toString()))
                .andExpect(jsonPath("$.user.orgRole").value("MEMBER"))
                .andReturn();

        JsonNode memberBody = mapper.readTree(scopedResult.getResponse().getContentAsString());
        UUID memberId = UUID.fromString(memberBody.path("user").path("userId").asText());
        assertNotNull(memberId);

        // Member belongs to Org A's 2 workspaces and NEVER to Org B's workspace
        var memberships = identityApi.listMemberships(memberId);
        assertEquals(2, memberships.size());
        assertTrue(memberships.stream().noneMatch(ws -> ws.workspaceId().equals(workspaceIdB)));
    }
}
