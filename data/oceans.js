/* 公开海洋参数数据（基于 NOAA / World Ocean Atlas / IOC 公开资料整理）
 * 数值为各海区表层至深层的代表性平均值，仅用于科普展示。
 */
window.OCEAN_DATA = {
  regions: [
    { name: '太平洋', nameEn: 'Pacific Ocean', type: 'ocean', center: [0, -150], avgDepth: 4280, maxDepth: 10935,
      salinity: 34.6, density: 1.0253, area: 168.7, color: '#0a5f9e', desc: '世界最大、最深的大洋，平均盐度约 34.6‰，拥有地球最深点马里亚纳海沟。' },
    { name: '大西洋', nameEn: 'Atlantic Ocean', type: 'ocean', center: [0, -25], avgDepth: 3646, maxDepth: 8376,
      salinity: 35.0, density: 1.0257, area: 85.1, color: '#0d6ba8', desc: '第二大洋，北大西洋深层水驱动全球温盐环流（大洋传送带）。' },
    { name: '印度洋', nameEn: 'Indian Ocean', type: 'ocean', center: [-20, 75], avgDepth: 3741, maxDepth: 7725,
      salinity: 34.8, density: 1.0255, area: 70.6, color: '#0b6090', desc: '唯一由季风主导的大洋，暖池区海表温度可达 30°C 以上。' },
    { name: '北冰洋', nameEn: 'Arctic Ocean', type: 'ocean', center: [80, 0], avgDepth: 1038, maxDepth: 5608,
      salinity: 32.0, density: 1.0240, area: 14.1, color: '#5db3d6', desc: '最小最浅的大洋，海冰淡化使盐度仅约 32‰，受气候变化显著影响。' },
    { name: '南大洋', nameEn: 'Southern Ocean', type: 'ocean', center: [-60, 0], avgDepth: 4000, maxDepth: 7235,
      salinity: 34.5, density: 1.0260, area: 20.3, color: '#0a4f8a', desc: '环绕南极洲，强劲的南极绕极流连通三大洋，是深层水形成区。' },
    { name: '波罗的海', nameEn: 'Baltic Sea', type: 'sea', center: [58, 20], avgDepth: 55, maxDepth: 459,
      salinity: 8.0, density: 1.0065, area: 0.38, color: '#2b8fbd', desc: '世界最大半咸水水体，河流冲淡使盐度仅 7–10‰。' },
    { name: '地中海', nameEn: 'Mediterranean Sea', type: 'sea', center: [35, 18], avgDepth: 1500, maxDepth: 5267,
      salinity: 38.0, density: 1.0278, area: 2.5, color: '#0c6fa5', desc: '蒸发强烈，盐度高达 38‰，形成高盐地中海溢出流进入大西洋。' },
    { name: '红海', nameEn: 'Red Sea', type: 'sea', center: [20, 38], avgDepth: 558, maxDepth: 3040,
      salinity: 40.0, density: 1.0285, area: 0.44, color: '#a83c2a', desc: '世界最咸海域之一，盐度约 40‰，高温高蒸发且无大河流入。' },
    { name: '黑海', nameEn: 'Black Sea', type: 'sea', center: [44, 34], avgDepth: 1240, maxDepth: 2212,
      salinity: 18.0, density: 1.0140, area: 0.44, color: '#1c6e8c', desc: '上层淡化、下层缺氧，是世界最大的缺氧水体之一。' },
    { name: '阿拉伯海', nameEn: 'Arabian Sea', type: 'sea', center: [15, 65], avgDepth: 2734, maxDepth: 5800,
      salinity: 36.0, density: 1.0263, area: 3.9, color: '#0b6a96', desc: '受季风影响显著，夏季上升流带来大量营养盐。' },
    { name: '南海', nameEn: 'South China Sea', type: 'sea', center: [15, 115], avgDepth: 1212, maxDepth: 5016,
      salinity: 33.0, density: 1.0240, area: 3.5, color: '#0c78a0', desc: '西太平洋最大边缘海，拥有丰富珊瑚礁与深水海盆。' },
    { name: '加勒比海', nameEn: 'Caribbean Sea', type: 'sea', center: [15, -75], avgDepth: 2200, maxDepth: 7686,
      salinity: 35.5, density: 1.0260, area: 2.8, color: '#0d7bb0', desc: '热带珊瑚礁生态系统高度集中，开曼海沟深逾 7000 米。' },
    { name: '白令海', nameEn: 'Bering Sea', type: 'sea', center: [58, -175], avgDepth: 1491, maxDepth: 4420,
      salinity: 32.5, density: 1.0245, area: 2.3, color: '#0d6a96', desc: '北太平洋边缘海，冰间湖与上升流支撑庞大商业渔业。' },
    { name: '鄂霍次克海', nameEn: 'Sea of Okhotsk', type: 'sea', center: [52, 150], avgDepth: 859, maxDepth: 3656,
      salinity: 32.8, density: 1.0248, area: 1.6, color: '#0f70a0', desc: '北半球最低纬度季节性海冰区，冬季产冷致密水。' },
    { name: '地中海（爱琴海）', nameEn: 'Aegean Sea', type: 'sea', center: [37, 25], avgDepth: 570, maxDepth: 2500,
      salinity: 38.5, density: 1.0280, area: 0.21, color: '#0d7aa8', desc: '地中海东部多岛海域，盐度与温度较高。' }
  ],
  features: [
    { name: '马里亚纳海沟', nameEn: 'Mariana Trench', type: 'trench', lat: 11.3, lng: 142.2, depth: 10935, desc: '地球最深点（挑战者深渊），水深约 10,935 m。' },
    { name: '波多黎各海沟', nameEn: 'Puerto Rico Trench', type: 'trench', lat: 19.6, lng: -66.7, depth: 8376, desc: '大西洋最深处，深约 8,376 m。' },
    { name: '爪哇海沟', nameEn: 'Java Trench', type: 'trench', lat: -10.5, lng: 109.5, depth: 7725, desc: '印度洋最深处，深约 7,725 m。' },
    { name: '千岛-堪察加海沟', nameEn: 'Kuril–Kamchatka Trench', type: 'trench', lat: 45, lng: 154, depth: 10542, desc: '西北太平洋俯冲带，最深约 10,542 m。' },
    { name: '菲律宾海沟', nameEn: 'Philippine Trench', type: 'trench', lat: 7.5, lng: 127, depth: 10540, desc: '菲律宾板块俯冲边界，深约 10,540 m。' },
    { name: '汤加海沟', nameEn: 'Tonga Trench', type: 'trench', lat: -22, lng: -173, depth: 10882, desc: '南半球最深海沟，深约 10,882 m。' },
    { name: '中大西洋海岭', nameEn: 'Mid-Atlantic Ridge', type: 'ridge', lat: 0, lng: -28, depth: 2500, desc: '贯穿大西洋的大洋中脊，板块张裂中心。' },
    { name: '东太平洋海隆', nameEn: 'East Pacific Rise', type: 'ridge', lat: -15, lng: -115, depth: 2600, desc: '扩张速率最快的洋中脊之一。' },
    { name: '大堡礁', nameEn: 'Great Barrier Reef', type: 'reef', lat: -18, lng: 147, depth: 35, desc: '世界最大珊瑚礁系统，绵延约 2,300 km。' },
    { name: '厄尔尼诺暖池', nameEn: 'Western Pacific Warm Pool', type: 'feature', lat: 0, lng: 150, depth: 0, desc: '全球海表温度最高的开放海域，>30°C。' },
    { name: '莫洛伊深渊', nameEn: 'Molloy Deep', type: 'trench', lat: 79, lng: 3, depth: 5608, desc: '北极最深点，位于弗拉姆海峡。' },
    { name: '南桑威奇海沟', nameEn: 'South Sandwich Trench', type: 'trench', lat: -55, lng: -26, depth: 8266, desc: '南大西洋最深海沟，深约 8,266 m。' }
  ],
  zones: [
    { name: '透光层', nameEn: 'Epipelagic', depth: '0–200 m', color: '#39b5ff', desc: '阳光充足，光合作用活跃，多数海洋生物集中于此。' },
    { name: '弱光层', nameEn: 'Mesopelagic', depth: '200–1,000 m', color: '#1d7fd8', desc: '微光带，垂直迁移生物丰富，生物发光普遍。' },
    { name: '深海层', nameEn: 'Bathypelagic', depth: '1,000–4,000 m', color: '#0f4e91', desc: '完全黑暗，低温高压，依赖海雪提供食物。' },
    { name: '深渊层', nameEn: 'Abyssopelagic', depth: '4,000–6,000 m', color: '#0a3263', desc: '深渊带，压力极大，物种高度特化。' },
    { name: '超深渊层', nameEn: 'Hadal', depth: '6,000–11,000 m', color: '#051a36', desc: '海沟带，含地球上最深的生态系统。' }
  ]
};
