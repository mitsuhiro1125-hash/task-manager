const { prisma } = require('../../../../lib/prisma');

export async function DELETE(request, { params }) {
  const id = Number(params.id);
  await prisma.comment.delete({ where: { id } });
  return Response.json({ ok: true });
}
