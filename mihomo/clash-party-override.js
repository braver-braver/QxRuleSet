// QxRuleSet - Clash Party / Mihomo override
// version: 0.4.0
// QX macOS rules and DoH bindings are refreshed by scripts/sync-qx-macos-cores.mjs.
//
// Intended for Clash Party on Windows using the regular Mihomo core.
// Subscription URLs and proxy nodes remain managed by Clash Party.
// This override replaces proxy groups/rules, but keeps the subscription's
// actual proxies intact.

const RULE_BASE =
  "https://raw.githubusercontent.com/braver-braver/QxRuleSet/refs/heads/main/mihomo/rules";

// BEGIN generated QX macOS rules
const MACOS = {
"version":"2026.12.10.1",
"antigravity":["tw","sg","jp","us"],
"routes":[
  ["host-suffix","github.io","github"],
  ["host-suffix","bilivideo.cn","bilibili-video"],
  ["host-suffix","bilivideo.com","bilibili-video"],
  ["host","upos-hz-mirrorakam.akamaized.net","bilibili-video"],
  ["host","daily-cloudcode-pa.googleapis.com","antigravity"],
  ["host-suffix","local","direct"],
  ["ip-cidr","192.168.0.0/16","direct"],
  ["ip-cidr","10.0.0.0/8","direct"],
  ["ip-cidr","172.16.0.0/12","direct"],
  ["ip-cidr","127.0.0.0/8","direct"],
  ["ip-cidr","100.64.0.0/10","direct"],
  ["ip-cidr","224.0.0.0/4","direct"],
  ["ip6-cidr","fe80::/10","direct"],
  ["host-suffix","jsdelivr.net","global"],
  ["host-suffix","vercel.app","global"],
  ["host-suffix","linux.do","global"],
  ["host-suffix","codexcn.com","direct"],
  ["host-suffix","manus.im","global"],
  ["host-suffix","cursor.com","us"],
  ["host-suffix","opencode.ai","sg"],
  ["host-suffix","tabbit.ai","global"],
  ["host","sub.cucloud.top","direct"],
  ["host-suffix","formulae.brew.sh","homebrew"],
  ["host-suffix","google.cn","direct"],
  ["host-suffix","google.com.cn","direct"],
  ["host-suffix","googleapis.cn","direct"],
  ["host-suffix","gstatic.cn","direct"],
  ["host-suffix","bing.com.cn","direct"],
  ["host-suffix","apple.cn","direct"],
  ["host-suffix","apple.com.cn","direct"],
  ["host-suffix","icloud.cn","direct"],
  ["host-suffix","icloud.com.cn","direct"],
  ["host-suffix","icloud-content.com.cn","direct"],
  ["host","appldnld.apple.com","direct"],
  ["host","configuration.apple.com","direct"],
  ["host","fcs-keys-pub-prod.cdn-apple.com","direct"],
  ["host","gdmf-ados.apple.com","direct"],
  ["host","gdmf.apple.com","direct"],
  ["host","gg.apple.com","direct"],
  ["host","gs.apple.com","direct"],
  ["host","gsra.apple.com","direct"],
  ["host","ig.apple.com","direct"],
  ["host","mesu.apple.com","direct"],
  ["host","oscdn.apple.com","direct"],
  ["host","osrecovery.apple.com","direct"],
  ["host","skl.apple.com","direct"],
  ["host","swcdn.apple.com","direct"],
  ["host","swdist.apple.com","direct"],
  ["host","swdownload.apple.com","direct"],
  ["host","swscan.apple.com","direct"],
  ["host","updates-http.cdn-apple.com","direct"],
  ["host","updates.cdn-apple.com","direct"],
  ["host","wkms-public.apple.com","direct"],
  ["host-suffix","antigravity.google","antigravity"],
  ["host-suffix","antigravity.google.com","antigravity"],
  ["host","antigravity.static.usercontent.goog","antigravity"],
  ["host-suffix","antigravity-unleash.goog","antigravity"],
  ["host","aicode.clients6.google.com","antigravity"],
  ["host","aicode.googleapis.com","antigravity"],
  ["host","autopush-aicode.sandbox.googleapis.com","antigravity"],
  ["host","antigravity-ide-auto-updater-974169037036.us-central1.run.app","antigravity"],
  ["host","antigravity-hub-auto-updater-974169037036.us-central1.run.app","antigravity"],
  ["host","antigravity-cli-auto-updater-974169037036.us-central1.run.app","antigravity"],
  ["host","persistent.oaistatic.com","ai-update"],
  ["host","downloads.claude.ai","ai-update"],
  ["host","a-cdn.anthropic.com","ai-update"],
  ["host-suffix","chatgpt.com","openai"],
  ["host-suffix","openai.com","openai"],
  ["host-suffix","oaistatic.com","openai"],
  ["host-suffix","oaiusercontent.com","openai"],
  ["host-suffix","oaistatsig.com","openai"],
  ["host-suffix","openaimerge.com","openai"],
  ["host-suffix","workos.com","openai"],
  ["host-suffix","workoscdn.com","openai"],
  ["host","ct.sendgrid.net","openai"],
  ["host-suffix","intercom.io","openai"],
  ["host-suffix","intercomcdn.com","openai"],
  ["host","challenges.cloudflare.com","openai"],
  ["host","js.stripe.com","openai"],
  ["host","o207216.ingest.sentry.io","openai"],
  ["host","o33249.ingest.sentry.io","openai"],
  ["host","rum.browser-intake-datadoghq.com","openai"],
  ["host","api.statsig.com","openai"],
  ["host-suffix","chatgpt.livekit.cloud","openai"],
  ["host","client-api.arkoselabs.com","openai"],
  ["host-suffix","events.statsigapi.net","openai"],
  ["host-suffix","featuregates.org","openai"],
  ["host-suffix","turn.livekit.cloud","openai"],
  ["host-suffix","anthropic.com","claude"],
  ["host-suffix","claude.ai","claude"],
  ["host-suffix","claude.com","claude"],
  ["host-suffix","clau.de","claude"],
  ["host-suffix","claudeusercontent.com","claude"],
  ["host-suffix","claudemcpclient.com","claude"],
  ["host-suffix","claudemcpcontent.com","claude"],
  ["host","anthropic.auth0.com","claude"],
  ["host","anthropic-com.ghost.io","claude"],
  ["host","anthropic.com.cdn.cloudflare.net","claude"],
  ["host","servd-anthropic-website.b-cdn.net","claude"],
  ["host-suffix","gemini.google.com","gemini"],
  ["host","ai.google.dev","gemini"],
  ["host","makersuite.google.com","gemini"],
  ["host","alkalimakersuite-pa.clients6.google.com","gemini"],
  ["host","generativelanguage.googleapis.com","gemini"],
  ["host-suffix","generativeai.google","gemini"],
  ["host-suffix","proactivebackend-pa.googleapis.com","gemini"],
  ["host-suffix","deepmind.com","gemini"],
  ["host-suffix","deepmind.google","gemini"],
  ["host-suffix","grok.com","grok"],
  ["host-suffix","x.ai","grok"],
  ["host-suffix","x.com","social"],
  ["host-suffix","twitter.com","social"],
  ["host-suffix","twimg.com","social"],
  ["host-suffix","t.co","social"],
  ["host-suffix","twittercdn.com","social"],
  ["host-suffix","ads-twitter.com","social"],
  ["host-suffix","reddit.com","social"],
  ["host-suffix","redd.it","social"],
  ["host-suffix","redditmedia.com","social"],
  ["host-suffix","redditstatic.com","social"],
  ["host-suffix","instagram.com","social"],
  ["host-suffix","cdninstagram.com","social"],
  ["host-suffix","facebook.com","social"],
  ["host-suffix","fbcdn.net","social"],
  ["host-suffix","fbsbx.com","social"],
  ["host-suffix","fb.me","social"],
  ["host-suffix","messenger.com","social"],
  ["host-suffix","threads.net","social"],
  ["host-suffix","threads.com","social"],
  ["host-suffix","whatsapp.com","social"],
  ["host-suffix","whatsapp.net","social"],
  ["host-suffix","discord.com","social"],
  ["host-suffix","discord.gg","social"],
  ["host-suffix","discordapp.com","social"],
  ["host-suffix","discordapp.net","social"],
  ["host-suffix","discord.media","social"],
  ["host-suffix","telegram.org","social"],
  ["host-suffix","telegram.me","social"],
  ["host-suffix","t.me","social"],
  ["host-suffix","telegra.ph","social"],
  ["ip-cidr","91.108.4.0/22","social"],
  ["ip-cidr","91.108.8.0/22","social"],
  ["ip-cidr","91.108.12.0/22","social"],
  ["ip-cidr","91.108.16.0/22","social"],
  ["ip-cidr","91.108.20.0/22","social"],
  ["ip-cidr","91.108.56.0/22","social"],
  ["ip-cidr","149.154.160.0/20","social"],
  ["host-suffix","bsky.app","social"],
  ["host-suffix","bsky.social","social"],
  ["host-suffix","bsky.network","social"],
  ["host","sp0.baidu.com","direct"],
  ["host-suffix","baidustatic.com","direct"],
  ["host-suffix","e.kuaishou.com","direct"],
  ["host-suffix","kuaishou.com","direct"],
  ["host-suffix","yximgs.com","direct"],
  ["host-suffix","ksapisrv.com","direct"],
  ["host-suffix","iwx.mail.qq.com","direct"],
  ["host","ctc.qzs.qzone.qq.com","direct"],
  ["host-suffix","dl.op.wpscdn.cn","direct"],
  ["host","mo.res.wpscdn.cn","direct"],
  ["host-suffix","17u.cn","direct"],
  ["host-suffix","40017.cn","direct"],
  ["host","short-video.kakamobi.cn","direct"],
  ["host-suffix","apoll.m.taobao.com","direct"],
  ["host-suffix","acs.m.taobao.com","direct"],
  ["host-suffix","tophub.app","direct"],
  ["host","aw-s.tripcdn.com","direct"],
  ["host-suffix","trip.com","direct"],
  ["host","www.cmpassport.com","direct"],
  ["host","verify.cmpassport.com","direct"],
  ["host","rcs.cmpassport.com","direct"],
  ["host","app.chat.xiaomi.net","direct"],
  ["host","get.sogou.com","direct"],
  ["host","a.stat.xiaomi.com","direct"],
  ["host-suffix","snssdk.com","direct"],
  ["host-suffix","bytedance.com","direct"],
  ["host-suffix","byteimg.com","direct"],
  ["host","api.iplay.163.com","direct"],
  ["host","ac.dun.163yun.com","direct"],
  ["host","count.mail.163.com","direct"],
  ["host","amdc.alipay.com","direct"],
  ["host","gia.jd.com","direct"],
  ["host","img-x.jd.com","direct"],
  ["host","policy.jd.com","direct"],
  ["host-suffix","d.meituan.net","direct"],
  ["ads","","ads"],
  ["host-suffix","bbc.co.uk","media"],
  ["host-suffix","bbc.com","media"],
  ["host-suffix","bbc.net.uk","media"],
  ["host-suffix","bbci.co.uk","media"],
  ["host-suffix","bbcmedia.co.uk","media"],
  ["host-suffix","bbcverticals.com","media"],
  ["host-suffix","bbc-reporting-api.app","media"],
  ["host-suffix","bbcchinese.com","media"],
  ["host-suffix","bbcpersian.com","media"],
  ["host","aod-dash-uk-live.akamaized.net","media"],
  ["host","aod-hls-uk-live.akamaized.net","media"],
  ["host","as-dash-uk-live.akamaized.net","media"],
  ["host","as-hls-uk-live.akamaized.net","media"],
  ["host","vod-dash-uk-live.akamaized.net","media"],
  ["host","vod-dash-ww-live.akamaized.net","media"],
  ["host","vod-hls-uk-live.akamaized.net","media"],
  ["host","vod-sub-uk-live.akamaized.net","media"],
  ["host","vod-thumb-uk-live.akamaized.net","media"],
  ["host","vod-thumb-ww-live.akamaized.net","media"],
  ["host","vs-cmaf-push-uk-live.akamaized.net","media"],
  ["host-suffix","zaobao.com","media"],
  ["host-suffix","zaobao.com.sg","media"],
  ["host-suffix","channelnewsasia.com","media"],
  ["host-suffix","straitstimes.com","media"],
  ["host-suffix","businesstimes.com.sg","media"],
  ["host-suffix","scmp.com","media"],
  ["host-suffix","nikkei.co.jp","media"],
  ["host-suffix","nikkei.com","media"],
  ["host-suffix","nikkei.jp","media"],
  ["host-suffix","reuters.com","media"],
  ["host-suffix","reutersmedia.net","media"],
  ["host-suffix","apnews.com","media"],
  ["host-suffix","bloomberg.com","media"],
  ["host-suffix","bloomberg.net","media"],
  ["host-suffix","ft.com","media"],
  ["host-suffix","economist.com","media"],
  ["host-suffix","theguardian.com","media"],
  ["host-suffix","nytimes.com","media"],
  ["host-suffix","nyt.com","media"],
  ["host-suffix","nytco.com","media"],
  ["host-suffix","wsj.com","media"],
  ["host-suffix","cnn.com","media"],
  ["host-suffix","aljazeera.com","media"],
  ["host-suffix","dw.com","media"],
  ["host-suffix","france24.com","media"],
  ["host-suffix","rfi.fr","media"],
  ["host","chende.ren","direct"],
  ["host","go-zero.dev","direct"],
  ["host","limestart.cn","direct"],
  ["host","hf-mirror.com","direct"],
  ["host","my.yushe.org","direct"],
  ["host","rustdesk.com","direct"],
  ["host","answer.ai","direct"],
  ["host","konglingfei.com","direct"],
  ["host","gin-vue-admin.com","direct"],
  ["host","dtm.pub","direct"],
  ["host","guangzhengli.com","direct"],
  ["host","zeronews.cc","direct"],
  ["host","qlime.cn","direct"],
  ["host","kuaitie.cloud","direct"],
  ["host","wangzhongyang.com","direct"],
  ["host","code.giot.edu.kg","direct"],
  ["host-suffix","vben.pro","direct"],
  ["host-suffix","todesk.com","direct"],
  ["host-suffix","gorm.io","direct"],
  ["host-suffix","go-kratos.dev","direct"],
  ["host-suffix","xuanyuan.cloud","direct"],
  ["host-suffix","xuanyuan.run","direct"],
  ["host-suffix","dockerproxy.net","direct"],
  ["host-suffix","app.gointerview.dev","direct"],
  ["host-suffix","xeyhub.hf.co","direct"],
  ["host-suffix","deepwiki.com","direct"],
  ["host-suffix","clipber.com","direct"],
  ["host-suffix","agicamp.com","direct"],
  ["host-suffix","apipay.click","direct"],
  ["host-suffix","duoke360.com","direct"],
  ["host-suffix","anytokens.cc","direct"],
  ["host-suffix","jvz.cc","direct"],
  ["host-suffix","sharedchat.cc","direct"],
  ["host-suffix","freemodel.dev","direct"],
  ["host-suffix","appstorrent.ru","direct"],
  ["host-suffix","nsh.dev","direct"],
  ["host-suffix","qlogo.cn","direct"],
  ["host-suffix","qpic.cn","direct"],
  ["host-suffix","servicewechat.com","direct"],
  ["host-suffix","tenpay.com","direct"],
  ["host-suffix","wechat.com","direct"],
  ["host-suffix","wechatlegal.net","direct"],
  ["host-suffix","wechatpay.com","direct"],
  ["host-suffix","weixin.com","direct"],
  ["host-suffix","weixin.qq.com","direct"],
  ["host-suffix","weixinbridge.com","direct"],
  ["host-suffix","weixinsxy.com","direct"],
  ["host-suffix","wxapp.tc.qq.com","direct"],
  ["ip-cidr","101.32.104.4/32","direct"],
  ["ip-cidr","101.32.104.41/32","direct"],
  ["ip-cidr","101.32.104.56/32","direct"],
  ["ip-cidr","101.32.118.25/32","direct"],
  ["ip-cidr","101.32.133.16/32","direct"],
  ["ip-cidr","101.32.133.209/32","direct"],
  ["ip-cidr","101.32.133.53/32","direct"],
  ["ip-cidr","129.226.107.244/32","direct"],
  ["ip-cidr","129.226.3.47/32","direct"],
  ["host","hls-amt.itunes.apple.com","apple-tv"],
  ["host","hls.itunes.apple.com","apple-tv"],
  ["host","np-edge.itunes.apple.com","apple-tv"],
  ["host","play-edge.itunes.apple.com","apple-tv"],
  ["host","tv.applemusic.com","apple-tv"],
  ["host","uts-api.itunes.apple.com","apple-tv"],
  ["host-suffix","tv.apple.com","apple-tv"],
  ["host-suffix","apple.com","apple"],
  ["host-suffix","apple.com.cn","apple"],
  ["host-suffix","apple.cn","apple"],
  ["host-suffix","icloud.com","apple"],
  ["host-suffix","icloud.com.cn","apple"],
  ["host-suffix","icloud.cn","apple"],
  ["host-suffix","icloud-content.com","apple"],
  ["host-suffix","icloud-content.com.cn","apple"],
  ["host-suffix","mzstatic.com","apple"],
  ["host-suffix","aaplimg.com","apple"],
  ["host-suffix","cdn-apple.com","apple"],
  ["host-suffix","apple-dns.net","apple"],
  ["host-suffix","apple-cloudkit.com","apple"],
  ["host-suffix","apple-mapkit.com","apple"],
  ["host-suffix","apple.news","apple"],
  ["host-suffix","appsto.re","apple"],
  ["host-suffix","itun.es","apple"],
  ["host-suffix","github.com","github"],
  ["host-suffix","githubusercontent.com","github"],
  ["host-suffix","githubassets.com","github"],
  ["host-suffix","github.io","github"],
  ["host-suffix","github.dev","github"],
  ["host-suffix","githubapp.com","github"],
  ["host-suffix","git.io","github"],
  ["host-suffix","ghcr.io","github"],
  ["host","github-cloud.s3.amazonaws.com","github"],
  ["host-suffix","github.blog","github"],
  ["host-suffix","github.community","github"],
  ["host-suffix","githubstatus.com","github"],
  ["host-suffix","githubnext.com","github"],
  ["host-suffix","githubpreview.dev","github"],
  ["host-suffix","githubcopilot.com","github"],
  ["host-suffix","repo.new","github"],
  ["host-suffix","npmjs.com","github"],
  ["host-suffix","npmjs.org","github"],
  ["host-suffix","dependabot.com","github"],
  ["host-suffix","bing.com","bing"],
  ["host-suffix","bing.com.cn","bing"],
  ["host-suffix","bing.net","bing"],
  ["host-suffix","bingads.com","bing"],
  ["host-suffix","bingapis.com","bing"],
  ["host-suffix","bingapistatistics.com","bing"],
  ["host-suffix","bingsandbox.com","bing"],
  ["host-suffix","bingvisualsearch.com","bing"],
  ["host-suffix","bingworld.com","bing"],
  ["host-suffix","microsoft.com","microsoft"],
  ["host-suffix","microsoftonline.com","microsoft"],
  ["host-suffix","msauth.net","microsoft"],
  ["host-suffix","msauthimages.net","microsoft"],
  ["host-suffix","msftauth.net","microsoft"],
  ["host-suffix","msftauthimages.net","microsoft"],
  ["host-suffix","msftidentity.com","microsoft"],
  ["host-suffix","msidentity.com","microsoft"],
  ["host-suffix","aka.ms","microsoft"],
  ["host-suffix","office.com","microsoft"],
  ["host-suffix","office.net","microsoft"],
  ["host-suffix","office365.com","microsoft"],
  ["host-suffix","microsoft365.com","microsoft"],
  ["host-suffix","outlook.com","microsoft"],
  ["host-suffix","outlookmobile.com","microsoft"],
  ["host-suffix","hotmail.com","microsoft"],
  ["host-suffix","live.com","microsoft"],
  ["host-suffix","live.net","microsoft"],
  ["host-suffix","onedrive.com","microsoft"],
  ["host-suffix","sharepoint.com","microsoft"],
  ["host-suffix","sharepointonline.com","microsoft"],
  ["host-suffix","onenote.com","microsoft"],
  ["host-suffix","onenote.net","microsoft"],
  ["host-suffix","azure.com","microsoft"],
  ["host-suffix","azure.net","microsoft"],
  ["host-suffix","azureedge.net","microsoft"],
  ["host-suffix","cloudapp.net","microsoft"],
  ["host-suffix","trafficmanager.net","microsoft"],
  ["host-suffix","visualstudio.com","microsoft"],
  ["host-suffix","vscode.dev","microsoft"],
  ["host-suffix","msecnd.net","microsoft"],
  ["host-suffix","msedge.net","microsoft"],
  ["host-suffix","msft.net","microsoft"],
  ["host-suffix","windows.com","microsoft"],
  ["host-suffix","windows.net","microsoft"],
  ["host-suffix","windowsupdate.com","microsoft"],
  ["host-suffix","skype.com","microsoft"],
  ["host-suffix","skypeassets.com","microsoft"],
  ["host-suffix","skypeforbusiness.com","microsoft"],
  ["host","youtubei.googleapis.com","youtube"],
  ["host","youtube.googleapis.com","youtube"],
  ["host","yt3.ggpht.com","youtube"],
  ["host-suffix","googlevideo.com","youtube"],
  ["host-suffix","withyoutube.com","youtube"],
  ["host-suffix","youtu.be","youtube"],
  ["host-suffix","youtube-nocookie.com","youtube"],
  ["host-suffix","youtube.com","youtube"],
  ["host-suffix","youtubeeducation.com","youtube"],
  ["host-suffix","youtubegaming.com","youtube"],
  ["host-suffix","youtubekids.com","youtube"],
  ["host-suffix","yt.be","youtube"],
  ["host-suffix","ytimg.com","youtube"],
  ["host-suffix","google.ad","google"],
  ["host-suffix","google.ae","google"],
  ["host-suffix","google.al","google"],
  ["host-suffix","google.am","google"],
  ["host-suffix","google.as","google"],
  ["host-suffix","google.at","google"],
  ["host-suffix","google.az","google"],
  ["host-suffix","google.ba","google"],
  ["host-suffix","google.be","google"],
  ["host-suffix","google.berlin","google"],
  ["host-suffix","google.bf","google"],
  ["host-suffix","google.bg","google"],
  ["host-suffix","google.bi","google"],
  ["host-suffix","google.bj","google"],
  ["host-suffix","google.bs","google"],
  ["host-suffix","google.bt","google"],
  ["host-suffix","google.by","google"],
  ["host-suffix","google.ca","google"],
  ["host-suffix","google.cat","google"],
  ["host-suffix","google.cd","google"],
  ["host-suffix","google.cf","google"],
  ["host-suffix","google.cg","google"],
  ["host-suffix","google.ch","google"],
  ["host-suffix","google.ci","google"],
  ["host-suffix","google.cl","google"],
  ["host-suffix","google.cm","google"],
  ["host-suffix","google.cn","google"],
  ["host-suffix","google.co.ao","google"],
  ["host-suffix","google.co.bw","google"],
  ["host-suffix","google.co.ck","google"],
  ["host-suffix","google.co.cr","google"],
  ["host-suffix","google.co.id","google"],
  ["host-suffix","google.co.il","google"],
  ["host-suffix","google.co.in","google"],
  ["host-suffix","google.co.jp","google"],
  ["host-suffix","google.co.ke","google"],
  ["host-suffix","google.co.kr","google"],
  ["host-suffix","google.co.ls","google"],
  ["host-suffix","google.co.ma","google"],
  ["host-suffix","google.co.mz","google"],
  ["host-suffix","google.co.nz","google"],
  ["host-suffix","google.co.th","google"],
  ["host-suffix","google.co.tz","google"],
  ["host-suffix","google.co.ug","google"],
  ["host-suffix","google.co.uk","google"],
  ["host-suffix","google.co.uz","google"],
  ["host-suffix","google.co.ve","google"],
  ["host-suffix","google.co.vi","google"],
  ["host-suffix","google.co.za","google"],
  ["host-suffix","google.co.zm","google"],
  ["host-suffix","google.co.zw","google"],
  ["host-suffix","google.com.af","google"],
  ["host-suffix","google.com.ag","google"],
  ["host-suffix","google.com.ai","google"],
  ["host-suffix","google.com.ar","google"],
  ["host-suffix","google.com.au","google"],
  ["host-suffix","google.com.bd","google"],
  ["host-suffix","google.com.bh","google"],
  ["host-suffix","google.com.bn","google"],
  ["host-suffix","google.com.bo","google"],
  ["host-suffix","google.com.br","google"],
  ["host-suffix","google.com.bz","google"],
  ["host-suffix","google.com.co","google"],
  ["host-suffix","google.com.cu","google"],
  ["host-suffix","google.com.cy","google"],
  ["host-suffix","google.com.do","google"],
  ["host-suffix","google.com.ec","google"],
  ["host-suffix","google.com.eg","google"],
  ["host-suffix","google.com.et","google"],
  ["host-suffix","google.com.fj","google"],
  ["host-suffix","google.com.gh","google"],
  ["host-suffix","google.com.gi","google"],
  ["host-suffix","google.com.gt","google"],
  ["host-suffix","google.com.hk","google"],
  ["host-suffix","google.com.jm","google"],
  ["host-suffix","google.com.kh","google"],
  ["host-suffix","google.com.kw","google"],
  ["host-suffix","google.com.lb","google"],
  ["host-suffix","google.com.ly","google"],
  ["host-suffix","google.com.mm","google"],
  ["host-suffix","google.com.mt","google"],
  ["host-suffix","google.com.mx","google"],
  ["host-suffix","google.com.my","google"],
  ["host-suffix","google.com.na","google"],
  ["host-suffix","google.com.ng","google"],
  ["host-suffix","google.com.ni","google"],
  ["host-suffix","google.com.np","google"],
  ["host-suffix","google.com.om","google"],
  ["host-suffix","google.com.pa","google"],
  ["host-suffix","google.com.pe","google"],
  ["host-suffix","google.com.pg","google"],
  ["host-suffix","google.com.ph","google"],
  ["host-suffix","google.com.pk","google"],
  ["host-suffix","google.com.pr","google"],
  ["host-suffix","google.com.py","google"],
  ["host-suffix","google.com.qa","google"],
  ["host-suffix","google.com.sa","google"],
  ["host-suffix","google.com.sb","google"],
  ["host-suffix","google.com.sg","google"],
  ["host-suffix","google.com.sl","google"],
  ["host-suffix","google.com.sv","google"],
  ["host-suffix","google.com.tj","google"],
  ["host-suffix","google.com.tr","google"],
  ["host-suffix","google.com.tw","google"],
  ["host-suffix","google.com.ua","google"],
  ["host-suffix","google.com.uy","google"],
  ["host-suffix","google.com.vc","google"],
  ["host-suffix","google.com.vn","google"],
  ["host-suffix","google.cv","google"],
  ["host-suffix","google.cz","google"],
  ["host-suffix","google.de","google"],
  ["host-suffix","google.dev","google"],
  ["host-suffix","google.dj","google"],
  ["host-suffix","google.dk","google"],
  ["host-suffix","google.dm","google"],
  ["host-suffix","google.dz","google"],
  ["host-suffix","google.ee","google"],
  ["host-suffix","google.es","google"],
  ["host-suffix","google.fi","google"],
  ["host-suffix","google.fm","google"],
  ["host-suffix","google.fr","google"],
  ["host-suffix","google.ga","google"],
  ["host-suffix","google.ge","google"],
  ["host-suffix","google.gg","google"],
  ["host-suffix","google.gl","google"],
  ["host-suffix","google.gm","google"],
  ["host-suffix","google.gr","google"],
  ["host-suffix","google.gy","google"],
  ["host-suffix","google.hn","google"],
  ["host-suffix","google.hr","google"],
  ["host-suffix","google.ht","google"],
  ["host-suffix","google.hu","google"],
  ["host-suffix","google.ie","google"],
  ["host-suffix","google.im","google"],
  ["host-suffix","google.iq","google"],
  ["host-suffix","google.is","google"],
  ["host-suffix","google.it","google"],
  ["host-suffix","google.je","google"],
  ["host-suffix","google.jo","google"],
  ["host-suffix","google.kg","google"],
  ["host-suffix","google.ki","google"],
  ["host-suffix","google.kz","google"],
  ["host-suffix","google.la","google"],
  ["host-suffix","google.li","google"],
  ["host-suffix","google.lk","google"],
  ["host-suffix","google.lt","google"],
  ["host-suffix","google.lu","google"],
  ["host-suffix","google.lv","google"],
  ["host-suffix","google.md","google"],
  ["host-suffix","google.me","google"],
  ["host-suffix","google.mg","google"],
  ["host-suffix","google.mk","google"],
  ["host-suffix","google.ml","google"],
  ["host-suffix","google.mn","google"],
  ["host-suffix","google.ms","google"],
  ["host-suffix","google.mu","google"],
  ["host-suffix","google.mv","google"],
  ["host-suffix","google.mw","google"],
  ["host-suffix","google.ne","google"],
  ["host-suffix","google.net","google"],
  ["host-suffix","google.nl","google"],
  ["host-suffix","google.no","google"],
  ["host-suffix","google.nr","google"],
  ["host-suffix","google.nu","google"],
  ["host-suffix","google.org","google"],
  ["host-suffix","google.pl","google"],
  ["host-suffix","google.pn","google"],
  ["host-suffix","google.ps","google"],
  ["host-suffix","google.pt","google"],
  ["host-suffix","google.ro","google"],
  ["host-suffix","google.rs","google"],
  ["host-suffix","google.ru","google"],
  ["host-suffix","google.rw","google"],
  ["host-suffix","google.sc","google"],
  ["host-suffix","google.se","google"],
  ["host-suffix","google.sh","google"],
  ["host-suffix","google.si","google"],
  ["host-suffix","google.sk","google"],
  ["host-suffix","google.sm","google"],
  ["host-suffix","google.sn","google"],
  ["host-suffix","google.so","google"],
  ["host-suffix","google.sr","google"],
  ["host-suffix","google.st","google"],
  ["host-suffix","google.td","google"],
  ["host-suffix","google.tg","google"],
  ["host-suffix","google.tl","google"],
  ["host-suffix","google.tm","google"],
  ["host-suffix","google.tn","google"],
  ["host-suffix","google.to","google"],
  ["host-suffix","google.tt","google"],
  ["host-suffix","google.ventures","google"],
  ["host-suffix","google.vg","google"],
  ["host-suffix","google.vu","google"],
  ["host-suffix","google.ws","google"],
  ["host-suffix","google.com","google"],
  ["host-suffix","g.co","google"],
  ["host-suffix","goo.gl","google"],
  ["host-suffix","c.gle","google"],
  ["host-suffix","googleapis.com","google"],
  ["host-suffix","googleapis.cn","google"],
  ["host-suffix","gstatic.com","google"],
  ["host-suffix","gstatic.cn","google"],
  ["host-suffix","googleusercontent.com","google"],
  ["host-suffix","ggpht.com","google"],
  ["host-suffix","1e100.net","google"],
  ["host-suffix","gvt0.com","google"],
  ["host-suffix","gvt1.com","google"],
  ["host-suffix","gvt2.com","google"],
  ["host-suffix","gvt3.com","google"],
  ["host","dl.google.com","google"],
  ["host","dl-ssl.google.com","google"],
  ["host-suffix","gmail.com","google"],
  ["host-suffix","googlemail.com","google"],
  ["host-suffix","withgoogle.com","google"],
  ["host-suffix","googleblog.com","google"],
  ["host-suffix","blogger.com","google"],
  ["host-suffix","blogspot.com","google"],
  ["host-suffix","spotify.com","spotify"],
  ["host-suffix","spoti.fi","spotify"],
  ["host-suffix","spotify.app.link","spotify"],
  ["host-suffix","spotilocal.com","spotify"],
  ["host-suffix","tospotify.com","spotify"],
  ["host-suffix","byspotify.com","spotify"],
  ["host-suffix","spotify-everywhere.com","spotify"],
  ["host-suffix","pscdn.co","spotify"],
  ["host-suffix","scdn.co","spotify"],
  ["host-suffix","spotifycdn.com","spotify"],
  ["host-suffix","spotifycdn.net","spotify"],
  ["host-suffix","spotify-com.akamaized.net","spotify"],
  ["host-suffix","audio-ak-spotify-com.akamaized.net","spotify"],
  ["host-suffix","heads4-ak-spotify-com.akamaized.net","spotify"],
  ["host","spotify.com.edgesuite.net","spotify"],
  ["host","spotify.map.fastly.net","spotify"],
  ["host","spotify.map.fastlylb.net","spotify"],
  ["host","cdn-spotify-experiments.conductrics.com","spotify"],
  ["host-suffix","spotifycharts.com","spotify"],
  ["host-suffix","spotifycodes.com","spotify"],
  ["host-suffix","spotify.design","spotify"],
  ["host-suffix","spotifyforbrands.com","spotify"],
  ["host-suffix","spotifynewsroom.jp","spotify"],
  ["host-suffix","steampowered.com","global"],
  ["host-suffix","steamcommunity.com","global"],
  ["host-suffix","steamstatic.com","global"],
  ["host","steamcommunity-a.akamaihd.net","global"],
  ["host-suffix","steam-chat.com","global"],
  ["host","apiintl.biliapi.net","bilibili"],
  ["host","upos-hz-mirrorakam.akamaized.net","bilibili"],
  ["host-suffix","acg.tv","bilibili"],
  ["host-suffix","acgvideo.com","bilibili"],
  ["host-suffix","b23.tv","bilibili"],
  ["host-suffix","bigfun.cn","bilibili"],
  ["host-suffix","bigfunapp.cn","bilibili"],
  ["host-suffix","biliapi.com","bilibili"],
  ["host-suffix","biliapi.net","bilibili"],
  ["host-suffix","bilibili.co","bilibili"],
  ["host-suffix","bilibili.com","bilibili"],
  ["host-suffix","bilibili.tv","bilibili"],
  ["host-suffix","biligame.com","bilibili"],
  ["host-suffix","biligame.net","bilibili"],
  ["host-suffix","biliintl.co","bilibili"],
  ["host-suffix","bilivideo.cn","bilibili"],
  ["host-suffix","bilivideo.com","bilibili"],
  ["host-suffix","hdslb.com","bilibili"],
  ["host-suffix","im9.com","bilibili"],
  ["host-suffix","smtcdns.net","bilibili"]
],
"dns":[
  ["*.cn","https://dns.alidns.com/dns-query"],
  ["qq.com","https://doh.pub/dns-query"],
  ["*.qq.com","https://doh.pub/dns-query"],
  ["tencent.com","https://doh.pub/dns-query"],
  ["*.tencent.com","https://doh.pub/dns-query"],
  ["tencentwm.com","https://doh.pub/dns-query"],
  ["*.tencentwm.com","https://doh.pub/dns-query"],
  ["myqcloud.com","https://doh.pub/dns-query"],
  ["*.myqcloud.com","https://doh.pub/dns-query"],
  ["weixin.com","https://doh.pub/dns-query"],
  ["*.weixin.com","https://doh.pub/dns-query"],
  ["alicdn.com","https://dns.alidns.com/dns-query"],
  ["*.alicdn.com","https://dns.alidns.com/dns-query"],
  ["aliyun.com","https://dns.alidns.com/dns-query"],
  ["*.aliyun.com","https://dns.alidns.com/dns-query"],
  ["aliyuncs.com","https://dns.alidns.com/dns-query"],
  ["*.aliyuncs.com","https://dns.alidns.com/dns-query"],
  ["taobao.com","https://dns.alidns.com/dns-query"],
  ["*.taobao.com","https://dns.alidns.com/dns-query"],
  ["tmall.com","https://dns.alidns.com/dns-query"],
  ["*.tmall.com","https://dns.alidns.com/dns-query"],
  ["alipay.com","https://dns.alidns.com/dns-query"],
  ["*.alipay.com","https://dns.alidns.com/dns-query"],
  ["alipayobjects.com","https://dns.alidns.com/dns-query"],
  ["*.alipayobjects.com","https://dns.alidns.com/dns-query"],
  ["amap.com","https://dns.alidns.com/dns-query"],
  ["*.amap.com","https://dns.alidns.com/dns-query"],
  ["autonavi.com","https://dns.alidns.com/dns-query"],
  ["*.autonavi.com","https://dns.alidns.com/dns-query"],
  ["umeng.com","https://dns.alidns.com/dns-query"],
  ["*.umeng.com","https://dns.alidns.com/dns-query"],
  ["jd.com","https://doh.pub/dns-query"],
  ["*.jd.com","https://doh.pub/dns-query"],
  ["360buyimg.com","https://doh.pub/dns-query"],
  ["*.360buyimg.com","https://doh.pub/dns-query"],
  ["bilibili.com","https://doh.pub/dns-query"],
  ["*.bilibili.com","https://doh.pub/dns-query"],
  ["hdslb.com","https://doh.pub/dns-query"],
  ["*.hdslb.com","https://doh.pub/dns-query"],
  ["163.com","https://doh.pub/dns-query"],
  ["*.163.com","https://doh.pub/dns-query"],
  ["netease.com","https://doh.pub/dns-query"],
  ["*.netease.com","https://doh.pub/dns-query"],
  ["baidu.com","https://dns.alidns.com/dns-query"],
  ["*.baidu.com","https://dns.alidns.com/dns-query"],
  ["bdstatic.com","https://dns.alidns.com/dns-query"],
  ["*.bdstatic.com","https://dns.alidns.com/dns-query"],
  ["bcebos.com","https://dns.alidns.com/dns-query"],
  ["*.bcebos.com","https://dns.alidns.com/dns-query"],
  ["bdimg.com","https://dns.alidns.com/dns-query"],
  ["*.bdimg.com","https://dns.alidns.com/dns-query"],
  ["baidupcs.com","https://dns.alidns.com/dns-query"],
  ["*.baidupcs.com","https://dns.alidns.com/dns-query"],
  ["meituan.net","https://doh.pub/dns-query"],
  ["*.meituan.net","https://doh.pub/dns-query"],
  ["meituan.com","https://doh.pub/dns-query"],
  ["*.meituan.com","https://doh.pub/dns-query"],
  ["dianping.com","https://doh.pub/dns-query"],
  ["*.dianping.com","https://doh.pub/dns-query"],
  ["sankuai.com","https://doh.pub/dns-query"],
  ["*.sankuai.com","https://doh.pub/dns-query"],
  ["mi.com","https://doh.pub/dns-query"],
  ["*.mi.com","https://doh.pub/dns-query"],
  ["xiaomiwear.com","https://doh.pub/dns-query"],
  ["*.xiaomiwear.com","https://doh.pub/dns-query"],
  ["xiaohongshu.com","https://doh.pub/dns-query"],
  ["*.xiaohongshu.com","https://doh.pub/dns-query"],
  ["xhscdn.com","https://doh.pub/dns-query"],
  ["*.xhscdn.com","https://doh.pub/dns-query"],
  ["douyin.com","https://doh.pub/dns-query"],
  ["*.douyin.com","https://doh.pub/dns-query"],
  ["douyinpic.com","https://doh.pub/dns-query"],
  ["*.douyinpic.com","https://doh.pub/dns-query"],
  ["zijieapi.com","https://doh.pub/dns-query"],
  ["*.zijieapi.com","https://doh.pub/dns-query"],
  ["volccdn.com","https://doh.pub/dns-query"],
  ["*.volccdn.com","https://doh.pub/dns-query"],
  ["pinduoduo.com","https://doh.pub/dns-query"],
  ["*.pinduoduo.com","https://doh.pub/dns-query"],
  ["douban.com","https://doh.pub/dns-query"],
  ["*.douban.com","https://doh.pub/dns-query"],
  ["doubanio.com","https://doh.pub/dns-query"],
  ["*.doubanio.com","https://doh.pub/dns-query"],
  ["cmbchina.com","https://doh.pub/dns-query"],
  ["*.cmbchina.com","https://doh.pub/dns-query"],
  ["95516.com","https://doh.pub/dns-query"],
  ["*.95516.com","https://doh.pub/dns-query"],
  ["ceair.com","https://doh.pub/dns-query"],
  ["*.ceair.com","https://doh.pub/dns-query"],
  ["huazhu.com","https://doh.pub/dns-query"],
  ["*.huazhu.com","https://doh.pub/dns-query"],
  ["qunar.com","https://doh.pub/dns-query"],
  ["*.qunar.com","https://doh.pub/dns-query"],
  ["qunarzz.com","https://doh.pub/dns-query"],
  ["*.qunarzz.com","https://doh.pub/dns-query"],
  ["xiaojukeji.com","https://doh.pub/dns-query"],
  ["*.xiaojukeji.com","https://doh.pub/dns-query"],
  ["umetrip.com","https://doh.pub/dns-query"],
  ["*.umetrip.com","https://doh.pub/dns-query"],
  ["manmanbuy.com","https://doh.pub/dns-query"],
  ["*.manmanbuy.com","https://doh.pub/dns-query"],
  ["eshimin.com","https://dns.alidns.com/dns-query"],
  ["*.eshimin.com","https://dns.alidns.com/dns-query"],
  ["sptcc.com","https://dns.alidns.com/dns-query"],
  ["*.sptcc.com","https://dns.alidns.com/dns-query"],
  ["icloud.com.cn","https://doh.pub/dns-query"],
  ["*.icloud.com.cn","https://doh.pub/dns-query"]
],
"defaultDns":["https://dns.google/dns-query","https://dns.quad9.net/dns-query"]
};
// END generated QX macOS rules

