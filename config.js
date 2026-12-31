// Настройки DIAMOND. Данные лежат на домашнем сервере, Supabase не используется.
window.CLOUD_CFG = {
  // 1. Домашний сервер. Пароли и права проверяет он. Слово 'home' не секрет.
  url: 'https://admin-home-pc.tail1934ef.ts.net:10000/Diamond',
  key: 'home',

  // 2. Контакты и оплата. Они закреплены здесь, чтобы мошенник не подменил номер оплаты через облако.
  //    Чтобы изменить номер, отредактируйте этот файл на GitHub.
  contacts: {
    wa: '77059876985',
    tel: '77023211681',
    kp: '77479191822',
    addr: 'Алматы'
  },

  // 3. Ключ подписи прежнего облака. Домашний сервер его не использует.
  masterKey: 'BA-BY2B7G5A_ByWS3FBvpK_OQIpNInPpABPDg7ijBY_Hb3PIAVEesB1Fi1XTm4jJTZMBlPzjzXnbqZxoahGhVWA'
};
