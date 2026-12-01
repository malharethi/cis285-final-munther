# Feature plan: Expense comments

**Assignment feature ID** F2
## 1. Existing system

The [architecture diagram](../../design/final/architecture.puml) shows how Next.js pages and layouts render React components and how browser components use the tRPC client to send queries and mutations to the server. The tRPC routers validate inputs with shared schemas in `src/lib` and call data operations there. Those operations use Prisma Client and its PostgreSQL adapter to read and write data.

The [data model diagram](../../design/final/data-model.puml) shows the eight models and three enums in `prisma/schema.prisma`. Each expense belongs to one group, has one payer, and uses `ExpensePaidFor` records to assign shares to participants. The diagram follows the optional relation fields in the schema. A document can exist without an expense, an expense can have at most one recurrence link, and Prisma declares the category relation optional even though `categoryId` is required and defaults to `0`.

### Adding an expense

1. `ExpensePage` in `src/app/groups/[groupId]/expenses/create/page.tsx` renders `CreateExpenseForm` with the group ID. In `src/app/groups/[groupId]/expenses/expense-form.tsx`, React Hook Form runs `form.handleSubmit(submit)` with `zodResolver(expenseFormSchema)`. The `submit` function uses `amountAsMinorUnits` for the expense amount, fixed-amount shares, and the original amount when currency conversion applies. It then calls `onSubmit(values, activeUserId ?? undefined)`.
2. `CreateExpenseForm` in `src/app/groups/[groupId]/expenses/create-expense-form.tsx` calls `createExpenseMutateAsync` from `trpc.groups.expenses.create.useMutation()` with the group ID, parsed form values, optional participant ID, and form-generated expense ID. The `TRPCProvider` in `src/trpc/client.tsx` uses `httpBatchLink` to send the request to `/api/trpc`. The `handler` and `handleRequest` functions in `src/app/api/trpc/[trpc]/route.ts` delegate to `fetchRequestHandler` with `appRouter` from `src/trpc/routers/_app.ts`.
3. `createGroupExpenseProcedure` in `src/trpc/routers/groups/expenses/create.procedure.ts` validates the request before running the mutation. Its Zod input requires a nonempty group ID, checks the optional expense ID against the 21-character ID pattern, and validates the expense with `expenseFormSchema` from `src/lib/schemas.ts`. The schema checks fields such as the title, amount, and split totals. The mutation calls `createExpense` in `src/lib/api.ts`, which calls `getGroup` to load the group and its participants and rejects an unknown group or any payer or split participant outside that group.
4. In `src/lib/api.ts`, `createExpense` first calls `logActivity`, which writes a `CREATE_EXPENSE` record with `prisma.activity.create`. It then calls `prisma.expense.create` with nested writes for the split rows and any documents, plus a recurrence link when recurrence is enabled. The Prisma client configured in `src/lib/prisma.ts` writes to PostgreSQL. The procedure returns `{ expenseId: expense.id }`, and `CreateExpenseForm` invalidates the expense and stats queries before navigating back to the group.

## 2. Existing code I will change

| Existing file | Planned change |
| --- | --- |
| `prisma/schema.prisma` | Add `ExpenseComment` and its back-relations on `Expense` and `Participant`. |
| `src/lib/schemas.ts` | Define the shared comment request schemas and body length limit. |
| `src/lib/api.ts` | Add group-scoped helpers for listing and creating expense comments. |
| `src/trpc/routers/groups/expenses/index.ts` | Register the comment query and mutation under the existing expenses router. |
| `src/app/groups/[groupId]/expenses/edit-expense-form.tsx` | Render the comments panel beside `ExpenseForm` once the group and expense are loaded. |
| `messages/en-US.json` | Add English translation strings for the comments heading, field labels, buttons, and feedback messages. |

`src/app/groups/[groupId]/expenses/[expenseId]/edit/page.tsx` already passes both route IDs to `EditExpenseForm`. The proposed new files are `src/app/groups/[groupId]/expenses/expense-comments.tsx`, `src/trpc/routers/groups/expenses/list-comments.procedure.ts`, `src/trpc/routers/groups/expenses/add-comment.procedure.ts`, and the migration described below.

