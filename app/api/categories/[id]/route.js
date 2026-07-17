const { prisma } = require('../../../../lib/prisma');

export async function PUT(request, { params }) {
  const id = Number(params.id);
  const body = await request.json();
  const { name, color, order } = body;

  const data = {};
  if (name !== undefined) data.name = name;
  if (color !== undefined) data.color = color;
  if (order !== undefined) data.order = order;

  const updated = await prisma.category.update({ where: { id }, data });
  return Response.json(updated);
}

export async function DELETE(request, { params }) {
  const id = Number(params.id);
  await prisma.category.delete({ where: { id } });
  return Response.json({ ok: true });
}
