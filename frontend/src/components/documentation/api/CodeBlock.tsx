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

import CopyButton from "./CopyButton"

type Props = { label?: string; lines: string[]; chrome?: boolean; copyLabel?: string; copiedLabel?: string }

export default function CodeBlock({ label, lines, chrome = false, copyLabel = "Copy", copiedLabel = "Copied" }: Props) {
  const code = lines.join("\n")
  return (
    <figure className="ls-code ov-json-block">
      <figcaption className="ls-code-bar ov-json-head">
        {chrome && <span className="ls-code-dots" aria-hidden="true"><i /><i /><i /></span>}
        <span className="ls-code-label">{label}</span>
        <CopyButton text={code} label={copyLabel} copiedLabel={copiedLabel} />
      </figcaption>
      <pre tabIndex={0} className="custom-scrollbar ov-json-code"><code>{lines.map((line, index) => <span className={line.trimStart().startsWith("#") ? "is-comment" : undefined} key={`${index}-${line}`}>{line || "\u00a0"}{index < lines.length - 1 ? "\n" : ""}</span>)}</code></pre>
    </figure>
  )
}
