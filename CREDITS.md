# 雪线 · 素材署名与许可

## 赛车与速度

采用 [Nick Broad 的 Golf R32](https://sketchfab.com/3d-models/golf-r32-8171332b39be45e896a7fdf3c3e66354) 车身，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 许可使用。调整坐标和尺寸，分离车轮、裁出车头，重新制作涂装、反光和灯效。以通用赛车驾驶舱为基础，加入防滚架、遮阳带、后视镜、机械双表和实时数字仪表。红牛主题涂装使用 [品牌官网标志](https://www.redbull.com/v3/resources/images/client/header/redbullcom-logo_double-with-text.svg) 的图形和字标。此为非官方游戏演示，未取得品牌背书或商用授权。

五挡与 201 km/h 的齿比上限参考 [Toyota Gazoo Racing 公布的 2026 GR Yaris Rally1 技术规格](https://toyotagazooracing.com/wrc/cars/2026/)。车身选用高尔夫，动力与转速均为游戏设定。五挡自动换挡保留转速、挡位、换挡灯和发动机声音联动。引擎声仍使用 Ford Focus RS WRC 实录。开启辅助时车辆会跟弯、入弯减速和回正，手刹采用简化后轮锁止和侧滑模型，车辆限制在道路两侧边界内。

## 图里尼山口 · 蒙特卡洛 SS15 / SS17

按 [2026 年蒙特卡洛拉力赛观赛指南](https://acm.mc/wp-content/uploads/2025/05/RAMC-2026-Infos-Spectateurs-FR_GB.pdf#page=8) 和[赛事地图说明](https://acm.mc/en/archives-wrc/rallye-automobile-monte-carlo-2/spectators-area/maps/)制作 La Bollène-Vésubie → Col de Turini → Moulinet 全程 23.45 公里。以山口观赛区 11.92–12.00 公里的位置校准里程。两端计时线位置由此推算，起点约为 43.99071° N, 7.33217° E，终点约为 43.94236° N, 7.41411° E。

路线以 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright) 提供的 M70 和 D2566 道路中心线为基础，使用三次样条插值、平滑并以两米间距采样。山口路口有一段按端点连接。高程来自 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) 的 12 张 Terrarium 瓦片，平滑坡度后用于驾驶。Europe terrain data produced using Copernicus data and information funded by the European Union - EU-DEM layers. 雪量、路面、护栏和山地植被为模拟场景。计时拱门及分段点为游戏设置。

游戏信息页的路线下载包含 turini，按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。ways 为道路编号，origin 为投影原点经纬度。line 每四项记录东距、北距、连续航向角和海拔，距离用米，航向从正北顺时针计算，单位为弧度。

## 博特 · Bot

2017 年 10 月 6 日，西班牙加泰罗尼亚黄金海岸拉力赛（53 RallyRACC Catalunya–Costa Daurada）[官方赛程](https://www.rallyracc.com/2017/en/itinerario.html)列出 SS2 和 SS5 两遍 Bot 砂石赛段，全长 6.50 公里。根据[官方第一赛日地图](https://www.rallyracc.com/2017/descargas/etapa1.pdf)及[车迷指南](https://www.rallyracc.com/2017/en/ss2.html)，赛段从博特镇东北侧的 RT-10 山路出发，驶向甘德萨（Gandesa），终点前转为沥青路面。

道路中心线来自 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)，采用 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 许可。依次沿 [775348072](https://www.openstreetmap.org/way/775348072)、[349835528](https://www.openstreetmap.org/way/349835528)、[349835549](https://www.openstreetmap.org/way/349835549) 行驶。依据赛事指南所述终点距甘德萨约 400 米，将终点设在 [Carrer del Calvari](https://www.openstreetmap.org/way/1328880805) 入口前约 400 米，沿平滑后的路线倒推 6.50 公里定位起点。起点约为北纬 41.016063°、东经 0.390561°，终点约为北纬 41.046702°、东经 0.434251°。按路网材质标注，约 5.70 公里起为沥青路段。

此版本根据公开地图重建，缺少官方实测计时线坐标。为适应简化驾驶模型，个别急弯经展宽和平滑。赛道环境、计时线、路宽及路面切换点均为估算。

以东经 0.415°、北纬 41.035° 为原点，将 WGS84 经纬度转换为平面坐标，平滑后每两米采样一次，共 3,251 点。游戏信息页的路线文件中，bot 保存这条路线。每点依次为向东距离、向北距离、航向和高程。距离以米计，航向从正北顺时针计算，单位为弧度。高程来自 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) 的 25 张 Terrarium 瓦片，经过插值和平滑。Europe terrain data produced using Copernicus data and information funded by the European Union - EU-DEM layers.

## 中文路书音源

按游戏赛道中心线的曲率和方向生成弯级、距离、收紧与连续弯提示。使用 [VITS AISHELL-3](https://huggingface.co/csukuangfj/vits-zh-aishell3) 在本地合成普通话口令，剪除静音并调整电平和节奏。音频随游戏加载，游玩时无需语音服务。没有使用官方车组的路书或真人比赛录音。

## 博特的砂石、草地与植被

地表素材由[Poly Haven](https://polyhaven.com/license) 按 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 发布。使用其 1024 × 1024 漫反射与 OpenGL 法线贴图，针对网页压缩为 JPEG。

| 纹理 | 作品 | 作者 | 原始采样范围 |
| --- | --- | --- | --- |
| botroad.jpg、botnorm.jpg | [Sandy Gravel 02](https://polyhaven.com/a/sandy_gravel_02) | Dario Barresi | 2.53 × 2.53 米 |
| gravel.jpg、gravelnorm.jpg | [Gravel Ground 01](https://polyhaven.com/a/gravel_ground_01) | Rob Tuytel | 3 × 3 米 |
| grass.jpg | [Grass Path 2](https://polyhaven.com/a/grass_path_2) | Rob Tuytel | 1 × 1 米 |

canopy.webp 由 [tevy](https://tevy.dev/) 以 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 发布的 7 种 v1 LOD0 模型烘焙而成。以正交视角渲染树木与草丛，烘焙局部明暗、遮挡和透明轮廓，整理为 4 列 2 行的 2048 × 1024 透明图集。

| 图格 | 资源 |
| --- | --- |
| 0、1 | [Olive Tree](https://tevy.dev/models/olive-tree)，两个角度 |
| 2 | [Scots Pine](https://tevy.dev/models/scots-pine) |
| 3 | [Italian Cypress Mature](https://tevy.dev/models/italian-cypress-mature) |
| 4 | [Juniper Shrub](https://tevy.dev/models/juniper-shrub) |
| 5 | [Hazel Shrub](https://tevy.dev/models/hazel-shrub) |
| 6 | [Thatching Grass Tussock](https://tevy.dev/models/thatching-grass-tussock) |
| 7 | [Meadow Grass Patch](https://tevy.dev/models/meadow-grass-patch) |

## 芬兰全程 · Sarriojärvi

按 [2026 北极拉普兰拉力赛官方手册第 24 页](https://arcticrally.fi/wp-content/uploads/2026/01/ArcticLaplandRally_official_254x365_2026_LOW.pdf#page=24) EK12 的 32.65 公里赛程与行驶方向制作。从 Nuutintie 林道北行，依次经过 Karvakkoselkä、Sarriojärvi、Niskavaara 和 Latvajärvi，向 9611 号路方向冲线。

使用 [2022 年反向路书第 92、94、95 页](https://arcticrally.fi/wp-content/uploads/2022/01/57th-Arctic-Lapland-Rally-Road-Book.pdf#page=92) 校对交叉口和路段距离。同一路廊从 82 号路到 9611 号路约 34.81 公里。游戏按标称赛程与路书上的交通联络段估算计时线位置，起点约为北纬 66.718584°、东经 27.192355°，终点约为北纬 66.728315°、东经 26.858295°。计时线、路面宽度、极急弯半径及坡度经过游戏化处理。这次制作参考的是 2026 年地区赛，2021 年 WRC 同名赛段长度有所不同。

道路坐标 © [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)，按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供改编的道路数据库。依次连接 [24579707](https://www.openstreetmap.org/way/24579707)、[432368626](https://www.openstreetmap.org/way/432368626)、[24579670](https://www.openstreetmap.org/way/24579670)、[891282372](https://www.openstreetmap.org/way/891282372)、[891282371](https://www.openstreetmap.org/way/891282371)、[995639817](https://www.openstreetmap.org/way/995639817)、[24579611](https://www.openstreetmap.org/way/24579611)、[24579630](https://www.openstreetmap.org/way/24579630)、[1111793940](https://www.openstreetmap.org/way/1111793940)。投影到东经 27°、北纬 66.74° 的 WGS84 局部坐标，平滑后沿道路中心每 2 米采样一次，共 16,326 个样本。每个样本依次记录向东距离、向北距离、从北向顺时针的连续航向角和高程，距离用米，角度用弧度。

高程为模拟值。已有的 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) 瓦片覆盖约 2.5 公里，余下部分参考 OpenStreetMap 中周边湖泊高程插值，叠加起伏并平滑。地形来源见 [Tilezen 署名规则](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。Europe terrain data produced using Copernicus data and information funded by the European Union - EU-DEM layers.

## 引擎录音

发动机和排气声改编自 Ed Pond（Edvvc）的 [Ford Focus RS WRC (2010)](https://commons.wikimedia.org/wiki/File%3AFord_Focus_RS_WRC_%282010%29.ogg)，录于 2010 年 7 月 3 日古德伍德速度节。采用作者提供的 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) 许可。录音为车外起步实录。

制作中截取了五组引擎循环和两段用于换挡、收油的瞬态声音，做了均衡、相位对齐、动态变调、混音和画面同步。风噪、胎噪与泄压气流由程序模拟。改编音频按 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) 许可提供。商标、图标等第三方权利另行保留。

## 赛道与高程 · Routes and elevation

- **科林跳台** Colin’s Crest · Vargåsen · [Rally Sweden 2019 SS11](https://rallysweden.com/wp-content/uploads/2019/01/safety-map-ss11.pdf) · [OSM 62094249](https://www.openstreetmap.org/way/62094249) · [路网 XML](https://api.openstreetmap.org/api/0.6/way/62094249/full) · [高程 PNG](https://s3.amazonaws.com/elevation-tiles-prod/terrarium/13/4398/2378.png)
- **萨里奥湖** Sarriojärvi · Nuutintie · [Arctic Lapland Rally 2026 EK12](https://arcticrally.fi/wp-content/uploads/2026/01/ArcticLaplandRally_official_254x365_2026_LOW.pdf#page=24) · [OSM 24579707](https://www.openstreetmap.org/way/24579707) · [路网 XML](https://api.openstreetmap.org/api/0.6/way/24579707/full) · [高程 PNG](https://s3.amazonaws.com/elevation-tiles-prod/terrarium/13/4714/2035.png)
- **图里尼山口** Col de Turini · M70 · [Rallye Monte-Carlo 2026 SS15/17](https://acm.mc/en/archives-wrc/rallye-automobile-monte-carlo-2/spectators-area/maps/) · [OSM 1040749069](https://www.openstreetmap.org/way/1040749069) · [路网 XML](https://api.openstreetmap.org/api/0.6/way/1040749069/full) · [高程 PNG](https://s3.amazonaws.com/elevation-tiles-prod/terrarium/13/4264/2979.png)
- **博特** Bot · RT-10 · [RallyRACC 2017 SS2 / SS5](https://www.rallyracc.com/2017/en/ss2.html) · 选道图取自游戏实机画面
- **原创雪林** Original Snow Forest · 虚构道路与场景 / Fictional route and scenery

道路数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。四个实景路段依据道路中心线坐标插值、平滑，部分地表高程取自 [Mapzen Terrarium](https://registry.opendata.aws/terrain-tiles/) · [数据来源与许可 / Data credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)，沿线采样后平滑处理。坡度仅供模拟，雪面、植被与路旁环境为美术重建。可在游戏署名页下载路线数据库。

The three real-world courses use interpolated OSM centerlines and smoothed terrain elevations. Gradients are approximate. Scenery is artistically reconstructed. The adapted road database is available under ODbL 1.0 from the in-game credits. Europe terrain data produced using Copernicus data and information funded by the European Union - EU-DEM layers.

## 赛事摄影 · Event photography

- [2014 rally sweden by 2eight dsc0943.jpg](https://commons.wikimedia.org/wiki/File:2014_rally_sweden_by_2eight_dsc0943.jpg) · Photo: [Stefan Brending](https://de.wikipedia.org/wiki/Benutzer:2eight), Lizenz: [Creative Commons by-sa-3.0 de](https://creativecommons.org/licenses/by-sa/3.0/de/legalcode)
- [WRC Arctic Rally Finland 2021 - Mattias Ekström.jpg](https://commons.wikimedia.org/wiki/File:WRC_Arctic_Rally_Finland_2021_-_Mattias_Ekstr%C3%B6m.jpg) · Hannu Rainamo / © EKS ([EKSRX](https://www.flickr.com/photos/eksrx/50986851806/)) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)
- [2017 Rallye Automobile Monte Carlo - Dani Sordo.jpg](https://commons.wikimedia.org/wiki/File:2017_Rallye_Automobile_Monte_Carlo_-_Dani_Sordo.jpg) · Helena El Mokni / [Hyundai Motor Sweden](https://www.mynewsdesk.com/se/hyundai/images/hyundai-motorsport-rallye-monte-carlo-753246) · 原站 Original [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) · Commons 标为 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

照片来自 Wikimedia Commons。预览通过 CSS 缩放、裁切，瑞典照片的改编沿用原许可。照片展示赛事现场，拍摄位置与所选弯道可能不同。芬兰照片摄于 2021 年北极拉力赛，赛道参考 2026 年地区赛路线。

Wikimedia Commons photos are scaled and cropped in CSS. The Swedish image retains its original license. Event photos may show other corners. The Finnish photo shows the 2021 Arctic Rally, while the route reference is from 2026.

## 其他美术素材

下表中的第三方原始素材均采用 [CC0 1.0 公共领域贡献声明](https://creativecommons.org/publicdomain/zero/1.0/deed.zh-hans)。作品名链接至原始发布页。

| 画面元素 | 作者或发布方 | 原始作品与使用方式 |
|---|---|---|
| 驾驶舱与方向盘 | Grab3D | [Sports Car Cockpit](https://grab3d.com/models/vehicles/sports-car-cockpit/)，使用座舱模型与独立方向盘 |
| 双臂与驾驶动作 | Quaternius | [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html)，提取 Driving_Loop 的握持姿势与动作采样 |
| 林间树木 | rubberduck | [High-res tree textures](https://opengameart.org/content/high-res-tree-textures)，从 [1K 图集](https://opengameart.org/sites/default/files/trees_1K.zip) 分出 7 棵树 |
| 近景积雪云杉 | tevy.dev | [Snowy Norway Spruce](https://tevy.dev/models/snowy-spruce)，使用 LOD1 模型并简化材质 |
| 路肩积雪岩石 | tevy.dev | [Snowy Granite Boulder](https://tevy.dev/models/snowy-boulder)，提取 LOD1 网格与颜色贴图 |
| 松雪表面 | Rob Tuytel | [Snow 02](https://polyhaven.com/a/snow_02)，来自 Poly Haven |
| 压实雪路 | eye-candy.xyz | [Snow Floor](https://polyhaven.com/a/snow_floor)，来自 Poly Haven |

天空贴图由 OpenAI 内置 ImageGen 为本片段生成。
