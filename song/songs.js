// 曲庫：歌名、歌手、年份、YouTube 影片編號（前面的優先）、歌手別名。歌詞不放在這裡，開唱時才向 LRCLIB 查
(function () {
  // 女歌手、團體；其餘是男歌手
  const F = 'A-Lin,丁噹,劉若英,孫燕姿,張惠妹,張韶涵,梁靜茹,王心凌,王菲,田馥甄,范瑋琪,萬芳,葉倩文,蔡依林,蔡琴,辛曉琪,鄧紫棋,鄧麗君,陳淑樺'.split(','), B = '5566,F.I.R.,F4,S.H.E,五月天,信樂團,告五人,蘇打綠'.split(',');
  window.Songs = `
晴天|周杰倫|2003|SJKoWAd5ySo|Jay Chou
告白氣球|周杰倫|2016|cSqlwNjq77c,bu7nU9Mhpyo|Jay Chou
稻香|周杰倫|2008|l6a5D6yxqEU,cCIshRlD0UE|Jay Chou
七里香|周杰倫|2004|U8E3j6y__BA|Jay Chou
小幸運|田馥甄|2015|YD9r_tTtlaA|Hebe
倔強|五月天|2004|R2s-H_crYkc,QUs1qyBtUhQ|Mayday
突然好想你|五月天|2008|EopCPbEj1FA,GIUPM8E2P1U|Mayday
知足|五月天|2005|xKWoLDsJJKo|Mayday
後來|劉若英|2000|LA6NautJv98,zEbRxmTHWGE,7gWg6vW7s-E,eMjdP2j9jIk|Rene Liu,René Liu
勇氣|梁靜茹|2000|0IJGFoG3fII,Hwe_qcBpCDk|Fish Leong
寧夏|梁靜茹|2004|hF1V0HiBAIo|Fish Leong
月亮代表我的心|鄧麗君|1977|eOtATMfvfg8,IgvDMB5fR-8,aAkRU9y_cA4,mP4jgBvkDyE,DUM3zZXUYBg|Teresa Teng
甜蜜蜜|鄧麗君|1979|KrAc3uKfgQs,zatv8E4Rwes,PYyUYONz9MQ|Teresa Teng
朋友|周華健|1997|9FegbsAXMhs|Wakin Chau,Emil Chau
花心|周華健|1993|cLD0ikGrXSk,zZJK7x9OQ4M|Wakin Chau,Emil Chau
聽海|張惠妹|1997|2bMln9D2mxM,mLk61pfiHQ0|A-Mei,aMEI
吻別|張學友|1993|bZn1Pb2Ei64,HZgWgZ9izT4,mpVyALAoltE,L3xC-dlVS5c|Jacky Cheung
心太軟|任賢齊|1996|wPexIcYuiMY,cNK1vvPezFk,ZSWeurc1yMw|Richie Jen,Richie Ren
對面的女孩看過來|任賢齊|1998|iTEM-C5-cFw,uchPV2xeNsg,Po7O044fB0M|Richie Jen,Richie Ren
江南|林俊傑|2004|V4okOBsamsg,beYBrkjdtjA,G97_rOdHcnY,QUNcX9Z3Mqo|JJ Lin
十年|陳奕迅|2003|mAAyHKNLKRE,tjr3SrCg3pc,vBFc6PTO_9w,JM9rx_hN1Ko|Eason Chan
遇見|孫燕姿|2003|px25goUC3Dg|Sun Yan-Zi,Stefanie Sun
光年之外|鄧紫棋|2016|f8IqVtY_4jo|G.E.M
泡沫|鄧紫棋|2012|g-41h1LJCEM|G.E.M
隱形的翅膀|張韶涵|2006|jkyHxX-Oaws,be2wvNFTLMc|Angela Zhang,Angela Chang
死了都要愛|信樂團|2004|p-ehKBc9p9k|Shin
情非得已|庾澄慶|2001|msSuPFFRUME|Harlem Yu
愛，很簡單|陶喆|1997|4VZZOCeKZUY|David Tao
最初的夢想|范瑋琪|2004|x1Dnb0GPj3U,wGAmgmZg-48|Christine Fan
刻在我心底的名字|盧廣仲|2020|56z2jipIwSQ|Crowd Lu
愛人錯過|告五人|2019|E52qnW59iEE,6D79CYTxvOM|Accusefive
小情歌|蘇打綠|2006|in8NNzwFa-s|sodagreen
愛如潮水|張信哲|1993|dsGVDCSeErg,JZxCZglZDCo|Jeff Chang
夢醒時分|陳淑樺|1989|yqvo-6cuveo,_V6AvHMxllQ,56yKEQrB9Dk|Sarah Chen
愛你|王心凌|2004|2podd1OfLtA,LI1Kc6TpM-0,is3YqAiIeLc|Cyndi Wang
日不落|蔡依林|2007|oydy3YHzeLM,ViTyw_t-lSU|Jolin Tsai
童年|羅大佑|1982|8OTar5SNpYw|Tayu Lo,Lo Ta-Yu,Lo TaYou
簡單愛|周杰倫|2001|Y4xCVlyCvX4|Jay Chou
青花瓷|周杰倫|2007|Bkh2wwawsmE|Jay Chou
聽媽媽的話|周杰倫|2006|_B8RaLCNUZw|Jay Chou
說好的幸福呢|周杰倫|2008|mLFhTFiX0uM|Jay Chou
夜曲|周杰倫|2005|0rT0mNxJIok|Jay Chou
等你下課|周杰倫|2018|kfXdP7nZIiE,QQucPUfXUQQ|Jay Chou
不該|周杰倫|2016|_VxLOj3TB5k,7ofbP3xzVF8|Jay Chou
溫柔|五月天|2000|nWb_X3ZJQjw,f4SkaHE77RQ,MxyC0lv5uQo|Mayday
擁抱|五月天|1999|RRxTtYqu-rU|Mayday
後來的我們|五月天|2016|1xvQFNDwQzs|Mayday
你不是真正的快樂|五月天|2008|hr8jWDyb1jg|Mayday
離開地球表面|五月天|2006|FWAh3O-OF-o|Mayday
很愛很愛你|劉若英|1998|gQBX1a37Mes|Rene Liu,René Liu
為愛痴狂|劉若英|1995|WlolXLYTEN4|Rene Liu,René Liu
分手快樂|梁靜茹|2002|lBNYpPmjH8M,cr2Hmu99hhI|Fish Leong
可惜不是你|梁靜茹|2005|k_l7FVsqUyM,WqYchqgJVAw|Fish Leong
小手拉大手|梁靜茹|2006|mh0uiWlr4RE|Fish Leong
暖暖|梁靜茹|2006|sqBU8XyMgoc|Fish Leong
會呼吸的痛|梁靜茹|2007|TY3nj5ANRrk,RhrwGpGnExs|Fish Leong
崇拜|梁靜茹|2007|TUXD13PSebw|Fish Leong
讓我歡喜讓我憂|周華健|1991|vqTXMw9zdto,ws7PF-IlnvY,QBXXWfSWnGE|Wakin Chau,Emil Chau
其實不想走|周華健|1990|tGkPjIsGS0g|Wakin Chau,Emil Chau
記得|張惠妹|2001|91I8XPZO99U,qm3wIQWnXxg|aMEI,A-Mei
新不了情|萬芳|1993|Dw-R85AcN_w,JBg21ECQe6Y,P5mPlzJLpm4|Wan Fang
祝福|張學友|1993|KRKxMUlpbcc,L1V_iLo3cRs|Jacky Cheung
一路上有你|張學友|1993|IgvK6sqGFtI|Jacky Cheung
心如刀割|張學友|1999|CA5CwZ4Nmnk|Jacky Cheung
可惜沒如果|林俊傑|2014|-5OO4hov_l4|JJ Lin
一千年以後|林俊傑|2005|_vY860j-bqM|JJ Lin
愛情轉移|陳奕迅|2007|RIq7Tz9nYD8,4kA1Fl2c6Uo|Eason Chan
紅豆|王菲|1998|5wmfXve11rM|Faye Wong
我願意|王菲|1994|4Ah5gsjXVgo,Ou1u8JHzyeA,qQTF29N4aXk|Faye Wong
容易受傷的女人|王菲|1994|qhBhus_JptA,tDw_ULjZWA8,LKUs8ihMlT4|Faye Wong
綠光|孫燕姿|2001|pztQtHvZkRc,nFpouk8GYCM|Stefanie Sun,Sun Yan-Zi
開始懂了|孫燕姿|2000|h5eRbbOnPRc,oXX9HtnNgls,P4iKkDaKQ7E|Stefanie Sun,Sun Yan-Zi
愛我別走|張震嶽|1998|rESSeWOnTnQ,zPeMFCDPgKE|A-Yue
再見|張震嶽|2005|NWLQZPXooEI|A-Yue
歐若拉|張韶涵|2004|dmwJaG-R1iM|Angela Chang,Angela Zhang
遺失的美好|張韶涵|2004|-TM8b0bjfSc|Angela Chang,Angela Zhang
海闊天空|信樂團|2002|xoU1vt6W-14|Shin
離歌|信樂團|2004|AoDjP-hjFLE|Shin
流星雨|F4|2001|ocTdA8NytIc|
找自己|陶喆|1999|1xZede32V6c|David Tao
唯一|王力宏|2001|P7Qv4AV_StM,fZF4P7EHoJY|Leehom
你不知道的事|王力宏|2010|zvUsOXNPVxo,UPZ4McbAFfs,0Ro8I9ID73o|Leehom
我們的愛|F.I.R.|2004|c0Yu_wz4KGw|飛兒
Lydia|F.I.R.|2004|BEbqgOAlC7s|飛兒
一個像夏天一個像秋天|范瑋琪|2006|2-sqX7JiIjA|Christine Fan
給我一個理由忘記|A-Lin|2010|F5FlN-NBGo8|
失戀無罪|A-Lin|2006|lmFlqWPzl-E,oJeClIbY7Fw|
披星戴月的想你|告五人|2020|o-9hJ5RhRlw|Accusefive
我難過|5566|2003|dN_r-ySDTjA,FNHv8upzUxc|
瀟灑走一回|葉倩文|1991|xbuzguHEneU|Sally Yeh
味道|辛曉琪|1994|46Zi02Unch8|Winnie Hsin
第一次愛的人|王心凌|2005|6j5fLo2c9IY,lTrj3k6Tr10|Cyndi Wang
睫毛彎彎|王心凌|2005|FzKO6WZN5b4,buTZ9FH43mY,WF1Lcj6HB2A|Cyndi Wang
倒帶|蔡依林|2004|cB7DIIG0ykk|Jolin Tsai
說愛你|蔡依林|2003|cOBQgUZnceg|Jolin Tsai
戀曲1990|羅大佑|1988|BN8q39sk3rY,cEzaU8U-TWg|Tayu Lo,Lo Ta-Yu
恰似你的溫柔|蔡琴|1979|ovsB84xEoiQ,zdQTy-GzTrU,LJg2WnwhmCM|Tsai Chin
被遺忘的時光|蔡琴|1979|UTE2sQmFUj0,C344RbTu-14,nTgRzZX16wY|Tsai Chin
外婆的澎湖灣|潘安邦|1979|2R3MGozvYjQ,F-nxZNbovNQ,amqn1CIeDOo|Pan An-Bang
大約在冬季|齊秦|1987|ZYkxIi8H13w|Chyi Chin
手掌心|丁噹|2011|7wvNwOPprBE|Della
我很醜可是我很溫柔|趙傳|1988|JTq_hehnI-Q|Chao Chuan
寂寞寂寞就好|田馥甄|2010|DyFIzKYQQYE|Hebe
魔鬼中的天使|田馥甄|2011|mjdxmJKwueU|Hebe
Super Star|S.H.E|2003|gr5fNKK2FaA,aoELeBryKqg,7mNM3oOid2k|
戀人未滿|S.H.E|2001|wY1lwi3x8gU,vHiiwBakj3A|
中國話|S.H.E|2007|elVXAT9MegQ,axlnM-Yi52M|`.trim().split('\n').map(l => { const [t, a, y, v, k] = l.split('|'); return { t, a, y: +y, g: F.includes(a) ? 'f' : B.includes(a) ? 'b' : 'm', v: v.split(','), k: [a, ...k.split(',').filter(Boolean)] }; });
})();
