import { addExpenseComment } from '@/lib/api'
import { addExpenseCommentInput } from '@/lib/schemas'
import { baseProcedure } from '@/trpc/init'

export const addExpenseCommentProcedure = baseProcedure
  .input(addExpenseCommentInput)
  .mutation(async ({ input }) => {
    const comment = await addExpenseComment(input)
    return { comment }
  })
