const { prisma } = require('../../../lib/prisma');

export async function GET() {
  const tasks = await prisma.task.findMany({
    orderBy: [{ order: 'asc' }, { id: 'asc' }],
    include: {
      assignee: { select: { id: true, name: true, color: true } },
      category: { select: { id: true, name: true, color: true } },
      createdBy: { select: { id: true, name: true, color: true } },
    },
  });
  return Response.json(tasks);
}

export async function POST(request) {
  const body = await request.json();
  const { title, categoryId, description, status, priority, startDate, dueDate, progress, assigneeId, createdById } = body;

  if (!title) {
    return Response.json({ error: 'タスク名は必須です' }, { status: 400 });
  }

  const maxOrder = await prisma.task.aggregate({ _max: { order: true } });

  const created = await prisma.task.create({
    data: {
      title,
      categoryId: categoryId ? Number(categoryId) : null,
      description: description || '',
      status: status || 'todo',
      priority: priority || 'normal',
      startDate: startDate ? new Date(startDate) : null,
      dueDate: dueDate ? new Date(dueDate) : null,
      progress: typeof progress === 'number' ? progress : 0,
      assigneeId: assigneeId ? Number(assigneeId) : null,
      createdById: createdById ? Number(createdById) : null,
      order: (maxOrder._max.order || 0) + 1,
    },
    include: {
      assignee: { select: { id: true, name: true, color: true } },
      category: { select: { id: true, name: true, color: true } },
      createdBy: { select: { id: true, name: true, color: true } },
    },
  });

  return Response.json(created, { status: 201 });
}
