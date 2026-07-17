const { prisma } = require('../../../../lib/prisma');

// JSTでの「今日」を取得する
function todayJST() {
  const now = new Date();
  const jst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return {
    year: jst.getUTCFullYear(),
    month: jst.getUTCMonth() + 1, // 1-12
    date: jst.getUTCDate(),
    dow: jst.getUTCDay(), // 0(日)-6(土)
    dateObj: new Date(Date.UTC(jst.getUTCFullYear(), jst.getUTCMonth(), jst.getUTCDate())),
  };
}

function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function isAuthorized(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const auth = request.headers.get('authorization');
  if (auth === `Bearer ${secret}`) return true;
  const url = new URL(request.url);
  if (url.searchParams.get('secret') === secret) return true;
  return false;
}

async function generate() {
  const { year, month, date, dow, dateObj } = todayJST();
  const monthlyPeriod = `${year}-${String(month).padStart(2, '0')}`;
  const lastDayOfThisMonth = daysInMonth(year, month);

  const templates = await prisma.recurringTask.findMany({ where: { active: true } });
  const created = [];

  for (const t of templates) {
    let periodKey = null;
    let shouldRun = false;

    if (t.frequency === 'monthly') {
      const targetDay = Math.min(t.dayOfMonth || 1, lastDayOfThisMonth);
      if (date === targetDay) shouldRun = true;
      periodKey = monthlyPeriod;
    } else if (t.frequency === 'weekly') {
      if (dow === t.dayOfWeek) shouldRun = true;
      // ISO週ではなく「その週の日曜日の日付」を週の識別子として使う(シンプルにするため)
      const sunday = new Date(dateObj);
      sunday.setUTCDate(sunday.getUTCDate() - dow);
      periodKey = sunday.toISOString().slice(0, 10);
    }

    if (!shouldRun) continue;
    if (t.lastGeneratedPeriod === periodKey) continue; // 既にこの期間で生成済み

    const dueDate = new Date(dateObj);
    dueDate.setUTCDate(dueDate.getUTCDate() + (t.dueOffsetDays || 0));

    const maxOrder = await prisma.task.aggregate({ _max: { order: true } });

    const task = await prisma.task.create({
      data: {
        title: t.title,
        description: t.description,
        categoryId: t.categoryId,
        assigneeId: t.assigneeId,
        priority: t.priority,
        status: 'todo',
        progress: 0,
        startDate: dateObj,
        dueDate: dueDate,
        recurringTaskId: t.id,
        order: (maxOrder._max.order || 0) + 1,
      },
    });

    await prisma.recurringTask.update({
      where: { id: t.id },
      data: { lastGeneratedPeriod: periodKey },
    });

    created.push(task.id);
  }

  return created;
}

export async function GET(request) {
  if (!isAuthorized(request)) {
    return Response.json({ error: '認証されていません' }, { status: 403 });
  }
  const created = await generate();
  return Response.json({ message: `${created.length}件のタスクを生成しました`, taskIds: created });
}

// マスタ管理画面の「今すぐ生成を実行」ボタンから呼ばれる(管理者のみ画面に表示されるボタン経由)
export async function POST() {
  const created = await generate();
  return Response.json({ message: `${created.length}件のタスクを生成しました`, taskIds: created });
}