const QX_POLICY = {
  direct: "DIRECT", github: "🐙 GitHub", antigravity: "Antigravity",
  "ai-update": "AI 应用更新", openai: "🤖 OpenAI", claude: "🧠 Claude",
  gemini: "✨ Gemini", grok: "Grok", social: "💬 社交媒体",
  ads: "广告拦截", media: "📰 国际媒体", "apple-tv": "Apple TV",
  apple: "🍎 Apple", bing: "🔎 Bing", microsoft: "🪟 Microsoft",
  youtube: "▶️ YouTube", google: "🔎 Google", spotify: "🎵 Spotify",
  "bilibili-video": "BiliBili 视频", bilibili: "📺 BiliBili",
  global: "🚀 默认代理", homebrew: "Homebrew", us: "🇺🇸 美国", sg: "🇸🇬 新加坡",
};

const RULE_KIND = { host: "DOMAIN", "host-suffix": "DOMAIN-SUFFIX",
  "ip-cidr": "IP-CIDR", "ip6-cidr": "IP-CIDR6" };

const HEALTH_URL = "https://www.gstatic.com/generate_204";
const NODE_EXCLUDE =
  "(?i)(NeteaseMusic|网易云|免费|白嫖|官网|剩余|套餐|流量|到期|注册|重置|刷新|付费|网址|群|帐户|账户|Traffic|Expire|Expiry|Subscription)";

