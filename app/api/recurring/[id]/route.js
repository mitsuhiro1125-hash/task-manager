const { prisma } = require('../../../../lib/prisma');

export async function PUT(request, { params }) {
  const id = Number(params.id);
  const body = await request.json();
  const { title, description, categoryId, assigneeId, priority, frequency, dayOfMonth, dayOfWeek, dueOffsetDays, active, order } = body;

  const data = {};
  if (title !== undefined) data.title = title;
  if (description !== undefined) data.description = description;
  if (categoryId !== undefined) data.categoryId = categoryId ? Number(categoryId) : null;
  if (assigneeId !== undefined) data.assigneeId = assigneeId ? Number(assigneeId) : null;
  if (priority !== undefined) data.priority = priority;
  if (frequency !== undefined) data.frequency = frequency;
  if (dayOfMonth !== undefined) data.dayOfMonth = dayOfMonth ? Number(dayOfMonth) : null;
  if (dayOfWeek !== undefined) data.dayOfWeek = dayOfWeek !== null && dayOfWeek !== '' ? Number(dayOfWeek) : null;
  if (dueOffsetDays !== undefined) data.dueOffsetDays = dueOffsetDays;
  if (active !== undefined) data.active = !!active;
  if (order !== undefined) data.order = order;

  const updated = await prisma.recurringTask.update({
    where: { id },
    data,
    include: {
      assignee: { select: { id: true, name: true, color: true } },
      category: { select: { id: true, name: true, color: true } },
    },
  });

  return Response.json(updated);
}

export async function DELETE(request, { params }) {
  const id = Number(params.id);
  await prisma.recurringTask.delete({ where: { id } });
  return Response.json({ ok: true });
}
