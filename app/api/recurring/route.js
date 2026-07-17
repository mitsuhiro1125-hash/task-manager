const { prisma } = require('../../../lib/prisma');

export async function GET() {
  const list = await prisma.recurringTask.findMany({
    orderBy: [{ order: 'asc' }, { id: 'asc' }],
    include: {
      assignee: { select: { id: true, name: true, color: true } },
      category: { select: { id: true, name: true, color: true } },
    },
  });
  return Response.json(list);
}

export async function POST(request) {
  const body = await request.json();
  const { title, description, categoryId, assigneeId, priority, frequency, dayOfMonth, dayOfWeek, dueOffsetDays, active } = body;

  if (!title) {
    return Response.json({ error: 'タイトルは必須です' }, { status: 400 });
  }
  if (frequency !== 'monthly' && frequency !== 'weekly') {
    return Response.json({ error: '頻度は毎月または毎週を選んでください' }, { status: 400 });
  }

  const maxOrder = await prisma.recurringTask.aggregate({ _max: { order: true } });

  const created = await prisma.recurringTask.create({
    data: {
      title,
      description: description || '',
      categoryId: categoryId ? Number(categoryId) : null,
      assigneeId: assigneeId ? Number(assigneeId) : null,
      priority: priority || 'normal',
      frequency,
      dayOfMonth: frequency === 'monthly' ? Number(dayOfMonth) : null,
      dayOfWeek: frequency === 'weekly' ? Number(dayOfWeek) : null,
      dueOffsetDays: typeof dueOffsetDays === 'number' ? dueOffsetDays : 0,
      active: active !== undefined ? !!active : true,
      order: (maxOrder._max.order || 0) + 1,
    },
    include: {
      assignee: { select: { id: true, name: true, color: true } },
      category: { select: { id: true, name: true, color: true } },
    },
  });

  return Response.json(created, { status: 201 });
}
