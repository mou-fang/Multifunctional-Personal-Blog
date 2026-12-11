# 小盗猎车手 Petty Theft Auto · 近景居民

原图靠近人物时从本站加载 `people.data` 和 `people.webp`。最多 48 位、距离小于 40 米的居民使用这组蒙皮网格。姿势、步态、道具位置和活动时间来自城市模拟。七套造型包含短袖、夹克、女装长裤、裙装、围裙、老人和儿童。字符模式与远处人物继续使用模拟的几何件，人物素材下载或蒙皮程序初始化失败时原图也使用该几何。

## 素材来源

使用 MakeHuman 的 CC0 人体、变形目标、服装、发型、眼睛与贴图。保留上游 [CC0 1.0 许可](LICENSE.ASSETS.md)。导出时合并骨权重、遮掉服装覆盖的身体面、固定鞋底权重，并把模型拟合到飞行场景的尺寸。围裙、裙面、调色和运行时代码由本站编写。 [MakeHuman 许可说明](https://static.makehumancommunity.org/about/license.html)

| 上游版本 | 使用的数据 |
| --- | --- |
| [MakeHuman v1.3.0](https://github.com/makehumancommunity/makehuman/tree/1f508f6083b2f823dab15de924b3bde72e08d77c) | `base.obj`、默认骨架与权重、`asian-male-young`、`asian-female-young`、`asian-male-old`、`asian-male-child`、低模眼球和棕色眼睛贴图 |
| [MakeHuman CC0 系统素材包](https://download.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) | `male_casualsuit01`、`male_casualsuit05`、`male_casualsuit06`、`female_casualsuit01`、`female_casualsuit02`、`shoes01`、`shoes05`、`short01`、`short03`、`short04`、`ponytail01` 及三份肤色贴图。压缩包 SHA-256 为 `b542127a8e25547c7c29c19f2d1d2adb9a664c80396ecd694095dbc8028a0107` |

## 构建与校验

离线构建使用 Python、NumPy 和 Pillow。第一个参数是 MakeHuman 源码 ZIP，第二个参数是解压后的系统素材包。运行网站时只需要下表的两个文件。

```powershell
python claudeOne/scripts/build-city-shuttle-people.py <makehuman-archive.zip> <extracted-system-assets>
```

网格使用 `CSP2` 数据格式。每个顶点包含位置、法线、UV、材质层、调色槽及四组骨骼索引和权重。WebP 图集每层 512 × 512，保留发丝透明度。本站 Express 对网格使用 gzip，两个文件的传输量合计约 3.23 MiB。

| 文件 | SHA-256 |
| --- | --- |
| `people.data` | `30ad91cb2c1332fa0dbda4a55e465e0e29b646ea0b6936c285e4fdd4b83382a2` |
| `people.webp` | `9b9077e28d96260d8b1a4d9c92e9bea386f30b4d7ec39afa358d39910afdde2b` |
