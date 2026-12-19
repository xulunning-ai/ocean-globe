/* 表层洋流与温盐环流数据（基于 NOAA / 公开海洋学教材整理，路径为示意航线）
 * points 为 [lat, lng]，按实际流向排列；speed 为典型流速 m/s（约值）
 */
window.CURRENTS = [
  // ===== 太平洋 =====
  { id:'kuroshio', name:'黑潮（日本暖流）', nameEn:'Kuroshio Current', type:'warm', speed:1.5, region:'西北太平洋',
    desc:'世界第二强大洋流，将热带暖水沿日本东岸输送至高纬，对日本气候与渔业影响深远。',
    points:[[14,122],[20,124],[25,126],[30,130],[34,138],[36,142],[38,150],[40,160],[41,172]] },
  { id:'np-current', name:'北太平洋暖流', nameEn:'North Pacific Current', type:'warm', speed:0.3, region:'北太平洋',
    desc:'黑潮延伸体横跨北太平洋，将暖水输往北美西岸，是北太平洋副热带环流的东分支。',
    points:[[41,172],[42,-178],[42,-165],[41,-150],[40,-138],[42,-128]] },
  { id:'n-pac-eq', name:'北赤道暖流（太平洋）', nameEn:'North Equatorial Current', type:'warm', speed:0.4, region:'热带太平洋',
    desc:'在东北信风驱动下自东向西横渡太平洋，是黑潮的水源之一。',
    points:[[12,-110],[11,-130],[11,-150],[12,-170],[13,175],[13,155],[13,140],[14,128]] },
  { id:'eq-counter', name:'北赤道逆流', nameEn:'Equatorial Countercurrent', type:'warm', speed:0.5, region:'赤道太平洋',
    desc:'位于南北赤道暖流之间自西向东流动，与厄尔尼诺现象的发展密切相关。',
    points:[[5,135],[5,155],[5,175],[5,-165],[5,-145],[5,-125],[6,-105]] },
  { id:'s-pac-eq', name:'南赤道暖流（太平洋）', nameEn:'South Equatorial Current', type:'warm', speed:0.5, region:'南热带太平洋',
    desc:'东南信风驱动自东向西流动，为东澳大利亚暖流提供水源。',
    points:[[-8,-95],[-9,-115],[-10,-135],[-10,-155],[-11,-175],[-12,165],[-13,148],[-15,142]] },
  { id:'eac', name:'东澳大利亚暖流', nameEn:'East Australian Current', type:'warm', speed:0.9, region:'西南太平洋',
    desc:'沿澳大利亚东岸南下，《海底总动员》中马林搭乘的洋流，对珊瑚海生态至关重要。',
    points:[[-15,150],[-20,155],[-25,157],[-30,156],[-35,154],[-40,152],[-43,150]] },
  { id:'california', name:'加利福尼亚寒流', nameEn:'California Current', type:'cold', speed:0.25, region:'东北太平洋',
    desc:'沿北美西岸南下的寒流，驱动上升流带来丰富营养盐，支撑高产渔业。',
    points:[[46,-130],[40,-128],[34,-124],[28,-120],[22,-116],[16,-108]] },
  { id:'peru', name:'秘鲁寒流（洪堡寒流）', nameEn:'Peru (Humboldt) Current', type:'cold', speed:0.3, region:'东南太平洋',
    desc:'世界最强上升流系统之一，寒流使赤道附近出现冷水舌，厄尔尼诺时该流减弱。',
    points:[[-45,-74],[-38,-74],[-30,-73],[-22,-72],[-14,-78],[-6,-82],[0,-88],[2,-92]] },
  { id:'oyashio', name:'亲潮（千岛寒流）', nameEn:'Oyashio Current', type:'cold', speed:0.3, region:'西北太平洋',
    desc:'自白令海南下的低温低盐寒流，与黑潮交汇形成北海道渔场。',
    points:[[58,168],[52,162],[46,156],[42,150],[39,145],[37,143]] },
  { id:'alaska', name:'阿拉斯加暖流', nameEn:'Alaska Current', type:'warm', speed:0.3, region:'北太平洋',
    desc:'北太平洋暖流北转分支，使阿拉斯加南部沿海气候温和。',
    points:[[44,-150],[50,-152],[55,-156],[58,-162],[58,-170]] },

  // ===== 大西洋 =====
  { id:'gulf', name:'墨西哥湾流', nameEn:'Gulf Stream', type:'warm', speed:2.0, region:'西北大西洋',
    desc:'世界最强表层洋流，流速可达 2 m/s，将热带暖水输往北大西洋，深刻影响欧美气候。',
    points:[[24,-81],[28,-80],[32,-77],[36,-73],[40,-64],[44,-53],[48,-42],[51,-32]] },
  { id:'nad', name:'北大西洋暖流', nameEn:'North Atlantic Drift', type:'warm', speed:0.3, region:'北大西洋',
    desc:'湾流延续，使西欧冬季远比同纬度地区温暖，是温盐环流的表层组成部分。',
    points:[[51,-32],[54,-24],[58,-16],[62,-8],[66,0]] },
  { id:'canary', name:'加那利寒流', nameEn:'Canary Current', type:'cold', speed:0.2, region:'东北大西洋',
    desc:'沿非洲西北岸南下的寒流，沿岸上升流形成世界著名渔场，并使撒哈拉海岸干燥。',
    points:[[42,-14],[36,-16],[30,-18],[24,-20],[18,-22],[12,-24]] },
  { id:'n-atl-eq', name:'北赤道暖流（大西洋）', nameEn:'N. Equatorial Current (Atlantic)', type:'warm', speed:0.4, region:'热带大西洋',
    desc:'信风驱动自非洲向加勒比海流动，是湾流系统的重要水源。',
    points:[[12,-24],[12,-32],[13,-42],[14,-52],[16,-60],[18,-66]] },
  { id:'brazil', name:'巴西暖流', nameEn:'Brazil Current', type:'warm', speed:0.4, region:'西南大西洋',
    desc:'沿巴西东岸南下的暖流，在南大西洋副热带环流中输送暖水。',
    points:[[-6,-34],[-12,-37],[-18,-38],[-24,-42],[-30,-47],[-36,-52]] },
  { id:'benguela', name:'本格拉寒流', nameEn:'Benguela Current', type:'cold', speed:0.25, region:'东南大西洋',
    desc:'沿非洲西南岸北上，强上升流带来极高生物生产力，形成纳米布沙漠沿海雾带。',
    points:[[-36,16],[-30,14],[-24,12],[-18,11],[-12,12],[-6,10]] },
  { id:'s-atl-eq', name:'南赤道暖流（大西洋）', nameEn:'S. Equatorial Current (Atlantic)', type:'warm', speed:0.4, region:'南热带大西洋',
    desc:'自非洲西岸向西横渡南大西洋，为巴西暖流提供水源。',
    points:[[-4,8],[-6,-4],[-8,-16],[-10,-26],[-11,-33]] },
  { id:'labrador', name:'拉布拉多寒流', nameEn:'Labrador Current', type:'cold', speed:0.3, region:'西北大西洋',
    desc:'自北冰洋沿拉布拉多海岸南下，常携带冰山，与湾流交汇处多雾。',
    points:[[64,-58],[58,-58],[52,-55],[46,-52],[41,-56]] },

  // ===== 印度洋 =====
  { id:'agulhas', name:'厄加勒斯暖流', nameEn:'Agulhas Current', type:'warm', speed:1.2, region:'西南印度洋',
    desc:'沿非洲东南岸高速南下，部分水体绕好望角进入大西洋，连接印度洋与温盐环流。',
    points:[[-10,44],[-16,42],[-22,39],[-28,35],[-34,29],[-38,24],[-40,18]] },
  { id:'s-ind-eq', name:'南赤道暖流（印度洋）', nameEn:'S. Equatorial Current (Indian)', type:'warm', speed:0.4, region:'南热带印度洋',
    desc:'横渡印度洋自东向西，为厄加勒斯暖流与索马里流提供水源。',
    points:[[-12,100],[-12,85],[-12,70],[-13,58],[-14,48]] },
  { id:'w-aus', name:'西澳大利亚寒流', nameEn:'West Australian Current', type:'cold', speed:0.2, region:'东印度洋',
    desc:'沿澳大利亚西岸北上的较弱寒流，对西海岸气候有降温减湿作用。',
    points:[[-38,102],[-32,104],[-26,106],[-20,108],[-14,112]] },
  { id:'somali', name:'索马里季风洋流', nameEn:'Somali Current', type:'warm', speed:1.0, region:'北印度洋',
    desc:'随季风转向：夏季西南季风时向东北流并形成强上升流，冬季反向，是季节反转洋流的典型。',
    points:[[-2,44],[2,48],[6,53],[10,57],[14,60]] },

  // ===== 南冰洋 =====
  { id:'acc', name:'南极绕极流（西风漂流）', nameEn:'Antarctic Circumpolar Current', type:'cold', speed:0.4, region:'南冰洋',
    desc:'唯一环绕全球的大洋流，流量约 1.3 亿 m³/s，连通三大洋并调节全球热量与碳循环。',
    points:[[-52,-68],[-56,-45],[-55,-25],[-52,-5],[-53,15],[-55,35],[-54,55],[-52,75],[-53,95],[-55,115],[-54,135],[-52,155],[-53,175],[-55,-165],[-54,-145],[-52,-125],[-53,-105],[-55,-85],[-52,-68]] }
];

