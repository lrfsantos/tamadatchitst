// Tocador de animação por quadros, reutilizável por qualquer personagem.
//
// Sem DOM obrigatório: quem chama injeta loadImage(chave) -> imagem
// ({complete, naturalWidth, naturalHeight}) ou Promise dela. No navegador
// o padrão é `new Image()`; nos testes, imagens falsas determinísticas.
//
// Regras:
// - play() da mesma animação em andamento NÃO reinicia (render a 60fps
//   chamando play(idle) todo frame é seguro).
// - Animação de execução única com prioridade maior não é interrompida
//   por outra de prioridade menor (ex.: transformação > hurt > idle).
// - Ao terminar, animação única segura o último quadro e chama onEnd
//   uma única vez; se tiver `next`, transiciona para ela.
// - Desenho ancorado na BASE (pés/manto) com escala pela altura de
//   referência da forma (refHeight), nunca pela altura de cada recorte:
//   quadros justos de alturas diferentes (sleep, defeat, dash) mantêm a
//   mesma escala e não saltam.

export function frameIndexAt(def, elapsedMs) {
  const n = def.frames.length;
  if (!n) return -1;
  const fps = def.fps > 0 ? def.fps : 8;
  const raw = Math.floor(Math.max(0, elapsedMs) / (1000 / fps));
  return def.loop ? raw % n : Math.min(raw, n - 1);
}

export function animationDurationMs(def) {
  const fps = def.fps > 0 ? def.fps : 8;
  return def.frames.length * (1000 / fps);
}

export function isAnimationEnded(def, elapsedMs) {
  return !def.loop && elapsedMs >= animationDurationMs(def);
}

const defaultLoadImage = src => {
  if (typeof Image === "undefined") return null;
  const im = new Image();
  im.src = src;
  return im;
};

export function createFrameAnimator({ defs = {}, loadImage = defaultLoadImage, cacheNamespace = null } = {}) {
  const images = new Map();   // chave -> imagem (carregando ou pronta)
  const failed = new Set();   // chaves que falharam: nunca travar o jogo
  let current = null;         // {name, def, startedAt, priority, onEnd, endFired}

  function imageFor(key) {
    // V49.1: namespace de cache (ex.: gênero do Tamer) impede colisão
    // entre frames de mesmo nome de fontes diferentes.
    const ck = cacheNamespace ? `${cacheNamespace()}::${key}` : key;
    if (failed.has(ck)) return null;
    let im = images.get(ck);
    if (im) return im.complete && im.naturalWidth ? im : null;
    try {
      im = loadImage(key);
    } catch {
      failed.add(ck);
      return null;
    }
    if (!im) return null; // fonte ainda não carregada (lazy): tenta depois
    if (typeof im.then === "function") {
      const placeholder = { complete: false, naturalWidth: 0, naturalHeight: 0 };
      images.set(ck, placeholder);
      im.then(real => { if (real) images.set(ck, real); else failed.add(ck); },
              () => failed.add(ck));
      return null;
    }
    images.set(ck, im);
    if (typeof im.addEventListener === "function")
      im.addEventListener("error", () => failed.add(ck), { once: true });
    return im.complete && im.naturalWidth ? im : null;
  }

  // Pré-carrega só os quadros de UM grupo (nunca o pacote inteiro).
  function preload(name) {
    const def = defs[name];
    if (!def) return false;
    for (const key of def.frames) imageFor(key);
    return true;
  }

  const doneTokens = new Set(); // V49.1: ações únicas já concluídas
  function play(name, { now = 0, force = false, priority, onEnd = null, token = null } = {}) {
    const def = defs[name];
    if (!def || !def.frames.length) return false;
    // Token de evento: mesmo token nunca reinicia (nem após terminar,
    // mesmo com estado externo ativo); token novo executa de novo.
    if (token != null && !force) {
      if (doneTokens.has(token)) return false;
      if (current && current.token === token) return false;
    }
    const prio = priority ?? def.priority ?? 0;
    if (current && !force) {
      const elapsed = now - current.startedAt;
      const running = !isAnimationEnded(current.def, elapsed);
      if (current.name === name && running) return false; // sem reinício
      if (running && !current.def.loop && prio < current.priority) return false;
    }
    current = { name, def, startedAt: now, priority: prio, onEnd, endFired: false, token };
    preload(name);
    return true;
  }

  function update(now = 0) {
    if (!current) return null;
    const elapsed = now - current.startedAt;
    if (isAnimationEnded(current.def, elapsed) && !current.endFired) {
      current.endFired = true;
      if (current.token != null) {
        doneTokens.add(current.token);
        if (doneTokens.size > 64) doneTokens.delete(doneTokens.values().next().value);
      }
      const { onEnd, def } = current;
      if (def.next && defs[def.next]) {
        const nextName = def.next;
        current = null;
        play(nextName, { now, force: true });
      }
      if (onEnd) onEnd();
    }
    return currentFrame(now);
  }

  function currentFrame(now = 0) {
    if (!current) return null;
    const elapsed = Math.max(0, now - current.startedAt);
    const index = frameIndexAt(current.def, elapsed);
    const key = current.def.frames[index];
    return {
      name: current.name, index, key,
      image: imageFor(key),
      ended: isAnimationEnded(current.def, elapsed),
      flip: !!current.def.flip,
      refHeight: current.def.refHeight || 256,
    };
  }

  // x = centro horizontal, baseY = linha dos pés/base do manto,
  // targetH = altura de destino da forma (escala = targetH/refHeight).
  function draw(ctx, x, baseY, targetH, { now = 0, flip = null, shadow = true, alpha = 1 } = {}) {
    update(now);
    const frame = currentFrame(now);
    if (!frame || !frame.image) return false;
    const im = frame.image;
    const scale = targetH / frame.refHeight;
    const w = im.naturalWidth * scale;
    const h = im.naturalHeight * scale;
    ctx.save();
    if (shadow) {
      ctx.fillStyle = "rgba(0,0,0,.42)";
      ctx.beginPath();
      ctx.ellipse(x, baseY + 2, Math.max(6, w * 0.3), Math.max(3, targetH * 0.045), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = false; // pixel art aprovada: bordas duras
    if (flip ?? frame.flip) { ctx.translate(x, 0); ctx.scale(-1, 1); ctx.translate(-x, 0); }
    ctx.drawImage(im, x - w / 2, baseY - h, w, h);
    ctx.restore();
    return true;
  }

  return {
    play, preload, update, currentFrame, draw,
    get currentName() { return current?.name || null; },
    get currentToken() { return current?.token ?? null; },
    get failedCount() { return failed.size; },
    defs,
  };
}
