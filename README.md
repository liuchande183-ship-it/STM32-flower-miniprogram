WeChat miniprogram
# STM32 自动浇花系统微信小程序调试端

这是一个原生微信小程序，用于通过 EMQX Cloud MQTT over WebSocket Secure 调试 STM32 自动浇花系统。

## 重要兼容性说明

当前小程序按以下协议工作：

- MQTT over WebSocket Secure
- 命令 Topic：`flower/device001/cmd`
- 数据 Topic：`flower/device001/data`
- 状态 Topic：`flower/device001/status`
- 命令格式：`{"cmd":"pump_on"}` 这类 JSON 字符串

如果 STM32 固件仍然使用旧的普通 TCP MQTT、旧 Topic 或 `PumpOn` 这类文本命令，则小程序可以连接 EMQX，但不能直接控制设备。需要把 STM32 端同步改成相同 broker、Topic 和 JSON 命令格式。

## 目录结构

```text
WechatMiniProgram/
  app.js
  app.json
  app.wxss
  config/
    mqttConfig.js
  pages/
    index/
      index.js
      index.json
      index.wxml
      index.wxss
    control/
      control.js
      control.json
      control.wxml
      control.wxss
  utils/
    mqttService.js
  package.json
  project.config.json
  sitemap.json
```

## MQTT 配置

配置集中在 `config/mqttConfig.js`：

```js
host: "j7140137.ala.cn-hangzhou.emqxsl.cn"
username: "lcd"
password: "13647341961lcd"
clientId: "wechat_flower_" + Date.now()
```

EMQX Cloud WSS 默认使用：

```text
wxs://j7140137.ala.cn-hangzhou.emqxsl.cn:8084/mqtt
```

说明：微信小程序中使用 `mqtt.js` 时，安全 WebSocket 通常写作 `wxs://`，对应 MQTT over WebSocket Secure。

## 如何运行

1. 安装微信开发者工具。
2. 用微信开发者工具打开 `WechatMiniProgram` 目录。
3. 选择“小程序”项目类型。
4. AppID 可先使用测试号或游客模式。
5. 在微信开发者工具右上角打开：

```text
详情 -> 本地设置 -> 不校验合法域名、web-view（业务域名）、TLS 版本以及 HTTPS 证书
```

必须勾选“不校验合法域名”，否则开发环境可能拦截 EMQX Cloud 的 WSS 连接。

6. 在 `WechatMiniProgram` 目录执行：

```bash
npm install
```

7. 回到微信开发者工具，点击：

```text
工具 -> 构建 npm
```

8. 点击“编译”运行小程序。

## 页面功能

首页：

- 显示 MQTT 连接状态
- 显示设备状态
- 显示土壤湿度、光照强度、温度、湿度
- 显示最近 20 条日志

控制页：

- 打开水泵：`{"cmd":"pump_on"}`
- 关闭水泵：`{"cmd":"pump_off"}`
- 打开补光灯：`{"cmd":"light_on"}`
- 关闭补光灯：`{"cmd":"light_off"}`
- 打开风扇：`{"cmd":"fan_on"}`
- 关闭风扇：`{"cmd":"fan_off"}`
- 自动模式：`{"cmd":"mode_auto"}`
- 手动模式：`{"cmd":"mode_manual"}`

## 数据格式建议

小程序收到 `flower/device001/data` 后会尝试解析 JSON。推荐 STM32 上传：

```json
{
  "soil": 45,
  "light": 60,
  "temperature": 28,
  "humidity": 52
}
```

也兼容以下常见字段：

- 土壤湿度：`soil`、`soilHumidity`、`soil_moisture`、`soilMoisture`、`sensor2`
- 光照强度：`light`、`lightIntensity`、`light_intensity`、`sensor3`
- 温度：`temperature`、`temp`、`sensor1`
- 湿度：`humidity`、`humi`、`airHumidity`

设备状态 Topic `flower/device001/status` 可以发送普通文本，例如：

```text
online
offline
manual
auto
```