/* 温盐环流（大洋传送带 / AMOC 全球形态）
 * 由温度与盐度差异驱动的全球深层环流：北大西洋高盐冷水下沉 → 深层南流 → 绕南极 → 进入印度洋/太平洋上升 → 表层回流。
 */
window.CONVEYOR = {
  branches: [
    { id:'conv-surface', name:'表层暖水回流', nameEn:'Surface Return Flow', type:'surface', depth:'0–1,000 m',
      desc:'表层暖水自太平洋经印尼贯穿流进入印度洋，绕好望角进入大西洋后一路北上，将热量输往北大西洋高纬海区。',
      points:[[35,150],[20,145],[8,135],[2,125],[-2,112],[-6,100],[-10,85],[-14,68],[-18,52],[-26,42],[-34,32],[-38,20],[-32,12],[-20,6],[-8,-2],[4,-14],[16,-28],[26,-44],[34,-58],[42,-50],[50,-38],[58,-24],[64,-10],[68,-2]] },
    { id:'conv-nadw', name:'北大西洋深层水（NADW）', nameEn:'North Atlantic Deep Water', type:'deep', depth:'1,500–4,000 m',
      desc:'北大西洋高纬海区海水冷却增密下沉，形成北大西洋深层水，沿大西洋深处向南流动，是传送带的“发动机”。',
      points:[[68,-2],[64,-10],[58,-20],[50,-28],[42,-32],[32,-36],[22,-38],[12,-40],[2,-40],[-8,-38],[-18,-34],[-28,-30],[-38,-26],[-48,-24],[-55,-25]] },
    { id:'conv-southern', name:'南极绕极深层流', nameEn:'Deep Southern Connection', type:'deep', depth:'3,000–4,500 m',
      desc:'深层水在南极海域与南极底层水（AABW）混合，随绕极深层流向东输运，分配至印度洋与太平洋。',
      points:[[-55,-25],[-58,-5],[-58,15],[-58,35],[-58,55],[-58,75],[-58,95],[-58,115],[-58,135],[-58,155],[-58,175],[-58,-165],[-58,-145],[-56,-125],[-54,-105],[-52,-85],[-50,-60],[-55,-25]] },
    { id:'conv-indian', name:'印度洋深层上升流', nameEn:'Indian Ocean Upwelling', type:'deep', depth:'2,000–3,500 m',
      desc:'部分深层水向北进入印度洋，在风驱与混合作用下缓慢上升，重新加入表层环流。',
      points:[[-58,75],[-50,76],[-42,78],[-34,80],[-26,80],[-18,78]] },
    { id:'conv-pacific', name:'太平洋深层上升流', nameEn:'Pacific Ocean Upwelling', type:'deep', depth:'2,000–3,500 m',
      desc:'其余深层水进入太平洋并向北输运，在北太平洋缓慢上升，完成全球传送带的闭环。',
      points:[[-58,155],[-50,158],[-42,160],[-34,163],[-26,166],[-18,168],[-8,170],[2,172],[12,170],[24,166],[34,160]] }
  ],
  nodes: [
    { id:'nadw-node', name:'北大西洋深层水形成区', nameEn:'NADW Formation', lat:66, lng:-5, kind:'sink',
      desc:'格陵兰—冰岛—挪威海：海水冷却+结冰析盐使密度增大而下沉，驱动全球温盐环流。' },
    { id:'aabw-node', name:'南极底层水形成区（威德尔海）', nameEn:'AABW Formation', lat:-72, lng:-35, kind:'sink',
      desc:'威德尔海冰架下形成的极冷高盐底层水，是全球最深、最冷的水团。' },
    { id:'up-indian', name:'印度洋上升流区', nameEn:'Indian Upwelling', lat:-18, lng:78, kind:'rise',
      desc:'深层水在此缓慢上升，将营养物质带回表层。' },
    { id:'up-pacific', name:'北太平洋上升流区', nameEn:'Pacific Upwelling', lat:34, lng:160, kind:'rise',
      desc:'传送带的深层水终点之一，上升后重新进入表层回流。' }
  ]
};
