// Microsoft Teamsへ通知を送るための共通処理。
//
// 2026年5月、Teams旧来の「コネクタ(Incoming Webhook)」は完全廃止されました。
// 現在は後継の「ワークフロー(Power Automate Workflows)」経由のWebhookを使う必要があり、
// 送信するデータの形式も Adaptive Card 形式に変わっています。
//
// 環境変数 TEAMS_WEBHOOK_URL が設定されていない場合は何もしない(エラーにもしない)。

async function notifyTeams(card) {
  const url = process.env.TEAMS_WEBHOOK_URL;
  if (!url) return;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(card),
      signal: controller.signal,
    });
  } catch (e) {
    // 通知の失敗はアプリ本体の動作に影響させない
    console.error('Teams notify failed', e);
  } finally {
    clearTimeout(timeout);
  }
}

// title/text からTeamsのWorkflows Webhookが受け取れる Adaptive Card 形式のペイロードを作る
function taskCard({ title, text, color }) {
  const semanticColor =
    color === '2e8b52' ? 'good' :
    color === '2980b9' ? 'accent' :
    color === 'b23a2f' ? 'attention' :
    'default';

  return {
    type: 'message',
    attachments: [
      {
        contentType: 'application/vnd.microsoft.card.adaptive',
        content: {
          $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
          type: 'AdaptiveCard',
          version: '1.4',
          body: [
            {
              type: 'TextBlock',
              text: title,
              weight: 'Bolder',
              size: 'Medium',
              wrap: true,
              color: semanticColor,
            },
            {
              type: 'TextBlock',
              text: text || '',
              wrap: true,
              isSubtle: true,
            },
          ],
        },
      },
    ],
  };
}

function formatTaskLines(task) {
  const lines = [];
  if (task.category) lines.push(`カテゴリ: ${task.category.name}`);
  if (task.assignee) lines.push(`担当者: ${task.assignee.name}`);
  if (task.dueDate) lines.push(`期限: ${new Date(task.dueDate).toISOString().slice(0, 10)}`);
  return lines.join('\n\n');
}

module.exports = { notifyTeams, taskCard, formatTaskLines };
