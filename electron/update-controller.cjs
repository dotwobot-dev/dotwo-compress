// No automatic checks, installation or download; only explicit main-window IPC.
const { checkForUpdate, isApprovedDownload } = require('./updates.cjs');
function registerUpdates({ ipcMain, getWindow, app, dialog, shell, checker = checkForUpdate }) {
  let offer = null, generation = 0;
  const authorized = event => {
    const window = getWindow();
    if (!window || window.isDestroyed() || event.sender !== window.webContents || event.senderFrame !== window.webContents.mainFrame) throw new Error('UPDATE_SENDER_DENIED');
    return window;
  };
  ipcMain.handle('updates:check', async (event, includePrerelease) => {
    authorized(event);
    if (typeof includePrerelease !== 'boolean') throw new Error('UPDATE_CHANNEL_REQUIRED');
    const id = ++generation;
    offer = null;
    const result = await checker({ currentVersion: app.getVersion(), includePrerelease });
    if (id !== generation) return { status: 'superseded' };
    if (result.status === 'available' && isApprovedDownload(result.url)) offer = result;
    return result;
  });
  ipcMain.handle('updates:clear', event => { authorized(event); generation++; offer = null; return true; });
  ipcMain.handle('updates:download', async event => {
    const window = authorized(event), selected = offer, id = generation;
    if (!selected || !isApprovedDownload(selected.url)) throw new Error('UPDATE_OFFER_REQUIRED');
    const answer = await dialog.showMessageBox(window, { type: 'info', buttons: ['Cancelar', 'Abrir descarga manual'], defaultId: 0, cancelId: 0,
      title: 'Actualización de DoTwo Compress', message: `${selected.version} · ${selected.variant}${selected.prerelease ? ' · PREVERSIÓN' : ' · estable'}`,
      detail: 'Se abrirá el navegador para descargar el DMG desde GitHub. La app no instala ni reemplaza nada. Cierra la app y realiza la instalación manual cuando decidas.' });
    if (answer.response !== 1 || generation !== id || offer !== selected) return false;
    await shell.openExternal(selected.url);
    return true;
  });
}
module.exports = { registerUpdates };
