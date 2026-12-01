import { listExpenseComments } from '@/lib/api'
import { expenseCommentsInput } from '@/lib/schemas'
import { baseProcedure } from '@/trpc/init'

export const listExpenseCommentsProcedure = baseProcedure
  .input(expenseCommentsInput)
  .query(async ({ input: { groupId, expenseId } }) => {
    const comments = await listExpenseComments(groupId, expenseId)
    return { comments }
  })
