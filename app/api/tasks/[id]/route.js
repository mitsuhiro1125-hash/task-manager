const { prisma } = require('../../../../lib/prisma');
const { notifyTeams, taskCard, formatTaskLines } = require('../../../../lib/teamsNotify');

export async function PUT(request, { params }) {
  const id = Number(params.id);
  const body = await request.json();
  const { title, categoryId, description, status, priority, startDate, dueDate, progress, assigneeId, order } = body;

  const before = await prisma.task.findUnique({ where: { id }, select: { status: true } });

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

  // 未完了 → 完了 に変わったタイミングだけ通知する(完了のまま保存し直しても再通知しない)
  if (before && before.status !== 'done' && updated.status === 'done') {
    await notifyTeams(taskCard({
      title: `✅ タスク完了: ${updated.title}`,
      text: formatTaskLines(updated),
      color: '2e8b52',
    }));
  }

  return Response.json(updated);
}

export async function DELETE(request, { params }) {
  const id = Number(params.id);
  await prisma.task.delete({ where: { id } });
  return Response.json({ ok: true });
}