const REGION = {
  HK: "(?i)(🇭🇰|香港|Hong Kong|\\bHKG\\b|\\bHK\\b)",
  TW: "(?i)(🇹🇼|台湾|台灣|臺灣|台北|臺北|Taiwan|Taipei|\\bTPE\\b|\\bTW\\b)",
  JP: "(?i)(🇯🇵|日本|Japan|\\b(?:NRT|HND|KIX|JP)\\b)",
  SG: "(?i)(🇸🇬|新加坡|狮城|獅城|Singapore|\\bSIN\\b|\\bSG\\b)",
  KR: "(?i)(🇰🇷|韩国|韓國|首尔|首爾|Korea|Seoul|\\bKOR\\b|\\bKR\\b)",
  US: "(?i)(🇺🇸|美国|美國|United States|\\bUSA\\b|\\b(?:LAX|SJC|SFO|SEA|JFK|IAD|US)\\b)",
  GB: "(?i)(🇬🇧|英国|英國|United Kingdom|Britain|London|伦敦|倫敦|\\bUK\\b|\\bGB\\b)",
};

// Keep AI region qualification consistent with the individual region groups.
const AI_REGION =
  "(?i)(?:" +
  ["US", "GB", "JP", "SG", "TW"]
    .map((region) => REGION[region].replace(/^\(\?i\)/, ""))
    .join("|") +
  ")";

