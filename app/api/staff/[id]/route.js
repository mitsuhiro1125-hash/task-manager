const { prisma } = require('../../../../lib/prisma');

export async function PUT(request, { params }) {
  const id = Number(params.id);
  const body = await request.json();
  const { name, password, color, isAdmin, order } = body;

  const data = {};
  if (name !== undefined) data.name = name;
  if (color !== undefined) data.color = color;
  if (isAdmin !== undefined) data.isAdmin = !!isAdmin;
  if (password) data.password = password; // 空欄なら変更しない
  if (order !== undefined) data.order = order;

  const updated = await prisma.staff.update({
    where: { id },
    data,
    select: { id: true, name: true, color: true, isAdmin: true, order: true },
  });

  return Response.json(updated);
}

export async function DELETE(request, { params }) {
  const id = Number(params.id);
  await prisma.staff.delete({ where: { id } });
  return Response.json({ ok: true });
}
