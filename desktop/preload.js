"use strict";

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("jarvisDesktop", {
  isDesktop: true,
  platform: process.platform,
  appVersion: "2.2.0",
  retryConnection: () => {
    ipcRenderer.send("jarvis:retry");
  },
});
