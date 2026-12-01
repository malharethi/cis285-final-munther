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

## F2 implementation

The prompt asked me to implement Expense comments on `feature/munther-final`, preserve the existing database, add an idempotent `final-demo` seed, add Jest coverage, and record the verification results. I added the Prisma model and migration, group-scoped tRPC procedures, a localized comments panel with its own form, the demo seed, eight unit test cases, and a results table in the feature plan.

`npx prisma migrate dev --name add_expense_comments` applied `20261201035537_add_expense_comments` without a reset. The `CIS 285 Test` group retained three participants and one expense. The first seed run inserted the demo fixtures and the second inserted zero rows. All 526 Jest tests across 44 suites passed with `npm test -- --runInBand`, and `npm run check-types` passed. After restarting the dev server to load the regenerated Prisma Client, live HTTP checks passed for posting, listing, text validation, and both group checks. The temporary smoke-check comment was removed. Interactive browser checks and a fresh Codespace boot are pending.

## F2 browser verification

The user verified F2 in the feature-branch Codespace. Posting “I covered the tip.” as Maya added a third Dinner comment, which persisted after refresh with Maya's name and posting time. Taxi showed only its own comment and displayed a validation message for three spaces. Posting preserved the unsaved “Dinner draft” title, and refresh restored “Dinner” while keeping the comment. The user also created, renamed, saved, and deleted a disposable expense. I recorded these results in the plan and retained the automated and HTTP evidence for cross-group rejection. A fresh Codespace check on `main` remains pending until after the PR is merged.
