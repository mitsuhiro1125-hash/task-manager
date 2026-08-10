const { prisma } = require('../../../../lib/prisma');
const { notifyTeams, taskCard } = require('../../../../lib/teamsNotify');

// JSTでの「今日」を取得する
function todayJST() {
  const now = new Date();
  const jst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return {
    year: jst.getUTCFullYear(),
    month: jst.getUTCMonth() + 1, // 1-12
    date: jst.getUTCDate(),
    dateObj: new Date(Date.UTC(jst.getUTCFullYear(), jst.getUTCMonth(), jst.getUTCDate())),
  };
}

function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function ymd(d) {
  return d.toISOString().slice(0, 10);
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

// 今日から当月末までの間に該当する日を、定例タスクの設定に基づいてすべて生成する。
// (毎月1日に自動実行された場合は月初〜月末の全件、手動実行の場合は当日〜月末の残り全件が対象になる)
async function generate() {
  const { year, month, date, dateObj } = todayJST();
  const lastDay = daysInMonth(year, month);

  const templates = await prisma.recurringTask.findMany({ where: { active: true } });
  if (templates.length === 0) return [];

  // 既にこの定例タスクから生成済みのタスク(今月分)を取得しておき、重複生成を防ぐ
  const existing = await prisma.task.findMany({
    where: {
      recurringTaskId: { in: templates.map(t => t.id) },
      startDate: {
        gte: new Date(Date.UTC(year, month - 1, 1)),
        lte: new Date(Date.UTC(year, month - 1, lastDay)),
      },
    },
    select: { recurringTaskId: true, startDate: true },
  });
  const existingKeys = new Set(existing.map(e => `${e.recurringTaskId}_${ymd(e.startDate)}`));

  const toCreate = [];

  for (const t of templates) {
    if (t.frequency === 'monthly') {
      const targetDay = Math.min(t.dayOfMonth || 1, lastDay);
      if (targetDay < date) continue; // 今月分の該当日は既に過ぎている
      const occDate = new Date(Date.UTC(year, month - 1, targetDay));
      const key = `${t.id}_${ymd(occDate)}`;
      if (existingKeys.has(key)) continue;
      toCreate.push({ t, occDate });
    } else if (t.frequency === 'weekly') {
      for (let d = date; d <= lastDay; d++) {
        const occDate = new Date(Date.UTC(year, month - 1, d));
        if (occDate.getUTCDay() !== t.dayOfWeek) continue;
        const key = `${t.id}_${ymd(occDate)}`;
        if (existingKeys.has(key)) continue;
        toCreate.push({ t, occDate });
      }
    }
  }

  if (toCreate.length === 0) return [];

  const maxOrderAgg = await prisma.task.aggregate({ _max: { order: true } });
  let nextOrder = (maxOrderAgg._max.order || 0) + 1;

  const created = [];
  const createdTitles = [];
  for (const { t, occDate } of toCreate) {
    const dueDate = new Date(occDate);
    dueDate.setUTCDate(dueDate.getUTCDate() + (t.dueOffsetDays || 0));

    const task = await prisma.task.create({
      data: {
        title: t.title,
        description: t.description,
        categoryId: t.categoryId,
        assigneeId: t.assigneeId,
        priority: t.priority,
        status: 'todo',
        progress: 0,
        startDate: occDate,
        dueDate: dueDate,
        recurringTaskId: t.id,
        order: nextOrder++,
      },
    });
    created.push(task.id);
    createdTitles.push(`${task.title}(${ymd(occDate)})`);
  }

  if (created.length > 0) {
    const list = createdTitles.slice(0, 10).join('  \n');
    const more = createdTitles.length > 10 ? `  \n...ほか${createdTitles.length - 10}件` : '';
    await notifyTeams(taskCard({
      title: `🆕 定例タスクを${created.length}件自動登録しました`,
      text: list + more,
      color: '2980b9',
    }));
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
