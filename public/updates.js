// Desktop-only manual update UI. No automatic checks and no persisted beta opt-in.
(() => {
  const panel = document.querySelector('#updates-panel');
  if (!window.k2?.checkUpdates || !window.k2?.downloadUpdate) return;
  panel.hidden = false;
  const beta = document.querySelector('#updates-beta');
  const check = document.querySelector('#updates-check');
  const download = document.querySelector('#updates-download');
  const status = document.querySelector('#updates-status');
  let busy = false;
  check.addEventListener('click', async () => {
    if (busy) return;
    busy = true; check.disabled = true; beta.disabled = true; download.hidden = true;
    status.textContent = 'Consultando GitHub…';
    try {
      const result = await window.k2.checkUpdates(beta.checked);
      if (result.status === 'available') {
        status.textContent = `${result.prerelease ? 'Preversión (opt-in)' : 'Estable'} ${result.version} disponible · ${result.variant}. Instalación solo manual.`;
        download.hidden = false;
      } else if (result.status === 'current') status.textContent = `Sin actualizaciones en el canal seleccionado. Instalada: ${result.currentVersion}.`;
      else status.textContent = result.message || 'Consulta sustituida por otra más reciente.';
    } catch { status.textContent = 'No se pudo comprobar la actualización. Inténtalo más tarde.'; }
    finally { busy = false; check.disabled = false; beta.disabled = false; }
  });
  beta.addEventListener('change', async () => {
    download.hidden = true;
    try { await window.k2.clearUpdateOffer(); status.textContent = 'Canal cambiado. Pulsa Comprobar para consultar de nuevo.'; }
    catch { status.textContent = 'No se pudo descartar la oferta anterior. Vuelve a comprobar.'; }
  });
  download.addEventListener('click', async () => {
    download.disabled = true;
    try { if (await window.k2.downloadUpdate()) status.textContent = 'Descarga abierta en el navegador. Instalación manual; la app no se ha modificado.'; }
    catch { status.textContent = 'No se pudo abrir la descarga. Vuelve a comprobar.'; }
    finally { download.disabled = false; }
  });
})();
