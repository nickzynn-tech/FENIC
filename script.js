(() => {
  "use strict";

  const cfg = window.FENIC_CONFIG || {};
  // Versão nova de progresso: a ordem dos desafios mudou para Chaves > Palavras > César.
  const STORAGE_KEY = "fenic-progress-v3";
  const screen = document.getElementById("challenge-screen");
  const stepCounter = document.getElementById("step-counter");
  const transition = document.getElementById("transition-overlay");
  const transitionKicker = document.getElementById("transition-kicker");
  const transitionTitle = document.getElementById("transition-title");
  const transitionDescription = document.getElementById("transition-description");
  const toast = document.getElementById("toast");

  const stages = {
    keys: {
      id: 1,
      title: "O desafio das 15 chaves",
      eyebrow: "RACIOCÍNIO · DESAFIO 01",
      instruction: cfg.keyInstruction || "Existem 15 chaves numeradas. Teste as chaves no cadeado físico e descubra qual delas abre. Depois, digite o número da chave correta para liberar o próximo desafio."
    },
    puzzle: {
      id: 2,
      title: "As 20 palavras",
      eyebrow: "ASSOCIAÇÃO · DESAFIO 02",
      instruction: cfg.puzzleInstruction || "Organize as 20 palavras recebidas para formar a frase correta. Digite a frase completa abaixo para avançar."
    },
    caesar: {
      id: 3,
      title: "Cifra de César",
      eyebrow: "CRIPTOGRAFIA · DESAFIO 03",
      instruction: cfg.caesarInstruction || "Decifre a mensagem usando a Cifra de César. Quando descobrir o texto original, digite a resposta abaixo."
    }
  };

  let completed = loadProgress();
  let transitionTimer = null;
  let toastTimer = null;
  let isTransitioning = false;

  function loadProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(saved)
        ? [...new Set(saved.filter(id => Number.isInteger(id) && id >= 1 && id <= 3))].sort((a, b) => a - b)
        : [];
    } catch {
      return [];
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(completed));
    } catch {
      showToast("Não foi possível salvar o progresso neste navegador.");
    }
  }

  function normalizeAnswer(value) {
    return String(value ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .replace(/\s+/g, " ")
      .trim()
      .toUpperCase();
  }

  function getAnswer(stage) {
    if (stage === "keys") return cfg.keyAnswer;
    if (stage === "puzzle") return cfg.puzzleAnswer;
    return cfg.caesarAnswer;
  }

  function isConfigured(stage) {
    const answer = getAnswer(stage);
    return typeof answer === "string" && answer.trim().length > 0;
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 2700);
  }

  function setCounter(stage) {
    stepCounter.innerHTML = `ETAPA 0${stages[stage].id} <b>/ 03</b>`;
  }

  function renderChallenge(stage) {
    const data = stages[stage];
    const configured = isConfigured(stage);
    const completedThisStage = completed.includes(data.id);
    const isKeys = stage === "keys";
    const isPuzzle = stage === "puzzle";
    const isCaesar = stage === "caesar";
    const encodedMessage = isCaesar && cfg.caesarEncodedMessage
      ? `<div class="cipher-message"><span class="message-label">MENSAGEM CODIFICADA</span><p>${escapeHTML(cfg.caesarEncodedMessage)}</p></div>`
      : isCaesar
        ? `<div class="cipher-message message-pending"><span class="message-label">MENSAGEM CODIFICADA</span><p class="pending-copy">A mensagem será exibida aqui.</p></div>`
        : "";

    setCounter(stage);
    document.title = `FENIC | ${data.title}`;
    document.body.dataset.stage = stage;

    if (completedThisStage) {
      renderCompleted(stage);
      return;
    }

    const configKey = isKeys ? "keyAnswer" : isPuzzle ? "puzzleAnswer" : "caesarAnswer";
    const note = configured ? "" : `
      <div class="setup-note">
        <span class="note-icon">i</span>
        <p>Este desafio ainda está aguardando a configuração da resposta. Quando o enigma estiver pronto, preencha <strong>${configKey}</strong> no arquivo <strong>config.js</strong>.</p>
      </div>`;

    const iconClass = isKeys ? "icon-key" : isPuzzle ? "icon-puzzle" : "icon-cipher";
    const iconGlyph = isKeys ? "⚿" : isPuzzle ? "▦" : "⌘";
    const answerLabel = isKeys ? "NÚMERO DA CHAVE" : isPuzzle ? "FRASE FORMADA" : "MENSAGEM DECIFRADA";
    const placeholder = isKeys ? "Digite o número de 1 a 15..." : isPuzzle ? "Digite a frase completa..." : "Digite a mensagem decifrada...";
    const inputType = isKeys ? "number" : "text";
    const numericAttrs = isKeys ? 'min="1" max="15" step="1" inputmode="numeric"' : 'autocomplete="off"';

    screen.innerHTML = `
      <div class="challenge-layout enter-screen">
        <div class="challenge-heading">
          <div class="heading-icon ${iconClass}" aria-hidden="true">${iconGlyph}</div>
          <div class="heading-text">
            <p class="eyebrow">${data.eyebrow}</p>
            <h1>${data.title}</h1>
          </div>
          <div class="heading-index">0${data.id}</div>
        </div>

        <p class="instruction">${escapeHTML(data.instruction)}</p>
        ${encodedMessage}

        <form class="answer-form" id="answer-form" novalidate>
          <label for="challenge-answer">${answerLabel}</label>
          <div class="answer-row">
            <input id="challenge-answer" name="answer" type="${inputType}" ${numericAttrs} autocomplete="off" spellcheck="false"
              placeholder="${placeholder}" ${configured ? "" : "disabled"} required>
            <button class="submit-button" type="submit" ${configured ? "" : "disabled"}>
              <span>Validar resposta</span><b>↗</b>
            </button>
          </div>
          <p class="feedback" id="feedback" aria-live="polite"></p>
        </form>
        ${note}

        <div class="screen-footer">
          <span><i></i> CONEXÃO SEGURA</span>
          <span>FENIC <b>／</b> SEQUÊNCIA DE DESAFIOS</span>
        </div>
      </div>`;

    screen.querySelector("#answer-form").addEventListener("submit", event => {
      event.preventDefault();
      validateAnswer(stage, screen.querySelector("#challenge-answer").value);
    });

    const input = screen.querySelector("#challenge-answer");
    if (configured) input.focus({ preventScroll: true });
  }

  function renderCompleted(stage) {
    const data = stages[stage];
    const isFinal = stage === "caesar";
    const nextStage = stage === "keys" ? "puzzle" : stage === "puzzle" ? "caesar" : null;
    const completionTitle = stage === "keys" ? "Cadeado aberto." : stage === "puzzle" ? "Frase montada." : "Cifra decifrada.";
    const completionCopy = isFinal
      ? "Você concluiu todos os desafios do FENIC. A sequência foi finalizada com sucesso."
      : nextStage === "puzzle"
        ? "A primeira etapa foi concluída. O quebra-cabeça das 20 palavras está liberado."
        : "O quebra-cabeça foi concluído. A Cifra de César é a última etapa da sequência.";

    setCounter(stage);
    document.title = `FENIC | ${data.title} concluído`;
    screen.innerHTML = `
      <div class="challenge-layout completed-screen">
        <div class="completion-glow"></div>
        <div class="completion-mark">✓</div>
        <p class="eyebrow">${isFinal ? "SEQUÊNCIA CONCLUÍDA" : `DESAFIO 0${data.id} VALIDADO`}</p>
        <h1>${isFinal ? "Parabéns. Você chegou ao final." : completionTitle}</h1>
        <p class="completion-copy">${completionCopy}</p>
        ${!isFinal
          ? `<button class="continue-button" id="continue-next" type="button">Ir para o próximo desafio <span>↗</span></button>`
          : '<div class="final-stamp"><i></i> TODAS AS ETAPAS CONCLUÍDAS</div>'}
      </div>`;

    const nextButton = screen.querySelector("#continue-next");
    if (nextButton) nextButton.addEventListener("click", () => beginTransition(nextStage));
  }

  function validateAnswer(stage, value) {
    const feedback = screen.querySelector("#feedback");
    if (!isConfigured(stage)) {
      feedback.textContent = "A resposta correta ainda não foi configurada.";
      return;
    }
    if (!normalizeAnswer(value)) {
      feedback.textContent = "Digite sua resposta antes de validar.";
      return;
    }

    if (normalizeAnswer(value) === normalizeAnswer(getAnswer(stage))) {
      const id = stages[stage].id;
      if (!completed.includes(id)) completed.push(id);
      completed.sort((a, b) => a - b);
      saveProgress();

      if (stage === "keys") {
        renderCompleted("keys");
        showToast("Chave correta. Primeiro desafio concluído!");
      } else if (stage === "puzzle") {
        renderCompleted("puzzle");
        showToast("Quebra-cabeça concluído. Última etapa liberada!");
      } else {
        renderCompleted("caesar");
        showToast("Cifra decifrada. Sequência FENIC finalizada!");
      }
    } else {
      feedback.textContent = stage === "keys"
        ? "Essa chave não abriu o cadeado. Confira o número e tente novamente."
        : "Resposta incorreta. Confira e tente novamente.";
      feedback.classList.add("error");
      const form = screen.querySelector(".answer-form");
      form.classList.remove("shake");
      void form.offsetWidth;
      form.classList.add("shake");
    }
  }

  function beginTransition(nextStage) {
    if (isTransitioning || !stages[nextStage]) return;
    isTransitioning = true;
    transitionKicker.textContent = "VALIDAÇÃO CONCLUÍDA";
    transitionTitle.textContent = "ACESSO LIBERADO";
    transitionDescription.textContent = `Preparando ${stages[nextStage].title.toLowerCase()}...`;
    transition.classList.add("active");
    transition.setAttribute("aria-hidden", "false");

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reduceMotion ? 100 : 2100;
    window.clearTimeout(transitionTimer);
    transitionTimer = window.setTimeout(() => {
      transition.classList.remove("active");
      transition.setAttribute("aria-hidden", "true");
      isTransitioning = false;
      renderChallenge(nextStage);
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    }, duration);
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  // Retoma diretamente a primeira etapa ainda não concluída.
  if (completed.includes(3)) {
    renderCompleted("caesar");
  } else if (completed.includes(2)) {
    renderChallenge("caesar");
  } else if (completed.includes(1)) {
    renderChallenge("puzzle");
  } else {
    renderChallenge("keys");
  }
})();
