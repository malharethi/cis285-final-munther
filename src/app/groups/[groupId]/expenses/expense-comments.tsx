'use client'

import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useActiveUser } from '@/lib/hooks'
import { EXPENSE_COMMENT_MAX, expenseCommentBodySchema } from '@/lib/schemas'
import { trpc } from '@/trpc/client'
import { useFormatter, useTranslations } from 'next-intl'
import { useId, useState, type FormEvent } from 'react'

export function ExpenseComments({
  groupId,
  expenseId,
  participants,
}: {
  groupId: string
  expenseId: string
  participants: { id: string; name: string }[]
}) {
  const t = useTranslations('ExpenseComments')
  const format = useFormatter()
  const id = useId()
  const activeUserId = useActiveUser(groupId)
  const [selectedAuthor, setSelectedAuthor] = useState<string>()
  const [body, setBody] = useState('')
  const [error, setError] = useState<string>()
  const candidate = selectedAuthor ?? activeUserId
  const authorId = participants.find(({ id }) => id === candidate)?.id ?? ''
  const scope = { groupId, expenseId }
  const comments = trpc.groups.expenses.listComments.useQuery(scope)
  const addComment = trpc.groups.expenses.addComment.useMutation()
  const utils = trpc.useUtils()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (addComment.isPending) return
    setError(undefined)
    if (!authorId) {
      setError(t('authorRequired'))
      return
    }

    if (!expenseCommentBodySchema.safeParse(body).success) {
      setError(
        body.length > EXPENSE_COMMENT_MAX
          ? t('tooLong', { max: EXPENSE_COMMENT_MAX })
          : t('blank'),
      )
      return
    }

    try {
      await addComment.mutateAsync({ ...scope, authorId, body })
    } catch {
      setError(t('postError'))
      return
    }

    setBody('')
    await utils.groups.expenses.listComments.invalidate(scope)
  }

  return (
    <section
      className="mt-6 space-y-4 rounded-lg border p-4"
      aria-labelledby={`${id}-title`}
    >
      <h2 id={`${id}-title`} className="text-lg font-semibold">
        {t('title')}
      </h2>
      {comments.isPending && <p role="status">{t('loading')}</p>}
      {comments.isError && <p role="alert">{t('loadError')}</p>}
      {comments.data?.comments.length === 0 && <p>{t('empty')}</p>}
      {!!comments.data?.comments.length && (
        <ul className="divide-y">
          {comments.data.comments.map((comment) => (
            <li key={comment.id} className="space-y-1 py-2">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-medium">{comment.author.name}</span>
                <time
                  className="text-sm text-muted-foreground"
                  dateTime={comment.createdAt.toISOString()}
                >
                  {format.dateTime(comment.createdAt, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </time>
              </div>
              <p className="whitespace-pre-wrap break-words">{comment.body}</p>
            </li>
          ))}
        </ul>
      )}

      <form className="space-y-3" onSubmit={submit}>
        <div className="space-y-1">
          <Label htmlFor={`${id}-author`}>{t('author')}</Label>
          <Select
            value={authorId}
            onValueChange={setSelectedAuthor}
            disabled={addComment.isPending}
          >
            <SelectTrigger id={`${id}-author`}>
              <SelectValue placeholder={t('selectAuthor')} />
            </SelectTrigger>
            <SelectContent>
              {participants.map((participant) => (
                <SelectItem key={participant.id} value={participant.id}>
                  {participant.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${id}-body`}>{t('body')}</Label>
          <Textarea
            id={`${id}-body`}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            maxLength={EXPENSE_COMMENT_MAX}
            disabled={addComment.isPending}
          />
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" disabled={addComment.isPending}>
          {addComment.isPending ? t('posting') : t('post')}
        </Button>
      </form>
    </section>
  )
}
