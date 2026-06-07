const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event) => {
  const url = event.url;
  if (!url) return { code: -1, message: '缺少URL参数' };

  try {
    const res = await cloud.callFunction({
      name: 'httpProxy',
      data: { url, method: 'GET', headers: { 'User-Agent': 'Mozilla/5.0' } }
    });
    const body = res.result?.body || '';

    const titleMatch = body.match(/<title[^>]*>([^<]*)<\/title>/i);
    const title = titleMatch ? titleMatch[1].replace(/[\\s\\n]+/g, ' ').trim().substring(0, 100) : '';

    let content = body.replace(/<script[\\s\\S]*?<\/script>/gi, '')
      .replace(/<style[\\s\\S]*?<\/style>/gi, '')
      .replace(/<nav[\\s\\S]*?<\/nav>/gi, '')
      .replace(/<footer[\\s\\S]*?<\/footer>/gi, '')
      .replace(/<header[\\s\\S]*?<\/header>/gi, '');

    const articleMatch = content.match(/<article[\\s\\S]*?<\/article>/i);
    if (articleMatch) content = articleMatch[0];

    const parts = content.split(/(<p[\\s\\S]*?<\\/p>)/gi);
    const paragraphs = parts
      .filter(p => p.trim().startsWith('<p'))
      .map(p => p.replace(/<[^>]+>/g, '').replace(/\\s+/g, ' ').trim())
      .filter(p => p.length > 20)
      .slice(0, 20);

    const html = paragraphs.map(p => `<p style="font-size:28rpx;line-height:1.8;margin-bottom:16rpx;color:var(--text)">${p}</p>`).join('');
    return { code: 0, data: { title, html } };
  } catch (e) {
    return { code: -1, message: '获取失败: ' + e.message };
  }
};
