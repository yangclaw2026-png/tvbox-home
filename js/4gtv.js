// 台湾4GTV官方直播(drpy) — 播放地址由服务器端每小时预解析,这里只做一次GET
// 分组/频道数据全部挂在rule对象上,不依赖脚本顶层作用域
var CH4GTV=[
    {id:'31|litv-ftv13',    name:'民视新闻台',   group:'新闻'},
    {id:'462|4gtv-live157', name:'半岛国际新闻', group:'新闻'},
    {id:'iNEWS',            name:'三立新闻iNEWS', group:'新闻'},
    {id:'3|4gtv-4gtv002',   name:'民视',        group:'民视系列'},
    {id:'2|4gtv-4gtv001',   name:'民视台湾台',   group:'民视系列'},
    {id:'1|4gtv-4gtv003',   name:'民视第一台',   group:'民视系列'},
    {id:'16|4gtv-4gtv004',  name:'民视综艺台',   group:'民视系列'},
    {id:'61|litv-ftv07',    name:'民视旅游台',   group:'民视系列'},
    {id:'24|litv-ftv09',    name:'民视影剧台',   group:'民视系列'},
    {id:'476|fast-live199', name:'TVBS综艺台',  group:'TVBS系列'},
    {id:'477|fast-live200', name:'TVBS台剧台',  group:'TVBS系列'}
];
var rule={
    title:'台湾4GTV',
    host:'https://api2.4gtv.tv',
    url:'fyclass',
    searchUrl:'',
    searchable:1,
    quickSearch:0,
    filterable:0,
    headers:{'User-Agent':'Dalvik/2.1.0 (Linux; U; Android 13; Android TV Build/TP1A.220624.014)'},
    class_name:'全部频道&新闻&民视系列&TVBS系列',
    class_url:'__all__&新闻&民视系列&TVBS系列',
    play_parse:true,
    play_json:[{re:'*', json:{jx:0, parse:0}}],
    limit:20,
    double:false,
    chs: CH4GTV,
    listVods: function(cate,key){
        var all=(cate==='__all__');
        var out=[];
        for(var i=0;i<CH4GTV.length;i++){
            var c=CH4GTV[i];
            if(!all && cate && c.group!==cate) continue;
            if(key && c.name.indexOf(key)<0) continue;
            out.push({vod_id:c.id, vod_name:c.name, vod_pic:'', vod_remarks:c.group});
        }
        return out;
    },
    chById: function(id){
        for(var i=0;i<CH4GTV.length;i++){ if(CH4GTV[i].id===id) return CH4GTV[i]; }
        return null;
    },
    urlDay: function(){
        var d=new Date();
        return ''+d.getUTCFullYear()+(d.getUTCMonth()+1<10?'0':'')+(d.getUTCMonth()+1)+(d.getUTCDate()<10?'0':'')+d.getUTCDate();
    },
    推荐:`js:
        VODS = rule.listVods('__all__','');
    `,
    一级:`js:
        VODS = rule.listVods(MY_CATE,'');
    `,
    二级:`js:
        var c = rule.chById(input);
        var id = c ? c.id : input;
        VOD = {
            vod_id: input,
            vod_name: c ? c.name : '台湾直播',
            vod_pic: '',
            type_name: '直播',
            vod_remarks: '台湾4GTV官方直播',
            vod_content: '三条线路任选:哪条流畅用哪条',
            vod_play_from: '4GTV',
            vod_play_url: 'HiNet线$' + id + '|hinet#mozai线$' + id + '|mozai#国际线$' + id + '|mt'
        };
    `,
    搜索:`js:
        VODS = rule.listVods('__all__',KEY);
    `,
    lazy:`js:
        if(input==='iNEWS'){
            input={jx:0,parse:0,url:'http://live.yiwo.uk:50002/index.m3u8?pid=iNEWS&sd=1080&proxy=true&token=yiwo'};
        }else{
            var parts=input.split('|');
            var line=parts[2]||'hinet';
            var resp=request('https://testingcf.jsdelivr.net/gh/yangclaw2026-png/tvbox-home@tokens/live/4gtv_urls_v2_'+rule.urlDay()+'.json');
            var j=JSON.parse(resp);
            var v=j[parts[1]];
            var u='';
            if(v&&typeof v==='object'){ u=v[line]||v['hinet']||''; }
            else if(v){ u=v; }
            input={jx:0,parse:0,url:u};
        }
    `
};
