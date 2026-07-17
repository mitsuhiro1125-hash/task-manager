const { prisma } = require('../../../lib/prisma');

// 初回セットアップ専用のAPI。
// URLの末尾に ?secret=(.envで設定したSEED_SECRET) を付けて一度だけアクセスすると、
// 管理者アカウント(名前:管理者 / パスワード:admin)を1つだけ作成します。
// 既に担当者が1人でも登録されていれば、二重実行を防ぐため何もしません。

export async function GET(request) {
  const url = new URL(request.url);
  const secret = url.searchParams.get('secret');

  if (!process.env.SEED_SECRET || secret !== process.env.SEED_SECRET) {
    return Response.json({ error: '合言葉が違います' }, { status: 403 });
  }

  const count = await prisma.staff.count();
  if (count > 0) {
    return Response.json({ message: '既に担当者が登録されているため、何もしませんでした' });
  }

  await prisma.staff.create({
    data: { name: '管理者', password: 'admin', color: '#b23a2f', isAdmin: true },
  });

  return Response.json({ message: '管理者アカウント(管理者 / admin)を作成しました。ログイン後、必ずパスワードを変更してください。' });
}
