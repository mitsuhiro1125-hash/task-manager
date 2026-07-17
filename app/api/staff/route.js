const { prisma } = require('../../../lib/prisma');

export async function GET() {
  const staff = await prisma.staff.findMany({
    orderBy: [{ order: 'asc' }, { id: 'asc' }],
    select: { id: true, name: true, color: true, isAdmin: true, order: true, createdAt: true },
  });
  return Response.json(staff);
}

export async function POST(request) {
  const body = await request.json();
  const { name, password, color, isAdmin } = body;

  if (!name || !password) {
    return Response.json({ error: '名前とパスワードは必須です' }, { status: 400 });
  }

  const existing = await prisma.staff.findFirst({ where: { name } });
  if (existing) {
    return Response.json({ error: '同じ名前の担当者が既に存在します' }, { status: 409 });
  }

  const maxOrder = await prisma.staff.aggregate({ _max: { order: true } });

  const created = await prisma.staff.create({
    data: {
      name,
      password,
      color: color || '#5b6ee8',
      isAdmin: !!isAdmin,
      order: (maxOrder._max.order || 0) + 1,
    },
    select: { id: true, name: true, color: true, isAdmin: true, order: true },
  });

  return Response.json(created, { status: 201 });
}
