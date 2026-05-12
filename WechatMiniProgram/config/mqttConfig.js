const mqttConfig = {
  host: "j7140137.ala.cn-hangzhou.emqxsl.cn",
  username: "lcd",
  password: "13647341961lcd",
  clientId: "wechat_flower_" + Date.now(),

  // EMQX Cloud MQTT over WebSocket Secure. In WeChat + mqtt.js, use wxs://
  // for secure WebSocket transport.
  protocol: "wxs",
  port: 8084,
  path: "/mqtt",

  topics: {
    command: "flower/device001/cmd",
    data: "flower/device001/data",
    status: "flower/device001/status"
  }
};

module.exports = mqttConfig;
