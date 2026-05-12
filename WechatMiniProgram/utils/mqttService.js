const mqtt = require("mqtt/dist/mqtt.min");
const mqttConfig = require("../config/mqttConfig");

const MAX_LOGS = 20;

let client = null;
let connectStatus = "disconnected";
let deviceStatus = "未知";
let latestData = {
  soil: "--",
  light: "--",
  temperature: "--",
  humidity: "--"
};
let logs = [];
let listeners = [];

function nowText() {
  const date = new Date();
  const h = String(date.getHours()).padStart(2, "0");
  const m = String(date.getMinutes()).padStart(2, "0");
  const s = String(date.getSeconds()).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

function pushLog(message) {
  logs.unshift(`[${nowText()}] ${message}`);
  logs = logs.slice(0, MAX_LOGS);
  notify();
}

function notify() {
  const snapshot = getState();
  listeners.forEach((listener) => {
    if (typeof listener === "function") {
      listener(snapshot);
    }
  });
}

function getBrokerUrl() {
  return `${mqttConfig.protocol}://${mqttConfig.host}:${mqttConfig.port}${mqttConfig.path}`;
}

function normalizeData(payload) {
  const data = typeof payload === "string" ? JSON.parse(payload) : payload;

  latestData = {
    soil: pickValue(data, ["soil", "soilHumidity", "soil_moisture", "soilMoisture", "sensor2"], latestData.soil),
    light: pickValue(data, ["light", "lightIntensity", "light_intensity", "sensor3"], latestData.light),
    temperature: pickValue(data, ["temperature", "temp", "sensor1"], latestData.temperature),
    humidity: pickValue(data, ["humidity", "humi", "airHumidity"], latestData.humidity)
  };
}

function pickValue(source, keys, fallback) {
  for (let i = 0; i < keys.length; i += 1) {
    const key = keys[i];
    if (source[key] !== undefined && source[key] !== null && source[key] !== "") {
      return source[key];
    }
  }
  return fallback;
}

function handleMessage(topic, message) {
  const text = message.toString();

  if (topic === mqttConfig.topics.data) {
    try {
      normalizeData(text);
      pushLog(`收到数据 ${text}`);
    } catch (error) {
      pushLog(`数据解析失败 ${text}`);
    }
    notify();
    return;
  }

  if (topic === mqttConfig.topics.status) {
    deviceStatus = text;
    pushLog(`设备状态 ${text}`);
    notify();
    return;
  }

  pushLog(`收到消息 ${topic}: ${text}`);
}

function connect() {
  if (client && (connectStatus === "connecting" || connectStatus === "connected")) {
    return;
  }

  connectStatus = "connecting";
  pushLog("开始连接 MQTT");

  client = mqtt.connect(getBrokerUrl(), {
    clientId: mqttConfig.clientId,
    username: mqttConfig.username,
    password: mqttConfig.password,
    clean: true,
    connectTimeout: 8000,
    reconnectPeriod: 3000,
    keepalive: 60,
    protocolVersion: 4
  });

  client.on("connect", () => {
    connectStatus = "connected";
    pushLog("连接成功");
    client.subscribe([mqttConfig.topics.data, mqttConfig.topics.status], { qos: 0 }, (error) => {
      if (error) {
        pushLog(`订阅失败 ${error.message || error}`);
      } else {
        pushLog("订阅数据与状态主题成功");
      }
    });
    notify();
  });

  client.on("reconnect", () => {
    connectStatus = "connecting";
    pushLog("正在重连");
    notify();
  });

  client.on("close", () => {
    if (connectStatus !== "disconnected") {
      connectStatus = "disconnected";
      pushLog("连接关闭");
      notify();
    }
  });

  client.on("error", (error) => {
    connectStatus = "error";
    pushLog(`连接失败 ${error.message || error}`);
    notify();
  });

  client.on("message", handleMessage);
}

function disconnect() {
  if (!client) {
    return;
  }

  client.end(true);
  client = null;
  connectStatus = "disconnected";
  pushLog("已断开连接");
  notify();
}

function publishCommand(commandObject) {
  const payload = JSON.stringify(commandObject);

  if (!client || connectStatus !== "connected") {
    pushLog(`发送失败，MQTT 未连接 ${payload}`);
    wx.showToast({
      title: "MQTT 未连接",
      icon: "none"
    });
    return;
  }

  client.publish(mqttConfig.topics.command, payload, { qos: 0, retain: false }, (error) => {
    if (error) {
      pushLog(`发送失败 ${payload}`);
      wx.showToast({
        title: "发送失败",
        icon: "none"
      });
    } else {
      pushLog(`发送命令 ${payload}`);
    }
    notify();
  });
}

function onChange(listener) {
  listeners.push(listener);
  listener(getState());

  return function unsubscribe() {
    listeners = listeners.filter((item) => item !== listener);
  };
}

function getState() {
  return {
    connectStatus,
    deviceStatus,
    latestData,
    logs
  };
}

module.exports = {
  connect,
  disconnect,
  publishCommand,
  onChange,
  getState
};
