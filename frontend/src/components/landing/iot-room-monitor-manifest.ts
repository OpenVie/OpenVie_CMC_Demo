import type { BizAppManifest } from "@/types"

export const IOT_ROOM_MONITOR_MANIFEST = {
  schema: "bizapp.v1",
  kind: "iot-room-monitor",
  name: { vi: "Giám sát nhiệt độ phòng máy", en: "Server-room temperature monitor" },
  version: 1,
  icon: "thermometer",
  storage: "jsonb",
  rbac: {
    read: ["ORG_OWNER", "WORKSPACE_ADMIN", "MEMBER"],
    write: ["WORKSPACE_ADMIN", "MEMBER"],
    delete: ["WORKSPACE_ADMIN"],
  },
  conversational: {
    triggers: [
      "nhiệt độ phòng máy",
      "độ ẩm phòng máy",
      "cảm biến phòng máy",
      "facility sensor",
    ],
    description:
      "Giám sát nhiệt độ và độ ẩm phòng máy từ cảm biến MQTT",
    actions: {
      query: [
        "nhiệt độ phòng máy hôm nay",
        "thiết bị nào đang gửi dữ liệu",
      ],
      create: ["thêm thiết bị {code} tại {location}"],
      update: ["đổi trạng thái thiết bị {code}"],
    },
  },
  entities: [
    {
      name: "devices",
      label: { vi: "Thiết bị", en: "Devices" },
      rbac: {
        read: ["ORG_OWNER", "WORKSPACE_ADMIN", "MEMBER"],
        write: ["WORKSPACE_ADMIN", "MEMBER"],
      },
      fields: [
        {
          name: "code",
          type: "string",
          required: true,
          maxLen: 40,
          label: { vi: "Mã thiết bị", en: "Device code" },
        },
        {
          name: "name",
          type: "string",
          required: true,
          maxLen: 120,
          label: { vi: "Tên thiết bị", en: "Device name" },
        },
        {
          name: "location",
          type: "string",
          required: true,
          maxLen: 120,
          label: { vi: "Vị trí", en: "Location" },
        },
        {
          name: "enabled",
          type: "boolean",
          required: true,
          label: { vi: "Đang hoạt động", en: "Enabled" },
        },
      ],
    },
    {
      name: "readings",
      label: { vi: "Đọc cảm biến", en: "Sensor readings" },
      rbac: {
        read: ["ORG_OWNER", "WORKSPACE_ADMIN", "MEMBER"],
        write: ["WORKSPACE_ADMIN", "MEMBER"],
      },
      fields: [
        {
          name: "device_code",
          type: "string",
          required: true,
          maxLen: 40,
          label: { vi: "Mã thiết bị", en: "Device code" },
        },
        {
          name: "temperature",
          type: "number",
          required: true,
          label: { vi: "Nhiệt độ (°C)", en: "Temperature (°C)" },
        },
        {
          name: "humidity",
          type: "number",
          required: true,
          label: { vi: "Độ ẩm (%)", en: "Humidity (%)" },
        },
        {
          name: "reported_at",
          type: "date",
          required: true,
          label: { vi: "Thời điểm gửi", en: "Reported at" },
        },
      ],
    },
  ],
  blocks: [
    {
      id: "mqttBlockId",
      type: "external_call",
      params: {
        protocol: "mqtt",
        brokerUrl: "ssl://mqtt.openvie.local:8883",
        topic: "openvie/facility/+/telemetry",
        qos: 1,
        credentialRef: "facility-mqtt",
        schedule: {
          entity: "devices",
          every: "PT1M",
          limit: 50,
        },
        sink: {
          type: "record",
          entity: "readings",
          mapping: {
            device_code: "/deviceCode",
            temperature: "/temperature",
            humidity: "/humidity",
            reported_at: "/reportedAt",
          },
          dedupeKey: ["device_code", "reported_at"],
        },
        timeout: { connectMs: 5000, readMs: 5000 },
      },
    },
    {
      id: "report2",
      type: "report",
      params: {
        views: [
          {
            name: "nhiệt độ trung bình theo thiết bị",
            entity: "readings",
            groupBy: ["device_code"],
            metrics: [
              {
                fn: "avg",
                field: "temperature",
                as: "avg_temperature",
              },
            ],
            orderBy: [{ by: "avg_temperature", dir: "desc" }],
            limit: 100,
            engine: "postgres",
          },
        ],
      },
    },
  ],
  ui: {
    views: [
      "registry:devices",
      "form:devices",
      "registry:readings",
      "report:nhiệt độ trung bình theo thiết bị",
    ],
    layout: {
      devices: { x: 520, y: 40 },
      readings: { x: 520, y: 300 },
      mqttBlockId: { x: 80, y: 40 },
      report2: { x: 80, y: 300 },
    },
  },
} satisfies BizAppManifest
