import 'dotenv/config'
import { prisma } from '@/lib/prisma'

const groupId = 'final-demo'
const participants = [
  { id: 'final-demo-maya', name: 'Maya', groupId },
  { id: 'final-demo-jordan', name: 'Jordan', groupId },
  { id: 'final-demo-sam', name: 'Sam', groupId },
]
const expenses = [
  {
    id: 'final-demo-dinner',
    title: 'Dinner',
    amount: 7200,
    paidById: 'final-demo-maya',
  },
  {
    id: 'final-demo-taxi',
    title: 'Taxi',
    amount: 2400,
    paidById: 'final-demo-jordan',
  },
  {
    id: 'final-demo-coffee',
    title: 'Coffee',
    amount: 1800,
    paidById: 'final-demo-sam',
  },
]
const comments = [
  {
    id: 'final-demo-dinner-tip',
    expenseId: 'final-demo-dinner',
    authorId: 'final-demo-maya',
    body: 'I covered the tip.',
  },
  {
    id: 'final-demo-dinner-thanks',
    expenseId: 'final-demo-dinner',
    authorId: 'final-demo-sam',
    body: 'Thanks for organizing dinner!',
  },
  {
    id: 'final-demo-taxi-note',
    expenseId: 'final-demo-taxi',
    authorId: 'final-demo-jordan',
    body: 'This was the ride back from dinner.',
  },
]

async function seedDemo() {
  const results = await prisma.$transaction([
    prisma.group.createMany({
      data: [
        { id: groupId, name: 'Final Demo', currency: '$', currencyCode: 'USD' },
      ],
      skipDuplicates: true,
    }),
    prisma.participant.createMany({ data: participants, skipDuplicates: true }),
    prisma.expense.createMany({
      data: expenses.map((expense) => ({ ...expense, groupId })),
      skipDuplicates: true,
    }),
    prisma.expensePaidFor.createMany({
      data: expenses.flatMap(({ id: expenseId }) =>
        participants.map(({ id: participantId }) => ({
          expenseId,
          participantId,
        })),
      ),
      skipDuplicates: true,
    }),
    prisma.expenseComment.createMany({ data: comments, skipDuplicates: true }),
  ])

  const [groups, members, costs, shares, posts] = results.map(
    ({ count }) => count,
  )
  console.log(
    `/groups/${groupId}: inserted ${groups} groups, ${members} participants, ${costs} expenses, ${shares} shares, ${posts} comments.`,
  )
}

seedDemo()
  .catch((error: unknown) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
