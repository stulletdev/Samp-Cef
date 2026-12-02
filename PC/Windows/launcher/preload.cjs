'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const request = (channel, data) => ipcRenderer.invoke(channel, data);
contextBridge.exposeInMainWorld('sampcef', {
  state: () => request('state'),
  chooseGame: () => request('choose-game'),
  saveNickname: name => request('save-nickname', name),
  addServer: data => request('add-server', data),
  favorite: id => request('favorite', id),
  query: () => request('query'),
  connect: id => request('connect', id),
  install: () => request('install'),
  window: action => request('window', action),
  openDocs: () => request('open-docs')
});