## 3. Requirements

| Functional requirement | Acceptance criterion |
| --- | --- |
| **FR-01. Post a comment from the expense edit page.** | **Given** an open expense edit page and a selected participant from its group, **when** the participant enters a valid comment and selects **Post comment**, **then** the comment is saved and appears on that page. |
| **FR-02. Show saved comments with author and time.** | **Given** two expenses with saved comments, **when** a visitor opens or refreshes one expense's edit page, **then** it shows that expense's comments with each author's name and posting time. |
| **FR-03. Reject invalid comment text on the server.** | **Given** valid IDs, **when** the mutation receives an empty string, whitespace-only text, or more than 280 characters, **then** the server returns a validation error and saves no comment. |
| **FR-04. Require group membership.** | **Given** a request with valid comment text, **when** the selected author belongs to another group or the expense falls outside the requested group, **then** the server rejects the request in either case and saves no comment. |

**NFR-01. Preserve the existing expense workflow.** Commenting must preserve the existing expense workflow. Posting a comment keeps the user on the edit page and preserves unsaved expense inputs. Expense creation, updates, and deletion continue through their existing controls and procedures.

Editing and deleting comments are out of scope.

## 4. Design

**Data model.** Add `ExpenseComment` with `id String @id` generated by the server's existing `randomId`, `body String @db.VarChar(280)`, `createdAt DateTime @default(now())`, and required `expenseId String` and `authorId String` foreign keys. Each comment belongs to one `Expense` and one author (`Participant`), and each expense and participant can have zero or more comments. Use cascading deletes on both foreign keys so existing expense or participant removal can proceed without leaving orphaned comments. Add `@@index([expenseId, createdAt])` for listing. The proposed migration is `prisma/migrations/<timestamp>_add_expense_comments/migration.sql`. Existing expenses start with an empty comment list.

**tRPC and validation.** Add `groups.expenses.listComments` and `groups.expenses.addComment` with `baseProcedure`, following the existing get and update procedure patterns. Both take nonempty `groupId` and `expenseId`. The query checks that the expense exists in the requested group, then returns comment IDs, bodies, author names, and database timestamps ordered by `createdAt` and `id` ascending. The mutation also requires a nonempty `authorId` and a string body. Reject raw text longer than 280 characters, trim the body, and reject an empty result. Return `BAD_REQUEST` for invalid input or an author outside the group, and `NOT_FOUND` for an expense outside the requested group or missing from it.

In `src/lib/api.ts`, the new `addExpenseComment` helper checks the expense by ID and group and the participant by ID and that same group before calling `prisma.expenseComment.create`. These are explicit scoped lookups because the current `getExpense(groupId, expenseId)` queries by expense ID alone. The new `listExpenseComments` helper uses the same expense scope for reads.

**Edit page and author selection.** The new `ExpenseComments` component uses names and IDs from the loaded `group.participants` in the existing Select UI and uses `useActiveUser(groupId)` from `src/lib/hooks.ts` to preselect a matching participant. If the saved choice is missing, stale, or `None`, the user selects a participant. The selection identifies a group participant and the server verifies membership. The panel uses the existing Textarea and Button components in its own form below the expense form. It shows loading, empty, and error states, disables repeated submits while posting, and retains the draft on failure. On success it clears the draft and invalidates the comment-list query for this expense. Opening or refreshing the page loads the list from PostgreSQL.

```text
Edit expense
[Existing expense fields and Save / Delete actions]

Comments
  Maya · Dec 1, 2026, 2:35 PM
  I covered the tip.

  Post as   [Maya v]       <- Group participant selector
  Comment   [           ]  <- Textarea, up to 280 characters
  [Post comment]           <- Separate submit action
  [Validation error, if any]
```

The [comment submission sequence](../../design/final/sequence.puml) shows a successful save and a blank submission rejected by server validation.
