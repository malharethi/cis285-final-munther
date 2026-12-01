## CIS 285 final project, Step 2A

The prompt asked me to inspect the app and Prisma schema on `feature/munther-final`, create architecture and data model diagrams, and document the add-expense flow. I created `design/final/architecture.puml`, `design/final/data-model.puml`, and the Existing system section in `docs/final/feature-plan.md`. The feature choice and later sections are left for the student.

## CIS 285 final project, Step 2B

### Planning prompt

> I chose F2, Expense comments, for my CIS 285 final project. Complete Step 2B on the current branch, feature/munther-final. This is a planning task only.
>
> Read docs/final/feature-plan.md and preserve the existing Step 2A work. Inspect the expense edit page, Prisma schema, tRPC routers, validation, and UI patterns before writing. Use actual file paths and distinguish existing files from proposed new ones.
>
> Update docs/final/feature-plan.md. Title it “Feature plan: Expense comments” and keep the full plan about 2–3 pages. Complete these sections:
>
> 2. Existing code I will change — List the affected files and explain each in one sentence.
>
> 3. Requirements — Write four functional requirements, each with a Given / When / Then acceptance criterion:
> - A participant can add a short comment to an expense from its edit page.
> - The edit page shows that expense’s comments with the author’s name and posting time, including after refresh.
> - The server rejects blank or whitespace-only comments and comments longer than 280 characters.
> - The server verifies that the selected author and expense belong to the same group.
> Include one nonfunctional requirement about preserving the existing expense workflow. Keep editing and deleting comments out of scope.
>
> 4. Design — Describe the proposed Prisma model and relationships, a migration name, the tRPC procedures and server-side validation, and the edit-page changes. Explain how the author is selected using Spliit’s existing participant model. Include a small labeled UI sketch and reference design/final/sequence.puml.
>
> Create design/final/sequence.puml showing one comment submission from the edit page through tRPC validation to Prisma and PostgreSQL. Show both a successful save and rejection of a blank comment.
>
> Append this planning prompt and a short summary of what you produced to AI_LOG.md. Limit changes to the plan, sequence diagram, and AI log. Leave implementation, migrations, tests, commits, and pushes for later.
>
> When finished, list the changed files and summarize the proposed user flow.

### Output

Preserved Step 2A and added the affected-file inventory, acceptance criteria, comment model and API design, and UI sketch to the feature plan. Created a PlantUML sequence for a successful save and server rejection of a blank comment.

## Step 2B plan review

ChatGPT reviewed the Expense comments plan and recommended distinguishing the assignment feature ID from the requirement IDs, adding the English translation file to the affected-files table, and covering both group checks in the acceptance criterion. I kept F2 as the assignment feature ID, renamed the requirements FR-01 through FR-04 and NFR-01, added `messages/en-US.json` to the table, and updated FR-04 to require rejection without saving for both an out-of-group author and an expense outside the requested group.
