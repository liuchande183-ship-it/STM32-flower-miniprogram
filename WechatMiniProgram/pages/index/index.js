const mqttService = require("../../utils/mqttService");

Page({
  data: {
    statusText: "未连接",
    statusClass: "",
    deviceStatus: "未知",
    latestData: {
      soil: "--",
      light: "--",
      temperature: "--",
      humidity: "--"
    },
    logs: []
  },

  onLoad() {
    this.unsubscribe = mqttService.onChange((state) => {
      this.applyState(state);
    });
    mqttService.connect();
  },

  onUnload() {
    if (this.unsubscribe) {
      this.unsubscribe();
    }
  },

  handleConnect() {
    mqttService.connect();
  },

  handleDisconnect() {
    mqttService.disconnect();
  },

  applyState(state) {
    const statusMap = {
      connected: { text: "已连接", className: "online" },
      connecting: { text: "连接中", className: "" },
      disconnected: { text: "未连接", className: "" },
      error: { text: "连接失败", className: "error" }
    };
    const status = statusMap[state.connectStatus] || statusMap.disconnected;

    this.setData({
      statusText: status.text,
      statusClass: status.className,
      deviceStatus: state.deviceStatus,
      latestData: state.latestData,
      logs: state.logs
    });
  }
});
