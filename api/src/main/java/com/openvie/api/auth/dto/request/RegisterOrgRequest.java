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

package com.openvie.api.auth.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

/**
 * Hosted multi-organization registration request (Level 1: 1 email = 1 isolated
 * organization with its own default workspace and ORG_OWNER account).
 */
@Getter
@Setter
@Schema(description = "Self-service organization registration request. Creates a new isolated organization, its "
        + "default General workspace (with knowledge base and assistant), and the ORG_OWNER account.")
public class RegisterOrgRequest {

    @Schema(description = "Organization or enterprise display name.", example = "Acme Corp")
    @NotBlank(message = "Organization name is required")
    @Size(max = 255)
    private String organizationName;

    @Schema(description = "Owner's full name.", example = "Nguyen Van A")
    @NotBlank(message = "Full name must not be blank")
    @Size(max = 255)
    private String fullName;

    @Schema(description = "Owner email address (globally unique login identifier).", example = "owner@acme.com")
    @Email(message = "Invalid email format")
    @NotBlank(message = "Email must not be blank")
    private String email;

    @Schema(description = "Owner password (12-128 characters; known development passwords are rejected).")
    @NotBlank(message = "Password must not be blank")
    @Size(min = 12, max = 128, message = "Password must be at least 12 characters")
    private String password;
}
