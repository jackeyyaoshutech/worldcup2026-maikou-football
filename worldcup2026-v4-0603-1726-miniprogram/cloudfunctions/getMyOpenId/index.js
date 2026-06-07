// getMyOpenId — 返回当前用户的 openid（用于配置管理员白名单）
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async () => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID || '';
  return {
    code: 0,
    data: { openid },
    message: openid ? 'success' : '无法获取 openid，请检查云开发配置'
  };
};
