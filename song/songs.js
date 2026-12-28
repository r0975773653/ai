// 曲庫：歌名、歌手、年份、YouTube 影片編號（前面的優先）、歌手別名。歌詞不放在這裡，開唱時才向 LRCLIB 查
window.Songs = `
晴天|周杰倫|2003|SJKoWAd5ySo,lT6PsoqdTsg,DYptgVvkVLQ|Jay Chou
告白氣球|周杰倫|2016|cSqlwNjq77c,72bKZ2B96ZI,bu7nU9Mhpyo|Jay Chou
稻香|周杰倫|2008|l6a5D6yxqEU,cCIshRlD0UE,hlIZWmuGzDI|Jay Chou
七里香|周杰倫|2004|7iPbiDqlYMc,U8E3j6y__BA,dCNXS9bHELw,Bbp9ZaJD_eA|Jay Chou
小幸運|田馥甄|2015|YD9r_tTtlaA|Hebe
倔強|五月天|2004|R2s-H_crYkc,QUs1qyBtUhQ|Mayday
突然好想你|五月天|2008|3VfoPoGfZuQ,EopCPbEj1FA,XolFX1Nd5xU,GIUPM8E2P1U,GtDRcXtDg-4|Mayday
知足|五月天|2005|xKWoLDsJJKo,_o0oeyCtoFA|Mayday
後來|劉若英|2000|LA6NautJv98,7gWg6vW7s-E,eMjdP2j9jIk,zEbRxmTHWGE|Rene Liu,René Liu
勇氣|梁靜茹|2000|0IJGFoG3fII,Hwe_qcBpCDk,Wa4lixElj4I,nDchQNPuA0k|Fish Leong
寧夏|梁靜茹|2004|hF1V0HiBAIo,MmtVl9CssYE,OxtZF0WGXtE|Fish Leong
月亮代表我的心|鄧麗君|1977|eOtATMfvfg8,IgvDMB5fR-8,aAkRU9y_cA4,mP4jgBvkDyE,DUM3zZXUYBg|Teresa Teng
甜蜜蜜|鄧麗君|1979|KrAc3uKfgQs,EOjVfXs3nv4,hGkDJAUouLA,zatv8E4Rwes,PYyUYONz9MQ|Teresa Teng
朋友|周華健|1997|9FegbsAXMhs,6lbPgfKK7m4,9M6vpNH-g_k|Wakin Chau,Emil Chau
花心|周華健|1993|cLD0ikGrXSk,IZ8-K3YPVN0,zZJK7x9OQ4M,rSfMlV0qiCg|Wakin Chau,Emil Chau
聽海|張惠妹|1997|OL_Jf0afdaU,jLe7msBKpDg,2bMln9D2mxM,mLk61pfiHQ0|A-Mei,aMEI
吻別|張學友|1993|bZn1Pb2Ei64,HZgWgZ9izT4,mpVyALAoltE,L3xC-dlVS5c|Jacky Cheung
心太軟|任賢齊|1996|wPexIcYuiMY,GIdSe4VC290,cNK1vvPezFk,ZSWeurc1yMw|Richie Jen,Richie Ren
對面的女孩看過來|任賢齊|1998|iTEM-C5-cFw,uchPV2xeNsg,Po7O044fB0M,6aosRlnxg9I|Richie Jen,Richie Ren
江南|林俊傑|2004|QUNcX9Z3Mqo,V4okOBsamsg,beYBrkjdtjA,G97_rOdHcnY|JJ Lin
修煉愛情|林俊傑|2013|A93WXBxR3Vc,LWV-f6dMN3Q|JJ Lin
十年|陳奕迅|2003|mAAyHKNLKRE,tjr3SrCg3pc,vBFc6PTO_9w,JM9rx_hN1Ko|Eason Chan
遇見|孫燕姿|2003|m4nu_F_9dWU,WObbdwgB41c|Sun Yan-Zi,Stefanie Sun
童話|光良|2005|bBcp_ljCBGU|Michael Wong
光年之外|鄧紫棋|2016|f8IqVtY_4jo|G.E.M
泡沫|鄧紫棋|2012|mGeiABBB5f8|G.E.M
隱形的翅膀|張韶涵|2006|jkyHxX-Oaws,be2wvNFTLMc|Angela Zhang,Angela Chang
死了都要愛|信樂團|2004|p-ehKBc9p9k|Shin
情非得已|庾澄慶|2001|msSuPFFRUME,s0NkYGPF0mA|Harlem Yu
愛很簡單|陶喆|1997|rYsGC_pNeTQ,s1nlIafxVYQ|David Tao
最初的夢想|范瑋琪|2004|x1Dnb0GPj3U,wGAmgmZg-48|Christine Fan
刻在我心底的名字|盧廣仲|2020|56z2jipIwSQ,m78lJuzftcc|Crowd Lu
愛人錯過|告五人|2019|E52qnW59iEE,6D79CYTxvOM|Accusefive
小情歌|蘇打綠|2006|in8NNzwFa-s|sodagreen
愛如潮水|張信哲|1993|dsGVDCSeErg,JZxCZglZDCo|Jeff Chang
夢醒時分|陳淑樺|1989|yqvo-6cuveo,_V6AvHMxllQ,56yKEQrB9Dk,nku5zFMZAdU|Sarah Chen
愛你|王心凌|2004|2podd1OfLtA,LI1Kc6TpM-0,is3YqAiIeLc,PSu5YFjWshQ|Cyndi Wang
日不落|蔡依林|2007|oydy3YHzeLM,ViTyw_t-lSU,1GA8z-Wliew|Jolin Tsai
童年|羅大佑|1982|8OTar5SNpYw|Lo Ta-Yu,Lo TaYou`.trim().split('\n').map(l => { const [t, a, y, v, k] = l.split('|'); return { t, a, y: +y, v: v.split(','), k: [a, ...k.split(',')] }; });
