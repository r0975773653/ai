// 曲庫：歌名、歌手、年份、YouTube 影片編號（前面的優先）、歌手別名。歌詞不放在這裡，開唱時才向 LRCLIB 查
(function () {
  // 女歌手、團體；其餘是男歌手
  const F = 'A-Lin,丁噹,劉若英,周蕙,孟庭葦,孫燕姿,家家,張惠妹,張清芳,張艾嘉,張韶涵,彭佳慧,徐佳瑩,徐懷鈺,戴佩妮,李心潔,李玟,林憶蓮,梁詠琪,梁靜茹,楊丞琳,潘越雲,王心凌,王菲,田馥甄,白安,艾怡良,范曉萱,范瑋琪,莫文蔚,萬芳,葉倩文,葉蒨文,蔡依林,蔡健雅,蔡琴,蕭亞軒,蘇芮,許茹芸,辛曉琪,那英,郁可唯,郭靜,鄧紫棋,鄧麗君,閻奕格,陳淑樺,陳綺貞,高勝美,魏如萱,黃鶯鶯,齊豫'.split(','), B = '5566,Energy,F.I.R.,F4,S.H.E,五月天,信樂團,優客李林,動力火車,告五人,無印良品,理想混蛋,蘇打綠,飛輪海'.split(',');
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
中國話|S.H.E|2007|elVXAT9MegQ,axlnM-Yi52M|
龍捲風|周杰倫|2000|BDk276PFpY0,D2xyPE0G2OY|Jay Chou
星晴|周杰倫|2000|sTNJsIcPSvE|Jay Chou
可愛女人|周杰倫|2000|87VUC4J_0Ps|Jay Chou
黑色幽默|周杰倫|2000|wRT-5heURhY,oEBaenKgybo|Jay Chou
開不了口|周杰倫|2001|aQBGiwqcJ_4|Jay Chou
半島鐵盒|周杰倫|2002|duZDsG3tvoA,uelMcgrMT-o|Jay Chou
最後的戰役|周杰倫|2002|JWhvNEai8zc,o9HkhjNkvXw|Jay Chou
回到過去|周杰倫|2002|JiW5JD39wmg|Jay Chou
暗號|周杰倫|2002|CYT9DPJdtS4,qV6wg7X21pY|Jay Chou
東風破|周杰倫|2003|qct0JLjaHDc,aip3EhRT3Kk|Jay Chou
軌跡|周杰倫|2003|SdBwt6pyNwE,BZK-r-yM6eI|Jay Chou
園遊會|周杰倫|2004|IoCoIxkGkVw|Jay Chou
髮如雪|周杰倫|2005|aaM7qG2ycjk|Jay Chou
黑色毛衣|周杰倫|2005|bX33UI9ZPLk|Jay Chou
珊瑚海|周杰倫|2005|kYhh1PpsOg4|Jay Chou
一路向北|周杰倫|2005|OGx8cGJzhkg|Jay Chou
千里之外|周杰倫|2006|y0Q_5sapXP4|Jay Chou
菊花台|周杰倫|2006|PdjbRvvJAzg|Jay Chou
不能說的秘密|周杰倫|2007|fPmjoH6uQiU,FolthkVPMlM|Jay Chou
最長的電影|周杰倫|2007|2zxc27bvrO8|Jay Chou
甜甜的|周杰倫|2007|mm8T-lBXQXA|Jay Chou
牛仔很忙|周杰倫|2007|9o20U91aJdg,L0dVRTYKAK4|Jay Chou
蒲公英的約定|周杰倫|2007|VitJnr3IySc|Jay Chou
給我一首歌的時間|周杰倫|2008|wt0RKW3aC84|Jay Chou
花海|周杰倫|2008|q1ww6bDjfiI|Jay Chou
時光機|周杰倫|2008|nCfrfCzaB2A|Jay Chou
煙花易冷|周杰倫|2010|COMHDRqAvYE|Jay Chou
超人不會飛|周杰倫|2010|4j0Fgmsxr-o|Jay Chou
明明就|周杰倫|2012|UBySINroNkw|Jay Chou
手寫的從前|周杰倫|2014|TMB6-YflpA4|Jay Chou
算什麼男人|周杰倫|2014|v489sYYjtHI|Jay Chou
說好不哭|周杰倫|2019|HK7SPnGSxLM|Jay Chou
Mojito|周杰倫|2020|-biOGdYiF-I|Jay Chou
志明與春嬌|五月天|1999|5VUUGZ1-nlY|Mayday
純真|五月天|2004|D-Q997X8eBA|Mayday
孫悟空|五月天|2004|fcYaBvBTYHs|Mayday
天使|五月天|2006|W1W0eKWQtck,1yZEN4cyVcs|Mayday
最重要的小事|五月天|2006|_uhpoBx6Hpc,8UNBywxFuTQ|Mayday
我不願讓你一個人|五月天|2011|38lcQsEMGrk,erWGqgmcn2w|Mayday
星空|五月天|2011|FZDMPzZKtdg|Mayday
諾亞方舟|五月天|2011|V46K7apDziA,7u76RWd4UM0|Mayday
如果我們不曾相遇|五月天|2016|PQ9PaRuwxek|Mayday
傷心的人別聽慢歌|五月天|2013|rf0mP1d_ARY,V8BTsiMxyaQ|Mayday
步步|五月天|2013|-puMCb0MjtY|Mayday
入陣曲|五月天|2013|ir9ZyTXbNIs|Mayday
盛夏光年|五月天|2006|38ezglQPgLM|Mayday
約翰藍儂|五月天|2003|Rwf_G-rg710,8CFHrbM2p3A|Mayday
一輩子的孤單|劉若英|2001|dhSygTJVuFI|Rene Liu,René Liu
我們沒有在一起|劉若英|2011|iZADFPjifHA|Rene Liu,René Liu
成全|劉若英|1998|Hy_Q1btcUdE|Rene Liu,René Liu
我喜歡|梁靜茹|2005|GAA8ADgR2oI,W3DfOUg4gkk|Fish Leong
絲路|梁靜茹|2005|LwaZVMERWdQ|Fish Leong
沒有如果|梁靜茹|2009|XBEL5r6puCs|Fish Leong
情歌|梁靜茹|2009|itjyryJ-8IU|Fish Leong
愛久見人心|梁靜茹|2012|US161VkktJg|Fish Leong
偶陣雨|梁靜茹|2012|uHSaC3t0N0Q|Fish Leong
無條件為你|梁靜茹|2003|XPD-0b66Wv4|Fish Leong
用力抱著|梁靜茹|2009|I8WbvvmabMs|Fish Leong
給未來的自己|梁靜茹|2007|tWE8dYzhrac|Fish Leong
屬於|梁靜茹|2009|y9SuSOXeX9U|Fish Leong
小城故事|鄧麗君|1979|n-jHlCu0k2I|Teresa Teng
我只在乎你|鄧麗君|1987|NRTVouZ3u4w,OW6FJr06-nA|Teresa Teng
在水一方|鄧麗君|1980|9d2HY6xPCYw|Teresa Teng
夜來香|鄧麗君|1978|sTF1BsmFZJE,2F2Bmaspj7w|Teresa Teng
千言萬語|鄧麗君|1973|8Mypr28RAeI|Teresa Teng
海韻|鄧麗君|1974|nSSmW9yayvs,PPYFq6Iwuec|Teresa Teng
恰似你的溫柔|鄧麗君|1980|7zDT97b6KQk,aWfMIiJ-TpI|Teresa Teng
又見炊煙|鄧麗君|1978|HZEfKwVUN-0|Teresa Teng
風雨無阻|周華健|1994|HUvDaKBcA44|Wakin Chau,Emil Chau
明天我要嫁給你|周華健|1994|Sf7TZLKjraI|Wakin Chau,Emil Chau
愛相隨|周華健|1995|ymDTR22Zerw|Wakin Chau,Emil Chau
孤枕難眠|周華健|1992|2IlOSCuLVtE,Rr8hH62wMeI|Wakin Chau,Emil Chau
趁早|張惠妹|1997|-UYhoZAXnEU|aMEI,A-Mei
如果你也聽說|張惠妹|2007|xrUyk79DLbg,zPAsn3lkNdU|aMEI,A-Mei
掉了|張惠妹|2009|1dyRJJzlwQ8,GWh5hj7iyb8|aMEI,A-Mei
也許明天|張惠妹|2002|YloYq5cZRig|aMEI,A-Mei
一千個傷心的理由|張學友|1995|Yl9sIjmaZP8,VB8bSu-JC_E|Jacky Cheung
情網|張學友|1994|pGdPlye3y88|Jacky Cheung
想和你去吹吹風|張學友|1997|sTPnrknKlTs,DQr73t9pGoE|Jacky Cheung
忘記你我做不到|張學友|1996|lz26nKnsWec,4RHIcuqNAPw|Jacky Cheung
我等到花兒也謝了|張學友|1995|XxB2C1rCkl0,eW4mE5M0O_Q|Jacky Cheung
回頭太難|張學友|1996|6oScrw8ubPk|Jacky Cheung
情書|張學友|1995|VZz1e1dI3k4,9rlADYf4Be4|Jacky Cheung
離人|張學友|1997|JM7QTQSdrmE|Jacky Cheung
愛是永恆|張學友|1997|K4zLuOXOCKQ,16_6BLKWnh0|Jacky Cheung
謝謝你的愛|劉德華|1992|tQuemYF_0DE|Andy Lau
來生緣|劉德華|1991|DWRoXu20ADY|Andy Lau
傷心太平洋|任賢齊|1998|b1SRjGmgA54,a02gb_uLH7U|Richie Jen
依靠|任賢齊|1996|GpWO-H2dVkQ|Richie Jen
天涯|任賢齊|1998|FDeRzYjRGvY|Richie Jen
浪花一朵朵|任賢齊|2001|beWjTKhY_l8|Richie Jen
我是一隻魚|任賢齊|1999|hQMRGsteyRc|Richie Jen
小雪|任賢齊|1998|RjThQs--s1s,HyTF7Ygs6Ts|Richie Jen
飛鳥|任賢齊|1999|eJqP-30Ldb4|Richie Jen
小酒窩|林俊傑|2008|h-woMj_Vt0A|JJ Lin
背對背擁抱|林俊傑|2009|7xgucJEqNDo,-pYrFz-aQLU|JJ Lin
西界|林俊傑|2007|q5HHakJnSic|JJ Lin
交換餘生|林俊傑|2020|9d7xV6LRNCc|JJ Lin
第幾個100天|林俊傑|2009|8KDF2ERM6Pg,hehSthbWCO4|JJ Lin
學不會|林俊傑|2011|ZFYkXISEGjU|JJ Lin
就是我|林俊傑|2003|GLtLjBS0cs0|JJ Lin
編號89757|林俊傑|2005|xCTgR33xW64|JJ Lin
木乃伊|林俊傑|2005|flazF9Y7wLQ|JJ Lin
只對你說|林俊傑|2006|pYe3FP2HnGg|JJ Lin
愛笑的眼睛|林俊傑|2003|jsQnMU2lZao|JJ Lin
淘汰|陳奕迅|2007|O8bTDWz8T8c,CjhAHqCkctc|Eason Chan
紅玫瑰|陳奕迅|2007|TEVbbBa_NHg,TJYJWXbTGHA|Eason Chan
你的背包|陳奕迅|2002|s3AmqV6VlE0|Eason Chan
愛是懷疑|陳奕迅|2003|bpqeTRQARnc|Eason Chan
全世界失眠|陳奕迅|2004|oSOuR1B6FN8|Eason Chan
穩穩的幸福|陳奕迅|2013|XND4UnQz8IQ|Eason Chan
婚禮的祝福|陳奕迅|2003|zwsQn7hcC6w|Eason Chan
聖誕結|陳奕迅|2001|kDbdvD4jsTk|Eason Chan
謝謝儂|陳奕迅|2005|-Qwf-ps1dx0|Eason Chan
人間|王菲|1997|US54FpncMz4|Faye Wong
匆匆那年|王菲|2014|04cHqPMD4So|Faye Wong
棋子|王菲|1994|aMVnE0WAcuQ|Faye Wong
執迷不悔|王菲|1993|2zW44VGrNGc|Faye Wong
我也不想這樣|王菲|1997|L6-crgqJiRk|Faye Wong
天黑黑|孫燕姿|2000|zi8z6RPYGV0,vDfybN1kfP0|Stefanie Sun,Sun Yan-Zi,Sun Yanzi
風箏|孫燕姿|2001|a8KMIwG4usA|Stefanie Sun,Sun Yan-Zi,Sun Yanzi
我不難過|孫燕姿|2003|GDsyUtdS1YM,aVdV6Pi9lVQ|Stefanie Sun,Sun Yan-Zi,Sun Yanzi
愛情證書|孫燕姿|2000|_l62qIfP6UI,N6StjxA60UI|Stefanie Sun,Sun Yan-Zi,Sun Yanzi
直來直往|孫燕姿|2002|YbU8ZSdhlHs|Stefanie Sun,Sun Yan-Zi,Sun Yanzi
第一天|孫燕姿|2005|y3lP_gPjlUo,2__G7miOfSk|Stefanie Sun,Sun Yan-Zi,Sun Yanzi
隱形人|孫燕姿|2005|RsvKQtCmgzQ,StY00nlgZLQ|Stefanie Sun,Sun Yan-Zi,Sun Yanzi
眼淚成詩|孫燕姿|2003|CXoQ6QU1fZ4,U5awKBlUjmk|Stefanie Sun,Sun Yan-Zi,Sun Yanzi
超快感|孫燕姿|2000|k_C-i4rbUpk|Stefanie Sun,Sun Yan-Zi,Sun Yanzi
自由|張震嶽|2004|1n3M7V4V8pk|A-Yue
思念是一種病|張震嶽|2007|9ei1PUmDz98|A-Yue
我愛台妹|張震嶽|2005|ZQ8mn5fS5_M|A-Yue
約定|光良|2005|eHbIAjhS0cs|Michael Wong
都是你|光良|2002|5RmBbdGmzIk,-_tdRmmNwc0|Michael Wong
勇氣|光良|2005|-drg2VgCFwA|Michael Wong
暧昧|薛之謙|2017|rK1G8_E8Lb0|Joker Xue
方圓幾里|薛之謙|2013|FLwYXvmiHOE,C-tLqFJ4MKU|Joker Xue
意外|薛之謙|2013|-QlL0V0B7a8|Joker Xue
寓言|張韶涵|2004|-4eJy_cpvoo|Angela Chang,Angela Zhang
親愛的那不是愛情|張韶涵|2007|HwF1i_6Iwp8|Angela Chang,Angela Zhang
猜不透|張韶涵|2007|O26xjvaPj3U|Angela Chang,Angela Zhang
口袋的天空|張韶涵|2006|IDhZy6tfJGY|Angela Chang,Angela Zhang
看得最遠的地方|張韶涵|2009|RdRsVog0y2w|Angela Chang,Angela Zhang
千年之戀|信樂團|2004|8fo5H8ADV58,IcO6MY7ktjo|Shin
天高地厚|信樂團|2003|4Zsd3uF4Aag|Shin
假如|信樂團|2004|GQphAfOROeg|Shin
一了百了|信樂團|2002|sYvXFf-xCJM,HmF4HWARKP0|Shin
黑色柳丁|陶喆|2002|VC4KT__tx5g|David Tao
討厭紅樓夢|陶喆|2005|cOy2rdGe8LE,ISeOOMaeU3k|David Tao
二十二|陶喆|2002|XwOJaWoZelw|David Tao
蝴蝶|陶喆|2009|cUkeCktqZtQ|David Tao
心跳|王力宏|2004|w41gqTFYh08|Leehom
KISS GOODBYE|王力宏|2005|qXNk7M1CZrg|Leehom
蓋世英雄|王力宏|2005|7OycJrzHfmc|Leehom
愛的就是你|王力宏|2001|fNnQqokjv_0|Leehom
公轉自轉|王力宏|1998|fCvVQPXD0YE,LH3xY5uTkLM|Leehom
緣分一道橋|王力宏|2016|krPi65GnTzI|Leehom
Julia|王力宏|1999|6J5qGKbbu6g|Leehom
W-H-Y|王力宏|2003|7ouf9udB8dc|Leehom
月牙灣|F.I.R.|2009|sZXE20ScmPY,BvDSuXBE-yY|飛兒
你的微笑|F.I.R.|2004|kkmI2OIV8ug|飛兒
讓我們一起微笑吧|F.I.R.|2009|X2MYZvYrHRI|飛兒
雨櫻花|F.I.R.|2007|PRl5WARP1X4,mNjkJArgBfg|飛兒
黑白配|范瑋琪|2007|Jh2vvjeAUW0|Christine Fan
啟程|范瑋琪|2002|0frEqSA8uiI|Christine Fan
如果的事|范瑋琪|2006|kQOgXPuluEY|Christine Fan
悄悄告訴你|范瑋琪|2009|J0Pv4YmRMAU|Christine Fan
我們的紀念日|范瑋琪|2002|VWz3YP-mzN0|Christine Fan
寂寞不痛|A-Lin|2012|6EmGkxFscmw|Alin
有一種悲傷|A-Lin|2019|BRcudpJzy1I|Alin
幸福了 然後呢|A-Lin|2014|m9eoYjo5W8c|Alin
大大的擁抱|A-Lin|2009|e-TU7EZDESk|Alin
摯友|A-Lin|2019|vGqpGFH3vh8|Alin
無敵鐵金剛|盧廣仲|2009|Z3i-7XW3mL0|Crowd Lu
大人中|盧廣仲|2019|Q0W--O7aWBg,SseKBIKYsN0|Crowd Lu
幾分之幾|盧廣仲|2018|HQ_mU73VhEQ|Crowd Lu
唯一|告五人|2022|vxucCfcMFCk|Accusefive
又到天黑|告五人|2022|jJCETfl62z0|Accusefive
在這座城市遺失了你|告五人|2021|PlCbgZxonJs|Accusefive
我好想你|蘇打綠|2013|P_pyfLArjQg,Zs8TRQ4PTYk|sodagreen
喜歡寂寞|蘇打綠|2011|AUv4_lsYb6U|sodagreen
當我們一起走過|蘇打綠|2011|tAWPPcPaiQo|sodagreen
飛魚|蘇打綠|2005|NTrml2KJ7jk|sodagreen
獨處的時候|蘇打綠|2009|ts5RHGU-0aE|sodagreen
痛快的哀艷|蘇打綠|2015|1wPlJdEbQIY|sodagreen
Ask For More|F4|2002|01Wf1d-EtSs,8crTGdIzFLQ|
無所謂|5566|2003|_o7CjsIj_mM|
傳說|5566|2002|3wz5VrFZRaU|
一光年|5566|2003|V1ooKLKydM4|
守候|5566|2004|efpjegxbaZc|
神話|5566|2003|Z0cE-mDTXDw|
牽手|蘇芮|1993|wJNHRweW5WE|Su Rui
親愛的小孩|蘇芮|1986|Jq5MzlkXXfE|Su Rui
是否|蘇芮|1983|sZ4fZR8VezY|Su Rui
祝福|葉倩文|1988|SlTB40sBbVk|Sally Yeh
情人知己|葉倩文|1992|tM93Rv_RgqA|Sally Yeh
別怕我傷心|張信哲|1992|Bh7DHFNtaQY|Jeff Chang
難以抗拒你容顏|張信哲|1992|wEkbm8sEGtU|Jeff Chang
有一點動心|張信哲|1994|0Lbo_lOEnFA|Jeff Chang
做你的男人|張信哲|2002|BvMTX1bbKgE|Jeff Chang
Honey|王心凌|2005|COmOMjwnK8U,BfnED9LEwmY|Cyndi Wang
黃昏曉|王心凌|2004|0WEpmxzGVWc|Cyndi Wang
羽毛|王心凌|2007|kfhXKBA1okE|Cyndi Wang
DA DA DA|王心凌|2009|9DHla7VSW1I|Cyndi Wang
騎士精神|蔡依林|2003|1Xh9lX5JEyg|Jolin Tsai
布拉格廣場|蔡依林|2003|RrWPq4bLsP0|Jolin Tsai
檸檬草的味道|蔡依林|2003|foxsrMe50mY|Jolin Tsai
就是愛|蔡依林|2004|nwcHdFQ-fq8|Jolin Tsai
馬德里不思議|蔡依林|2006|E7Tz8kWaGhA|Jolin Tsai
假裝|蔡依林|2006|55jMWjL1GGo|Jolin Tsai
特務J|蔡依林|2007|gG6q90HXSkw|Jolin Tsai
愛無赦|蔡依林|2007|obDczEBeZHk|Jolin Tsai
大藝術家|蔡依林|2012|M-a0s013IAo|Jolin Tsai
Play我呸|蔡依林|2014|-Sz06fzu2GE|Jolin Tsai
怪美的|蔡依林|2018|EOoxwx3Fzdk|Jolin Tsai
妥協|蔡依林|2009|M00rcJ9gMEc|Jolin Tsai
穿過你的黑髮的我的手|羅大佑|1982|uO09brUsVJM|Tayu Lo,Lo Ta-Yu
滾滾紅塵|羅大佑|1990|I651-PZvGek|Tayu Lo,Lo Ta-Yu
告別的年代|羅大佑|1989|hmnH33QR-hY|Tayu Lo,Lo Ta-Yu
讀你|蔡琴|1984|CAtivvxfA_8,eKzHXNRuwWo|Tsai Chin
渡口|蔡琴|1984|ntSQ7rBtqlQ|Tsai Chin
你的眼神|蔡琴|1981|foBl6fzlTz4|Tsai Chin
抉擇|蔡琴|1980|ZLO4iSGE_pA,5-zy-4eKo8o|Tsai Chin
爸爸的草鞋|潘安邦|1983|vUtfagCyEKY,CuGJbz216UY|Pan An-Bang
走在雨中|齊豫|1979|pqqs47lvILs,Sw9GYxTSFhM|Chyi Yu
狼|齊秦|1985|aXIwgTAtXCY|Chyi Chin
月亮惹的禍|張宇|1998|1YJ8wSH6HBU,QZ62fxkuDJE|Phil Chang
用心良苦|張宇|1993|O211TLekHUc,KBuXKc-niXg|Phil Chang
曲終人散|張宇|1998|OfpWrDHPAcA,5LLrrhEZAjE|Phil Chang
趁早|張宇|1995|J93QkyQl9No,JJUm0bqRo6Q|Phil Chang
消息|張宇|1996|UuM_bnQ5AJM,SdVI6xIwuqk|Phil Chang
男人的好|張宇|1999|RhqEOPDqaOw,USIRLkaR4qo|Phil Chang
我是一隻小小鳥|丁噹|2008|FdjR-AMz50c|Della
一個人不可能|丁噹|2009|h8eDcnBTbFc|Della
我愛他|丁噹|2009|E7PDQRlxlOs|Della
勇敢一點|趙傳|1997|JIKS1whfj2g|Chao Chuan
還是要幸福|田馥甄|2011|1CcQDuuhdXA|Hebe
影子的影子|田馥甄|2013|mL8UVmW0ak8,Yv8X3SHrTuo|Hebe
不醉不會|田馥甄|2016|7gQxgKaiPzk,4-73VqeejVU|Hebe
愛著愛著就永遠|田馥甄|2016|fJWN7wtvaJ0,C_xFSSY97Tw|Hebe
終身大事|田馥甄|2013|SNj8fOsMLZ0|Hebe
獨善其身|田馥甄|2016|6V9iNXXol1Q|Hebe
遠方|S.H.E|2002|WGzl2wBfb9U|
熱帶雨林|S.H.E|2003|M5Y9dandexU|
波斯貓|S.H.E|2004|wpq30k3cYFY|
候鳥|S.H.E|2004|ZWcxk0c1Du0|
五月天|S.H.E|2004|SstOzs4y6Eg|
星光|S.H.E|2005|ETYg0wqbR_o|
觸電|S.H.E|2006|a5Fsia3hKyo|
給我多一點|S.H.E|2003|lN8d7NJCMxw|
美麗新世界|S.H.E|2002|QDiSck_imgw|
天使在唱歌|S.H.E|2003|UN4a1Y_pV58|
說你愛我|S.H.E|2007|LaiZQ1z_nRQ|
老婆|S.H.E|2007|Rmh4alAOBYQ|
山丘|李宗盛|2013|rVEMTxg_LrU|Jonathan Lee
鬼迷心竅|李宗盛|1992|wF0kCGbuVT4,FZfxPrBkwhw|Jonathan Lee
凡人歌|李宗盛|1991|mfQel3jxK-g|Jonathan Lee
愛的代價|李宗盛|1993|sre44fHAujc,Nt40ZnIIpq8|Jonathan Lee
當愛已成往事|李宗盛|1993|IKA47rEDVSs,hC9_0lOUQPE|Jonathan Lee
寂寞難耐|李宗盛|1986|HbA7jkvLCOQ|Jonathan Lee
十二樓|李宗盛|1989|1r4XMNObDgE,Z27mBj3ARRA|Jonathan Lee
至少還有你|林憶蓮|2000|pQlAWZLOpgo,3qsbWeMqa9Y|Sandy Lam
傷痕|林憶蓮|1995|PjBbkPHrYVI,0QUpMzUIDGM|Sandy Lam
愛上一個不回家的人|林憶蓮|1990|0j1ZuC8zxuc|Sandy Lam
為你我受冷風吹|林憶蓮|1995|ZD57Fv_V74s|Sandy Lam
夜太黑|林憶蓮|1996|WnyPg2fQqpE|Sandy Lam
聽說愛情回來過|林憶蓮|1998|qSnSCOMVSYQ,YdzbhQoxJg0|Sandy Lam
忽然之間|莫文蔚|1999|h1tNw1aFzSM|Karen Mok
陰天|莫文蔚|1999|tYWufUugeUc|Karen Mok
愛情|莫文蔚|2002|Ygr1OOh8hvI|Karen Mok
如果沒有你|莫文蔚|2006|pKNMIfF4Zg0|Karen Mok
寂寞的戀人啊|莫文蔚|2004|Z_AKZR9hWeo|Karen Mok
電台情歌|莫文蔚|1998|YCJOsXAYlrY|Karen Mok
征服|那英|1998|jrLil3-x_9Y,lOhbUzOiRKI|Na Ying
一笑而過|那英|2001|LahGJ5-PgZI,vFA7zAFDhqw|Na Ying
出賣|那英|2002|6RT_Fpy1__s,VKjowjH7HJU|Na Ying
夢一場|那英|1999|oQpktYKlKXU,dGG6iE0s9n8|Na Ying
淚海|許茹芸|1995|3z979bp_orA|Valen Hsu
獨角戲|許茹芸|1996|hjQDnUl7Mo4,iFCkm_Egn1g|Valen Hsu
突然想愛你|許茹芸|1996|LPDKTJc_QWo,9YB654X0XdI|Valen Hsu
日光機場|許茹芸|1996|emr3JC66no0,QbR5iUGl-us|Valen Hsu
相見恨晚|彭佳慧|1998|otvd3rxo_rE|Julia Peng
走在紅毯那一天|彭佳慧|1999|hhbvQPQjraY|Julia Peng
約定|周蕙|1999|Vd-mTkhiThI|Where Chou
替身|周蕙|1999|WUKnbOlicps|Where Chou
相遇太早|周蕙|2003|QF-NOl_apCY|Where Chou
試著了解|萬芳|1996|yQIo7beRZjg|Wan Fang
猜心|萬芳|1992|i6BHvcY-Hv0,Mz7VyrW-QWI|Wan Fang
大雨的夜裡|張清芳|1993|CJo4C1tRU80,X_rZymmy26s|Stella Chang
激情過後|張清芳|1985|RfCY_lW8YuQ,kWgWjnGb4fg|Stella Chang
Men's Talk|張清芳|1992|1wRzXk6_tv8|Stella Chang
謝謝你曾經愛我|潘越雲|1987|lCRKkVzOHtg,2_fS6zkCxXQ|Michelle Pan
愛的代價|張艾嘉|1992|hqWI-vGjjcE|Sylvia Chang
你怎麼捨得我難過|黃品源|1994|T70dMeoTYN0|Huang Pin Yuan
海浪|黃品源|1996|FgimJ9M63Uo|Huang Pin Yuan
那些女孩教我的事|品冠|2003|nZBop3LlSYE|Victor Wong
我以為|品冠|2005|AxP6wUVYCzk|Victor Wong
疼你的責任|品冠|2001|YeadWTlCMsE|Victor Wong
掌心|無印良品|1996|EtepxIjzY7U|
當|動力火車|1998|q4aPDcZXjGg|Power Station
忠孝東路走九遍|動力火車|2001|WnBBsqI5Zg4|Power Station
無情的情書|動力火車|1997|pPr8vkMAe9w|Power Station
不甘心不放手|動力火車|1997|N-y8c994jsk|Power Station
除了愛你還能愛誰|動力火車|1998|MmB89uh_pnU|Power Station
彩虹|動力火車|2004|fYrBo8XEssE,qKbUM8wx8FE|Power Station
艾琳娜|動力火車|2007|miZmIfMn5-U|Power Station
那就這樣吧|動力火車|2001|vWPw5lJ80uE|Power Station
挪威的森林|伍佰|1996|P56pVqi2rZs,9usPfU-SG0k|Wu Bai
浪人情歌|伍佰|1994|OPkqtboFFYI|Wu Bai
突然的自我|伍佰|2003|CT-P8-D8CC0|Wu Bai
Last Dance|伍佰|1996|7jYDYon4sGQ|Wu Bai
夢醒時分|伍佰|2012|6DZP818d0Po,zC_jePO5sCA|Wu Bai
被動|伍佰|1998|DNrUk6A9q1I|Wu Bai
與妳到永久|伍佰|1998|ZjCPy66w0Ng|Wu Bai
淚橋|伍佰|2003|x-pCAngjeOw|Wu Bai
白鴿|伍佰|1999|zQqM0aUMCc4|Wu Bai
認錯|優客李林|1991|STn-xzn1634|Ukulele
多情種|優客李林|1993|tCO1IbSh9lE|Ukulele
一千零一夜|邰正宵|1995|uX55Zk3jR6I|Samuel Tai
找一個字代替|邰正宵|1992|GRQlp4rrrz8,PTMjF0BrHTo|Samuel Tai
情人|杜德偉|1996|iXqIb2KOC3M|Alex To
痴心絕對|李聖傑|2002|7NIsBeVRAgk,EwJBjjClc-8|Sam Lee
手放開|李聖傑|2004|g7xmoYFFduk|Sam Lee
最近|李聖傑|2004|azOIvILpIW8|Sam Lee
眼底星空|李聖傑|2003|VLp9Nb2dXW8|Sam Lee
關於妳的歌|李聖傑|2004|q-kU3Um3_wc|Sam Lee
他一定很愛你|阿杜|2002|QeWqug8PXAU|A Do
撕夜|阿杜|2002|bo8ec3Vvt6E,h7iqOuH0Ejg|A Do
堅持到底|阿杜|2002|lT0uLDbNZM8|A Do
May I Love You|張智成|2003|n1oB9OBxTTw,1nL3OZ-Wobo|Z Chen
暗戀|張智成|2004|LpKuOWU524o|Z Chen
其實都沒有|楊宗緯|2014|ero5CNPJSFc|Aska Yang
一次就好|楊宗緯|2015|xQJ4IcQkRqs|Aska Yang
初愛|楊宗緯|2013|oZR760pCYkU|Aska Yang
新不了情|蕭敬騰|2009|O9tf_u0JEuA|Jam Hsiao
最熟悉的陌生人|蕭亞軒|1999|C5mI0TqrJ-4,PzmzttRn6Y8|Elva Hsiao
愛的主打歌|蕭亞軒|2004|EHMm_ElRvMA,tgxolGZ_NQY|Elva Hsiao
類似愛情|蕭亞軒|2006|nlejjTDgHBg|Elva Hsiao
表白|蕭亞軒|2006|_qvb302xHCA|Elva Hsiao
明天|蕭亞軒|2001|3bRwMesVCl0|Elva Hsiao
怎樣|戴佩妮|2001|WWX4OD-fge0,3i7jkf05zWo|Penny Tai
愛過|戴佩妮|2003|dlm7U5JeUQ0|Penny Tai
尋人啟事|徐佳瑩|2012|tp0tMGjylNQ|LaLa
一樣的月光|徐佳瑩|2010|jZxAlMvuazQ,vUJeGsFiAHU|LaLa
雨愛|楊丞琳|2010|oec9R5ypf-o|Rainie Yang
理想情人|楊丞琳|2005|2O2bBhjudXw|Rainie Yang
年輪說|楊丞琳|2015|anurOHpo0aY|Rainie Yang
匿名的好友|楊丞琳|2009|s9hGDIpwfXw|Rainie Yang
每一天都不同|郭靜|2009|0ZJ5ueYy-j4|Claire Kuo
在樹上唱歌|郭靜|2008|yCq3RLCn2i0|Claire Kuo
愛情訊息|郭靜|2007|t7Q-MkGfdHg|Claire Kuo
我不想忘記你|郭靜|2008|PHkb77rTGJ8|Claire Kuo
是什麼讓我遇見這樣的你|白安|2014|quxxGscjZ4Q|Ann Bai
接下來是什麼|白安|2012|k1U99EQ84sQ|Ann Bai
還是會|韋禮安|2015|9dK9Krc4QNo,eGNqW9sybyU|WeiBird
如果可以|韋禮安|2021|8MG--WuNW1Y,nTDesSlIeyY|WeiBird
慢慢等|韋禮安|2010|3swRyPhHX7M|WeiBird
因為愛|韋禮安|2010|d7YJ_fOcOks,f1rfdKDTECY|WeiBird
第一個想到你|韋禮安|2019|gmjtvBh_GlU|WeiBird
別說沒愛過|韋禮安|2015|oGAA5WreagU|WeiBird
浪費|林宥嘉|2016|LTzy8NF3BDo,AEazrJkWRGo|Yoga Lin
傻子|林宥嘉|2012|xi6wOaZ61-U|Yoga Lin
兜圈|林宥嘉|2016|Mqr-kjvXsk8,A8fkkIF5fgw|Yoga Lin
特別的人|方大同|2014|IscPlLsh6iU|Khalil Fong
Love Song|方大同|2007|xWIIsleMWWk|Khalil Fong
好不容易|方大同|2011|Hyt_tl4mYbo|Khalil Fong
不將就|李榮浩|2015|a9ot-Fa9KHk|Li Ronghao
至少我還記得|周興哲|2016|jIzOIsQWMfg|Eric Chou
我很快樂|周興哲|2019|Ezd_DLawfHI|Eric Chou
Come Back To Me|畢書盡|2013|CRJDQQXS4uE,DYzJv_IdjpM|Bii
不是因為天氣晴朗才愛你|理想混蛋|2020|9_068Ekk_fs,iSEra8JbyvE|Bestards
愚者|理想混蛋|2021|LdlCetCPQcA|Bestards
想和你看五月的晚霞|陳華|2022|B7kKeTRV0Xs,8nmt4hTsso8|Hua Chen
Without You|高爾宣|2019|NKQy4I-CMuY|OSN
最後一次|高爾宣|2020|WIOTSEC3kGg|OSN
天后|陳勢安|2009|NdDXhcI8JLQ|Andrew Tan
好愛好散|陳勢安|2011|PCCoDZ0fkV8|Andrew Tan
勢在必行|陳勢安|2009|6k-YzOB8Jrs|Andrew Tan
冬天的秘密|周傳雄|2007|_LVzJtHd6L0|Steve Chou
藍色土耳其|周傳雄|2001|CJ3rl5spzSw|Steve Chou
太傻|巫啟賢|1994|1A8jlJ7wn1g,GOPKvVPry-w|Eric Moo
紅塵來去一場夢|巫啟賢|1994|xuwhCK456LU|Eric Moo
春泥|庾澄慶|2004|KTrk0BrWIJ0,cR3XquDzXPQ|Harlem Yu
靠近|庾澄慶|1998|hSOinF0M9F0|Harlem Yu
讓我一次愛個夠|庾澄慶|1989|XSq8nZy5caQ,M3hxxzdkovs|Harlem Yu
熱情的沙漠|庾澄慶|1993|oRwg6ruucPk|Harlem Yu
只有為你|庾澄慶|1998|v4umM5KFoww|Harlem Yu
蛋炒飯|庾澄慶|1999|gN8EJ2Bvtms|Harlem Yu
想念你|庾澄慶|1998|t8To59TS24s,NmIAWDLMyvE|Harlem Yu
晚安曲|費玉清|1979|pFMmJ01T_sE,SKEcKRagARk|Fei Yu-Ching
南屏晚鐘|費玉清|1995|soUihG2GWJk,xhW4ropZJ0E|Fei Yu-Ching
千里之外|費玉清|2006|430XYwg96Nw,V9nxAlL0fIs|Fei Yu-Ching
蘭花草|劉文正|1979|TPJwTwqlA1k,WInel-ThvBY|Liu Wen Zheng
遲到|劉文正|1981|--tq9olZBYo,1GGagQ3-KKU|Liu Wen Zheng
千年等一回|高勝美|1993|GQxZkFWTYhg|Kao Sheng Mei
青青河邊草|高勝美|1992|NKPjVgTt48Q,b3Mrovbj0Sg|Kao Sheng Mei
哭砂|高勝美|1992|HDV1P_fG8OA,ek2erQqL4nE|Kao Sheng Mei
哭砂|黃鶯鶯|1990|p4YkHQrPt2I,KqZrfx68QTs|Tracy Huang
冬季到台北來看雨|孟庭葦|1992|7FmPOAvHS7Y,AuAi-R7o664|Mai Meng
你看你看月亮的臉|孟庭葦|1991|1gQNIyrX9lY|Mai Meng
滾滾紅塵|陳淑樺|1990|qVm3GdOd2P8,uM0fgyqb8AQ|Sarah Chen
聰明糊塗心|陳淑樺|1991|2U5XTaNVQ70|Sarah Chen
選擇|葉蒨文|1990|qGJ9sc5thco|
向前衝|徐懷鈺|1998|ZpaUArE7mMA|Yuki Hsu
叮咚|徐懷鈺|1999|8jk6fPT89eU|Yuki Hsu
踏浪|徐懷鈺|1999|aLva6C97WuU|Yuki Hsu
怪獸|徐懷鈺|1998|rq3M023HK5c|Yuki Hsu
Di Da Di|李玟|1998|zUnkE09Yrv8|CoCo Lee
真情人|李玟|2000|Z7E4lFVVdz0|CoCo Lee
好心情|李玟|1999|bj8hIt_xVk4|CoCo Lee
刀馬旦|李玟|2001|MZdxy7_lc8U|CoCo Lee
過完冬季|李玟|1996|gKwq1hzxYcY|CoCo Lee
我要我們在一起|范曉萱|1998|e5aSWm6dXHQ|Mavis Fan
裙擺搖搖|李心潔|1999|TSY9QlIv0TY|Sinje Lee
紅色高跟鞋|蔡健雅|2008|fKcxM0kWqWc|Tanya Chua
達爾文|蔡健雅|2007|Z97zUBtHZGY,Fkc4mgo1p6A|Tanya Chua
拋物線|蔡健雅|2009|yrAwLIcgPlY|Tanya Chua
別找我麻煩|蔡健雅|2011|Ua9DKclFKLA|Tanya Chua
呼吸|蔡健雅|2003|EfVqyH606HU|Tanya Chua
膽小鬼|梁詠琪|1999|u7z6ppwGxlw|Gigi Leung
花火|梁詠琪|2001|BukJud-B7Ig,XdHaIw8OtRw|Gigi Leung
躺在你的衣櫃|陳綺貞|2005|BGP9HsfsIoQ|Cheer Chen
還是要相信愛情啊混蛋們|魏如萱|2014|CDChVe0kNCk|Waa Wei
填空|家家|2012|9Y15es8OY0U|JiaJia
家家酒|家家|2012|XETs8zyxwQ0|JiaJia
命運|家家|2017|LWmVK8K2QhM,WcGOpDXXEQc|JiaJia
起風了|吳青峰|2018|zsazLW9apys|Greeny Wu
歌頌者|吳青峰|2018|Hk11G2oECSY|Greeny Wu
Forever Young|艾怡良|2018|rFj6azCUYrU|Eve Ai
我們的總和|艾怡良|2017|8MOJ-MKzwpU|Eve Ai
我這個人|艾怡良|2017|4koqwFYcpTo|Eve Ai
也可以|閻奕格|2014|PZGwZwGQTlk|Janice Yan
起風了|周深|2019|i6rz6ULBZpY|Zhou Shen
不染|毛不易|2018|dDV36GmFP20|Mao Buyi
路過人間|郁可唯|2019|56vWTa3GyAk|Yu Kewei
倒數|鄧紫棋|2018|ma7r2HGqwXs|G.E.M
後會無期|鄧紫棋|2014|Q-T_wIPi2tc|G.E.M
A.I.N.Y.|鄧紫棋|2012|NVknZiuRx94,jc1ZTUuATwU|G.E.M
出神入化|飛輪海|2008|nu1Wc0U58Zo,UCp12g62zaw|Fahrenheit
新窩|飛輪海|2008|ausFF5UyD2Q|Fahrenheit
越來越愛|飛輪海|2008|JIuTky3sj4U|Fahrenheit
寂寞暴走|飛輪海|2009|VMzfMxoPRWQ|Fahrenheit
某年某月某一天|Energy|2002|eMMwZQDuNrs,jxa-tGMJg18|
放手|Energy|2003|TtKvZZX814c,AaJPZFREJpE|
有多少愛可以重來|迪克牛仔|1998|zFZY5EBJC1E|Dick Cowboy
把悲傷留給自己|陳昇|1991|7f6305MkDsI,wAT1gUHgo5U|Bobby Chen
一場遊戲一場夢|王傑|1987|B2S1EngkjQk,LCApvOGLMdI|Dave Wang
安妮|王傑|1988|zQDn_o4hk2k,zSuJKoZefr0|Dave Wang
忘了你忘了我|王傑|1988|y5bUCGzw6tY,qMC4NAbFpyw|Dave Wang
是否我真的一無所有|王傑|1989|bDgWkgQ1oXA,iVt_3GPhbOY|Dave Wang
英雄淚|王傑|1991|5Ua9sOEH5qs,o_iwUyja2V8|Dave Wang
她的背影|王傑|1988|P6u6lukDFHo|Dave Wang
惦記這一些|王傑|1988|erWlIj0g9zE|Dave Wang
其實你不懂我的心|童安格|1989|V1EZr4lMzoE,_gmbdy57_8U|Angus Tung
明天你是否依然愛我|童安格|1988|JIVhYngH4FA,wA3zKl4ZoFY|Angus Tung
耶利亞女郎|童安格|1989|1G6vN_BtSdA,aPg4ZvVRVHE|Angus Tung
把根留住|童安格|1991|dDSc2zUzgzs,lFfl_d96j8s|Angus Tung
忘不了|童安格|1989|NMkR9bt8unk,mgmCW5Ug0bk|Angus Tung
愛情多惱河|熊天平|1998|vGEIbnUnFlA|Panda Hsiung
雪候鳥|熊天平|1996|XrPlI2mZ3g8|Panda Hsiung
火柴天堂|熊天平|1996|CLOAqbOZmPM|Panda Hsiung
你的眼睛|熊天平|1996|-ViqkNSbGHk,Nqfu_p_gk3I|Panda Hsiung
夜夜夜夜|熊天平|1997|qq6OK6N8QQU,-U1KXaEfGCk|Panda Hsiung
為什麼你背著我愛別人|許志安|2001|f0-IM9Yrn6Y,1O8IFtqfH_8|Andy Hui
男人不該讓女人流淚|蘇永康|1998|EoSJ3YutYNI|William So
謝謝你的愛1999|謝霆鋒|1999|Wmb8twEjlgg,jrwnEN1dxIA|Nicholas Tse
心有獨鍾|陳曉東|1997|5Iq3IWPm6yo|Daniel Chan
兩個人的煙火|黎明|2000|50HSg5ZMw7Q,fEPb00atz8E|Leon Lai
對你愛不完|郭富城|1990|PwRbkDRG_vk|Aaron Kwok
我是不是該安靜的走開|郭富城|1991|ZPp_rvDB-pY|Aaron Kwok
披著羊皮的狼|譚詠麟|2004|FHOfLOiFQBI,qqB-AlDd9Ck|Alan Tam`.trim().split('\n').map(l => { const [t, a, y, v, k] = l.split('|'); return { t, a, y: +y, g: F.includes(a) ? 'f' : B.includes(a) ? 'b' : 'm', v: v.split(','), k: [a, ...k.split(',').filter(Boolean)] }; });
})();
