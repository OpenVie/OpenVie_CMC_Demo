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

"use client"

import { AppLoadingScreen } from "@/components/app/AppLoadingScreen"
import ChatPlayground from "@/components/chat/ChatPlayground"
import { LandingPage } from "@/components/landing/LandingPage"
import { useTokenRehydration } from "@/hooks/useTokenRehydration"

/**
 * Root entry: signed-in users land directly in the workspace console, while
 * unauthenticated visitors see the public OpenVie DX-OS landing page with
 * direct links to create a trial organization or sign in.
 */
export function RoleAwareRoot() {
  const status = useTokenRehydration()

  if (status === "rehydrating") {
    return <AppLoadingScreen label="Loading" />
  }

  if (status === "unauthenticated") {
    return <LandingPage />
  }

  return <ChatPlayground />
}
