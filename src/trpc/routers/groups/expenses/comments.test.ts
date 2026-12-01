import { createTRPCRouter } from '@/trpc/init'
import { prisma } from '../../../../lib/prisma'
import { addExpenseCommentProcedure } from './add-comment.procedure'
import { listExpenseCommentsProcedure } from './list-comments.procedure'

// Direct server callers bypass HTTP serialization.
jest.mock('superjson', () => ({
  registerCustom: jest.fn(),
  serialize: (value: unknown) => value,
  deserialize: (value: unknown) => value,
}))

jest.mock('../../../../lib/prisma', () => ({
  prisma: {
    expense: { findUnique: jest.fn() },
    participant: { findUnique: jest.fn() },
    expenseComment: { create: jest.fn() },
  },
}))

jest.mock('../../../../lib/random', () => ({ randomId: () => 'comment-1' }))

const caller = createTRPCRouter({
  addComment: addExpenseCommentProcedure,
  listComments: listExpenseCommentsProcedure,
}).createCaller({})

const scope = { groupId: 'group-1', expenseId: 'expense-1' }
const input = { ...scope, authorId: 'participant-1', body: '  Thanks!  ' }
const saved = {
  id: 'comment-1',
  body: 'Thanks!',
  author: { name: 'Maya' },
  createdAt: new Date('2026-12-01T12:00:00Z'),
}

beforeEach(() => jest.resetAllMocks())

it('posts trimmed text for a group participant and returns the saved comment', async () => {
  jest
    .mocked(prisma.expense.findUnique)
    .mockResolvedValue({ id: scope.expenseId } as never)
  jest
    .mocked(prisma.participant.findUnique)
    .mockResolvedValue({ id: input.authorId } as never)
  jest.mocked(prisma.expenseComment.create).mockResolvedValue(saved as never)

  await expect(caller.addComment(input)).resolves.toEqual({ comment: saved })
  expect(prisma.expense.findUnique).toHaveBeenCalledWith({
    where: { id: scope.expenseId, groupId: scope.groupId },
    select: { id: true },
  })
  expect(prisma.participant.findUnique).toHaveBeenCalledWith({
    where: { id: input.authorId, groupId: scope.groupId },
    select: { id: true },
  })
  expect(prisma.expenseComment.create).toHaveBeenCalledWith(
    expect.objectContaining({
      data: {
        id: saved.id,
        expenseId: scope.expenseId,
        authorId: input.authorId,
        body: saved.body,
      },
    }),
  )
})

it.each([
  ['empty', ''],
  ['whitespace-only', '  \t\n'],
  ['over 280 characters', 'x'.repeat(281)],
  ['over 280 characters before trimming', 'x'.repeat(280) + ' '],
])('rejects %s text before querying or writing', async (_label, body) => {
  await expect(caller.addComment({ ...input, body })).rejects.toMatchObject({
    code: 'BAD_REQUEST',
  })
  expect(prisma.expense.findUnique).not.toHaveBeenCalled()
  expect(prisma.expenseComment.create).not.toHaveBeenCalled()
})

it('rejects an author outside the requested expense group', async () => {
  jest
    .mocked(prisma.expense.findUnique)
    .mockResolvedValue({ id: scope.expenseId } as never)
  jest.mocked(prisma.participant.findUnique).mockResolvedValue(null)

  await expect(caller.addComment(input)).rejects.toMatchObject({
    code: 'BAD_REQUEST',
  })
  expect(prisma.participant.findUnique).toHaveBeenCalledWith(
    expect.objectContaining({
      where: { id: input.authorId, groupId: scope.groupId },
    }),
  )
  expect(prisma.expenseComment.create).not.toHaveBeenCalled()
})

it('rejects posting to and listing an expense outside the requested group', async () => {
  jest.mocked(prisma.expense.findUnique).mockResolvedValue(null)

  await expect(caller.addComment(input)).rejects.toMatchObject({
    code: 'NOT_FOUND',
  })
  await expect(caller.listComments(scope)).rejects.toMatchObject({
    code: 'NOT_FOUND',
  })
  expect(prisma.expense.findUnique).toHaveBeenNthCalledWith(
    1,
    expect.objectContaining({
      where: { id: scope.expenseId, groupId: scope.groupId },
    }),
  )
  expect(prisma.expense.findUnique).toHaveBeenNthCalledWith(
    2,
    expect.objectContaining({
      where: { id: scope.expenseId, groupId: scope.groupId },
    }),
  )
  expect(prisma.participant.findUnique).not.toHaveBeenCalled()
  expect(prisma.expenseComment.create).not.toHaveBeenCalled()
})

it('lists only the requested expense comments with author and posting time', async () => {
  jest
    .mocked(prisma.expense.findUnique)
    .mockResolvedValue({ comments: [saved] } as never)

  await expect(caller.listComments(scope)).resolves.toEqual({
    comments: [saved],
  })
  expect(prisma.expense.findUnique).toHaveBeenCalledWith({
    where: { id: scope.expenseId, groupId: scope.groupId },
    select: {
      comments: {
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          body: true,
          createdAt: true,
          author: { select: { name: true } },
        },
      },
    },
  })
})
