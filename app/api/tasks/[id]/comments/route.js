const { prisma } = require('../../../../../lib/prisma');

export async function GET(request, { params }) {
  const taskId = Number(params.id);
  const comments = await prisma.comment.findMany({
    where: { taskId },
    orderBy: { createdAt: 'asc' },
    include: { author: { select: { id: true, name: true, color: true } } },
  });
  return Response.json(comments);
}

export async function POST(request, { params }) {
  const taskId = Number(params.id);
  const body = await request.json();
  const { body: text, authorId } = body;

  if (!text || !text.trim()) {
    return Response.json({ error: 'コメントを入力してください' }, { status: 400 });
  }

  const created = await prisma.comment.create({
    data: {
      taskId,
      authorId: authorId ? Number(authorId) : null,
      body: text.trim(),
    },
    include: { author: { select: { id: true, name: true, color: true } } },
  });

  return Response.json(created, { status: 201 });
}
