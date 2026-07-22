const { prisma } = require('../../../../lib/prisma');

export async function PUT(request, { params }) {
  const id = Number(params.id);
  const body = await request.json();
  const { title, categoryId, description, status, priority, startDate, dueDate, progress, assigneeId, order } = body;

  const data = {};
  if (title !== undefined) data.title = title;
  if (categoryId !== undefined) data.categoryId = categoryId ? Number(categoryId) : null;
  if (description !== undefined) data.description = description;
  if (status !== undefined) data.status = status;
  if (priority !== undefined) data.priority = priority;
  if (startDate !== undefined) data.startDate = startDate ? new Date(startDate) : null;
  if (dueDate !== undefined) data.dueDate = dueDate ? new Date(dueDate) : null;
  if (progress !== undefined) data.progress = progress;
  if (assigneeId !== undefined) data.assigneeId = assigneeId ? Number(assigneeId) : null;
  if (order !== undefined) data.order = order;

  const updated = await prisma.task.update({
    where: { id },
    data,
    include: {
      assignee: { select: { id: true, name: true, color: true } },
      category: { select: { id: true, name: true, color: true } },
      createdBy: { select: { id: true, name: true, color: true } },
    },
  });

  return Response.json(updated);
}

export async function DELETE(request, { params }) {
  const id = Number(params.id);
  await prisma.task.delete({ where: { id } });
  return Response.json({ ok: true });
}
