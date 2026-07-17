const { prisma } = require('../../../lib/prisma');

export async function POST(request) {
  const body = await request.json();
  const { name, password } = body;

  if (!name || !password) {
    return Response.json({ error: '名前とパスワードを入力してください' }, { status: 400 });
  }

  const staff = await prisma.staff.findFirst({ where: { name } });

  if (!staff || staff.password !== password) {
    return Response.json({ error: '名前またはパスワードが違います' }, { status: 401 });
  }

  return Response.json({
    id: staff.id,
    name: staff.name,
    color: staff.color,
    isAdmin: staff.isAdmin,
  });
}