function urlTest(name, filter, extra = {}) {
  return Object.assign(
    {
      name,
      type: "url-test",
      "include-all": true,
      filter,
      "exclude-filter": NODE_EXCLUDE,
      "exclude-type": "Direct|Reject|Compatible",
      url: HEALTH_URL,
      interval: 300,
      lazy: true,
      tolerance: 80,
      timeout: 5000,
      "max-failed-times": 2,
      "expected-status": 204,
      "empty-fallback": "REJECT",
    },
    extra,
  );
}

function select(name, proxies, extra = {}) {
  return Object.assign(
    {
      name,
      type: "select",
      proxies,
      "empty-fallback": "REJECT",
    },
    extra,
  );
}

function customRuleProvider(file, bootstrapGroup) {
  return {
    type: "http",
    behavior: "classical",
    format: "yaml",
    path: `./ruleset/qxr-${file}.yaml`,
    url: `${RULE_BASE}/${file}.yaml`,
    interval: 86400,
    proxy: bootstrapGroup,
  };
}

function main(config) {
  if (!config || typeof config !== "object") return config;

  // Never shadow a subscription's PROXY group: it can back chained nodes.
  const originalGroups = Array.isArray(config["proxy-groups"])
    ? config["proxy-groups"]
    : [];
  const occupied = new Set([
    ...originalGroups.filter((g) => g && typeof g.name === "string").map((g) => g.name),
    ...(Array.isArray(config.proxies) ? config.proxies : [])
      .filter((node) => node && typeof node.name === "string").map((node) => node.name),
    ...Object.keys(config["proxy-providers"] || {}),
  ]);
  const bootstrapBase = "__QXR_BOOTSTRAP__";
  let bootstrapGroup = bootstrapBase;
  for (let n = 1; occupied.has(bootstrapGroup); n += 1) {
    bootstrapGroup = `__QXR_BOOTSTRAP_${n}__`;
  }

  // Core behavior. Do not set ports or TUN enable state here; Clash Party owns them.
  config.mode = "rule";
  config.ipv6 = false;
  config["unified-delay"] = true;
  config["tcp-concurrent"] = true;
  config.profile = Object.assign({}, config.profile || {}, {
    "store-selected": true,
    "store-fake-ip": true,
  });

  // Recommended Windows TUN parameters. The GUI may override these because
  // Clash Party applies its controlled/common settings after normal overrides.
  config.tun = Object.assign({}, config.tun || {}, {
    stack: "mixed",
    "dns-hijack": ["any:53", "tcp://any:53"],
    "auto-route": true,
    "auto-detect-interface": true,
    "strict-route": false,
  });

  // Sniff domain names from HTTP/TLS/QUIC while avoiding known Apple/LAN cases.
  config.sniffer = {
    enable: true,
    sniff: {
      HTTP: {
        ports: [80, "8080-8880"],
        "override-destination": true,
      },
      TLS: {
        ports: [443, 8443],
      },
      QUIC: {
        ports: [443, 8443],
      },
    },
    "skip-domain": ["Mijia Cloud", "+.push.apple.com"],
  };

  const domesticDns = [
    "https://dns.alidns.com/dns-query",
    "https://doh.pub/dns-query",
  ];
  const foreignDns = MACOS.defaultDns.map((url) => `${url}#${bootstrapGroup}`);

  // Baseline DNS. If Clash Party's DNS takeover/override is enabled, its
  // application-level DNS settings have higher priority than this section.
  config.dns = {
    enable: true,
    listen: "127.0.0.1:1053",
    ipv6: false,
    "cache-algorithm": "arc",
    "enhanced-mode": "fake-ip",
    "fake-ip-range": "198.18.0.1/16",
    "fake-ip-filter-mode": "rule",
    "fake-ip-filter": [
      "GEOSITE,private,real-ip",
      "DOMAIN-SUFFIX,lan,real-ip",
      "DOMAIN-SUFFIX,local,real-ip",
      "DOMAIN,time.windows.com,real-ip",
      "DOMAIN,time.nist.gov,real-ip",
      "DOMAIN,dns.msftncsi.com,real-ip",
      "DOMAIN,www.msftconnecttest.com,real-ip",
      "MATCH,fake-ip",
    ],
    "use-hosts": true,
    "use-system-hosts": true,
    "respect-rules": false,
    "default-nameserver": ["223.5.5.5", "119.29.29.29"],
    nameserver: foreignDns,
    "proxy-server-nameserver": domesticDns,
    "direct-nameserver": domesticDns,
    "direct-nameserver-follow-policy": true,
    "nameserver-policy": {
      "geosite:private": ["system"],
      ...Object.fromEntries(MACOS.dns.map(([domain, url]) =>
        [domain.startsWith("*.") ? "+." + domain.slice(2) : domain, [url]]
      )),

      "rule-set:qxr_openai": foreignDns,
      "rule-set:qxr_claude": foreignDns,
      "rule-set:qxr_gemini": foreignDns,
      "rule-set:qxr_media": foreignDns,

      "geosite:github": foreignDns,
      "geosite:youtube": foreignDns,
      "geosite:google": foreignDns,
      "geosite:telegram": foreignDns,
      "geosite:twitter": foreignDns,
      "geosite:reddit": foreignDns,
      "geosite:facebook": foreignDns,
      "geosite:discord": foreignDns,
      "geosite:spotify": foreignDns,
    },
  };

  // ASCII helper group for rule-provider and foreign DoH bootstrap.
  // Hidden from compatible dashboards.
  const groups = [
    select(bootstrapGroup, ["🚀 默认代理"], { hidden: true }),

    select("🚀 默认代理", [
      "⚡ 自动选择",
      "🇸🇬 新加坡",
      "🇯🇵 日本",
      "🇭🇰 香港",
      "🇹🇼 台湾",
      "🇰🇷 韩国",
      "🇺🇸 美国",
      "🇬🇧 英国",
      "🌐 全部节点",
      "DIRECT",
    ]),

    urlTest("⚡ 自动选择", ".*"),

    urlTest("🇭🇰 香港", REGION.HK),
    urlTest("🇹🇼 台湾", REGION.TW),
    urlTest("🇯🇵 日本", REGION.JP),
    urlTest("🇸🇬 新加坡", REGION.SG),
    urlTest("🇰🇷 韩国", REGION.KR),
    urlTest("🇺🇸 美国", REGION.US),
    urlTest("🇬🇧 英国", REGION.GB),

    {
      name: "🌐 全部节点",
      type: "select",
      "include-all": true,
      "exclude-filter": NODE_EXCLUDE,
      "exclude-type": "Direct|Reject|Compatible",
      "empty-fallback": "REJECT",
    },

    // Service-aware AI checks. This is stricter than a generic latency test,
    // but it is not equivalent to the QX ai-node-sifter's real-egress checks.
    urlTest("🤖 OpenAI 自动", AI_REGION, {
      url: "https://chatgpt.com/cdn-cgi/trace",
      interval: 600,
      tolerance: 100,
      "expected-status": 200,
    }),
    select("🤖 OpenAI", [
      "🤖 OpenAI 自动",
      "🇺🇸 美国",
      "🇬🇧 英国",
      "🇯🇵 日本",
      "🇸🇬 新加坡",
      "REJECT",
    ]),

    urlTest("🧠 Claude 自动", AI_REGION, {
      url: "https://claude.ai/cdn-cgi/trace",
      interval: 600,
      tolerance: 100,
      "expected-status": 200,
    }),
    select("🧠 Claude", [
      "🧠 Claude 自动",
      "🇺🇸 美国",
      "🇬🇧 英国",
      "🇯🇵 日本",
      "🇸🇬 新加坡",
      "REJECT",
    ]),

    urlTest("✨ Gemini 自动", AI_REGION, {
      url: "https://gemini.google.com/",
      interval: 600,
      tolerance: 100,
      "expected-status": "200-399",
    }),
    select("✨ Gemini", [
      "✨ Gemini 自动",
      "🇺🇸 美国",
      "🇯🇵 日本",
      "🇸🇬 新加坡",
      "🇬🇧 英国",
      "REJECT",
    ]),

    select("Antigravity", MACOS.antigravity.map((id) => ({
      tw: "🇹🇼 台湾", sg: "🇸🇬 新加坡", jp: "🇯🇵 日本", us: "🇺🇸 美国",
    })[id])),
    select("Grok", ["🇺🇸 美国", "🇸🇬 新加坡", "🇯🇵 日本", "🇹🇼 台湾", "🇬🇧 英国"]),
    select("AI 应用更新", ["🇸🇬 新加坡", "🇯🇵 日本", "🇺🇸 美国", "🇬🇧 英国", "DIRECT", "🚀 默认代理"]),
    select("Homebrew", ["DIRECT", "🇸🇬 新加坡", "🇺🇸 美国", "🚀 默认代理"]),
    select("Apple TV", ["🇺🇸 美国", "🇯🇵 日本", "🚀 默认代理", "DIRECT"]),
    select("BiliBili 视频", ["📺 BiliBili", "DIRECT", "🇭🇰 香港", "🇹🇼 台湾", "🇯🇵 日本", "🚀 默认代理"]),
    select("广告拦截", ["REJECT", "DIRECT", "🚀 默认代理"]),

    select("📰 国际媒体", [
      "🇸🇬 新加坡",
      "🇯🇵 日本",
      "🇬🇧 英国",
      "🇺🇸 美国",
      "🇭🇰 香港",
      "🇹🇼 台湾",
      "🚀 默认代理",
      "DIRECT",
    ]),
    select("💬 社交媒体", [
      "🇸🇬 新加坡",
      "🇺🇸 美国",
      "🇯🇵 日本",
      "🇭🇰 香港",
      "🚀 默认代理",
    ]),
    select("🐙 GitHub", [
      "🇸🇬 新加坡",
      "🇺🇸 美国",
      "🇯🇵 日本",
      "🇭🇰 香港",
      "🚀 默认代理",
      "DIRECT",
    ]),
    select("🔎 Bing", [
      "🇺🇸 美国",
      "🇬🇧 英国",
      "🇯🇵 日本",
      "🇸🇬 新加坡",
      "🚀 默认代理",
      "DIRECT",
    ]),
    select("🪟 Microsoft", [
      "DIRECT",
      "🚀 默认代理",
      "🇺🇸 美国",
      "🇬🇧 英国",
      "🇯🇵 日本",
      "🇸🇬 新加坡",
    ]),
    select("▶️ YouTube", [
      "🇯🇵 日本",
      "🇸🇬 新加坡",
      "🇺🇸 美国",
      "🇭🇰 香港",
      "🚀 默认代理",
    ]),
    select("🔎 Google", [
      "🇹🇼 台湾",
      "🚀 默认代理",
      "🇸🇬 新加坡",
      "🇯🇵 日本",
      "🇺🇸 美国",
      "🇭🇰 香港",
    ]),
    select("🎵 Spotify", [
      "DIRECT",
      "🚀 默认代理",
      "🇸🇬 新加坡",
      "🇺🇸 美国",
      "🇯🇵 日本",
      "🇭🇰 香港",
    ]),
    select("🍎 Apple", [
      "DIRECT",
      "🚀 默认代理",
      "🇭🇰 香港",
      "🇹🇼 台湾",
      "🇯🇵 日本",
      "🇺🇸 美国",
    ]),
    select("📺 BiliBili", [
      "DIRECT",
      "🚀 默认代理",
      "🇭🇰 香港",
      "🇹🇼 台湾",
    ]),
  ];

  // Unnamed or opaque airport nodes may not match any region regex. Keep
  // regular traffic working through the generic auto group instead of silently
  // choosing an empty regional group whose fallback is REJECT.
  for (const name of ["📰 国际媒体", "💬 社交媒体", "🐙 GitHub",
                      "🔎 Bing", "▶️ YouTube"]) {
    const group = groups.find((item) => item.name === name);
    const index = group.proxies.indexOf("🚀 默认代理");
    if (index > 0) {
      group.proxies.splice(index, 1);
      group.proxies.unshift("🚀 默认代理");
    }
  }

  // When AI country tokens are absent, fail closed by default. The user can
  // explicitly select all nodes after verifying the real exit and account
  // eligibility; generic HTTP 200 does not prove AI region unlock.
  for (const name of ["🤖 OpenAI", "🧠 Claude", "✨ Gemini"]) {
    const group = groups.find((item) => item.name === name);
    group.proxies.splice(group.proxies.indexOf("REJECT"), 0, "🌐 全部节点");
  }

  // Preserve all original subscription groups, including common group names
  // like "🚀 默认代理". Rename only our own colliding group names and
  // rewrite their internal references. This also protects proxy node names.
  const groupAliases = new Map();
  for (const group of groups) {
    const baseName = group.name;
    let candidate = baseName;
    if (occupied.has(candidate)) {
      candidate = `QXR · ${baseName}`;
      for (let n = 1; occupied.has(candidate); n += 1) {
        candidate = `QXR${n} · ${baseName}`;
      }
    }
    occupied.add(candidate);
    groupAliases.set(baseName, candidate);
  }
  for (const group of groups) {
    group.name = groupAliases.get(group.name);
    if (Array.isArray(group.proxies)) {
      group.proxies = group.proxies.map((name) => groupAliases.get(name) || name);
    }
  }

  // Preserve provider-defined groups that do not collide with our group names.
  // This keeps uncommon dialer-proxy / relay-style subscription dependencies intact.
  config["proxy-groups"] = groups.concat(originalGroups);

  // Airport rule provider names (including qxr_*) must not be overwritten.
  // Keep cache paths unique when namespacing a collision.
  const originalRuleProviders = config["rule-providers"] || {};
  const nextRuleProviders = Object.assign({}, originalRuleProviders);
  const providerAliases = new Map();
  for (const [originalName, file] of [
    ["qxr_openai", "openai"], ["qxr_claude", "claude"],
    ["qxr_gemini", "gemini"], ["qxr_media", "media"],
    ["qxr_direct_custom", "direct"],
  ]) {
    let candidate = originalName;
    for (let n = 1; Object.hasOwn(nextRuleProviders, candidate); n += 1) {
      candidate = `${originalName}_${n}`;
    }
    const provider = customRuleProvider(file, bootstrapGroup);
    if (candidate !== originalName) provider.path = `./ruleset/${candidate}.yaml`;
    nextRuleProviders[candidate] = provider;
    providerAliases.set(originalName, candidate);
  }
  config["rule-providers"] = nextRuleProviders;

  // DNS rule-set selectors must follow the resolved provider names.
  const namePolicy = config.dns["nameserver-policy"];
  for (const [oldName, newName] of providerAliases) {
    if (oldName === newName) continue;
    const oldKey = `rule-set:${oldName}`;
    if (Object.hasOwn(namePolicy, oldKey)) {
      namePolicy[`rule-set:${newName}`] = namePolicy[oldKey];
      delete namePolicy[oldKey];
    }
  }

  // Own the routing order so provider-supplied MATCH/GEOIP rules cannot
  // shadow service-specific policies.
  config.rules = [
    // LAN / private
    "IP-CIDR,127.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR,10.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR,172.16.0.0/12,DIRECT,no-resolve",
    "IP-CIDR,192.168.0.0/16,DIRECT,no-resolve",
    "IP-CIDR,100.64.0.0/10,DIRECT,no-resolve",
    "GEOSITE,private,DIRECT",

    // Portable QX rules precede Mihomo-specific compatibility catchalls.
    ...MACOS.routes.map(([kind, value, id]) =>
      kind === "ads"
        ? `GEOSITE,category-ads-all,${QX_POLICY[id]}`
        : `${RULE_KIND[kind]},${value},${QX_POLICY[id]}${kind.includes("cidr") ? ",no-resolve" : ""}`
    ),

    "RULE-SET,qxr_direct_custom,DIRECT",

    // AI must precede Google and other shared infrastructure.
    "RULE-SET,qxr_openai,🤖 OpenAI",
    "RULE-SET,qxr_claude,🧠 Claude",
    "RULE-SET,qxr_gemini,✨ Gemini",

    // Social / media.
    "GEOSITE,telegram,💬 社交媒体",
    "GEOIP,telegram,💬 社交媒体,no-resolve",
    "GEOSITE,twitter,💬 社交媒体",
    "GEOSITE,reddit,💬 社交媒体",
    "GEOSITE,facebook,💬 社交媒体",
    "GEOSITE,instagram,💬 社交媒体",
    "GEOSITE,discord,💬 社交媒体",
    "RULE-SET,qxr_media,📰 国际媒体",

    // Developer / platform services.
    "GEOSITE,github,🐙 GitHub",

    // Specific services before their parent platform rules.
    "GEOSITE,bing,🔎 Bing",
    "GEOSITE,microsoft,🪟 Microsoft",
    "GEOSITE,youtube,▶️ YouTube",
    "GEOSITE,google,🔎 Google",
    "GEOSITE,spotify,🎵 Spotify",
    "GEOSITE,bilibili,📺 BiliBili",
    "GEOSITE,apple,🍎 Apple",

    // WeChat is covered by direct_custom; mainland traffic stays direct.
    "GEOSITE,cn,DIRECT",
    "GEOIP,CN,DIRECT,no-resolve",

    "MATCH,🚀 默认代理",
  ];

  // Map generated rules to QxRuleSet's resolved group/provider names.
  // Source subscription groups and nodes keep their original identities.
  config.rules = config.rules.map((rule) => {
    const fields = rule.split(",");
    if (fields[0] === "RULE-SET") {
      fields[1] = providerAliases.get(fields[1]) || fields[1];
    }
    const policyIndex = fields[0] === "MATCH" ? 1 : 2;
    if (fields[policyIndex]) {
      fields[policyIndex] = groupAliases.get(fields[policyIndex]) || fields[policyIndex];
    }
    return fields.join(",");
  });

  return config;
}
