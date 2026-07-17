const { prisma } = require('../../../lib/prisma');

export async function GET() {
  const categories = await prisma.category.findMany({ orderBy: [{ order: 'asc' }, { id: 'asc' }] });
  return Response.json(categories);
}

export async function POST(request) {
  const body = await request.json();
  const { name, color } = body;

  if (!name) {
    return Response.json({ error: 'カテゴリ名は必須です' }, { status: 400 });
  }

  const maxOrder = await prisma.category.aggregate({ _max: { order: true } });

  const created = await prisma.category.create({
    data: { name, color: color || '#5b6ee8', order: (maxOrder._max.order || 0) + 1 },
  });

  return Response.json(created, { status: 201 });
}
