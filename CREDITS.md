# 雪线 · 素材署名与许可

## 赛车与速度

采用 [Nick Broad 的 Golf R32](https://sketchfab.com/3d-models/golf-r32-8171332b39be45e896a7fdf3c3e66354) 车身，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 许可使用。调整坐标和尺寸，分离车轮、裁出车头，重新制作涂装、反光和灯效。车内沿用通用赛车驾驶舱。红牛主题涂装使用 [品牌官网标志](https://www.redbull.com/v3/resources/images/client/header/redbullcom-logo_double-with-text.svg) 的图形和字标。此为非官方游戏演示，未取得品牌背书或商用授权。

五挡与 201 km/h 的齿比上限参考 [Toyota Gazoo Racing 公布的 2026 GR Yaris Rally1 技术规格](https://toyotagazooracing.com/wrc/cars/2026/)。车身选用高尔夫，动力与转速均为游戏设定。五挡自动换挡保留转速、挡位、换挡灯和发动机声音联动。引擎声仍使用 Ford Focus RS WRC 实录。开启辅助时车辆会跟弯、入弯减速和回正，手刹采用简化后轮锁止和侧滑模型，车辆限制在雪墙之间。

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
- **原创雪林** Original Snow Forest · 虚构道路与场景 / Fictional route and scenery

道路数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。三个实景路段依据道路中心线坐标插值、平滑，部分地表高程取自 [Mapzen Terrarium](https://registry.opendata.aws/terrain-tiles/) · [数据来源与许可 / Data credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)，沿线采样后平滑处理。坡度仅供模拟，雪面、植被与路旁环境为美术重建。可在游戏署名页下载路线数据库。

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