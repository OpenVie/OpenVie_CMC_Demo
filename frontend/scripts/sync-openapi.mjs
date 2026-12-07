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

import { mkdir, rename, writeFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const url = process.env.OPENVIE_API_DOCS_URL ?? "http://localhost:8080/v3/api-docs"
const output = resolve(root, "src/data/openapi.json")

try {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`OpenAPI request failed: ${response.status} ${response.statusText}`)
  const spec = await response.json()
  if (!spec || typeof spec !== "object" || !/^3\./.test(spec.openapi ?? "") || !spec.paths || typeof spec.paths !== "object" || Object.keys(spec.paths).length === 0) {
    throw new Error("OpenAPI document must have an OpenAPI 3.x version and non-empty paths object")
  }

  await mkdir(dirname(output), { recursive: true })
  const serialized = `${JSON.stringify(spec, null, 2)}\n`
  const temporary = `${output}.${process.pid}.tmp`
  await writeFile(temporary, serialized, "utf8")
  await rename(temporary, output)
  console.log(`OpenAPI snapshot written: paths=${Object.keys(spec.paths).length} schemas=${Object.keys(spec.components?.schemas ?? {}).length} tags=${spec.tags?.length ?? 0}`)
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
}
