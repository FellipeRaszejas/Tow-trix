// Fullscreen API. requestFullscreen só funciona dentro de um gesto do usuário (tecla ou clique),
// por isso é chamado direto do handler de teclado/botão.
export function isFullscreen() {
  return Boolean(document.fullscreenElement);
}

export async function toggleFullscreen(element = document.documentElement) {
  try {
    if (isFullscreen()) await document.exitFullscreen();
    else await element.requestFullscreen();
  } catch {
    // Navegador sem suporte ou bloqueado (ex.: iframe sem permissão): o jogo continua normal.
  }
}
