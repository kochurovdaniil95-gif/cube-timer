
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const faces = ['R', 'L', 'U', 'D', 'F', 'B'];
  const suffixes = ['', "'", '2'];
  const STORAGE_KEY = 'cube-timer-3x3-history-v1';

  let scrambleNumber = 0;
  let phase = 'idle';
  let startedAt = 0;
  let animationFrame = 0;
  let holdTimeout = 0;
  let holdReady = false;
  let history = loadHistory();

  function loadHistory() {
    try {
      const value = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || '[]'
      );
      return Array.isArray(value)
        ? value.filter(x => Number.isFinite(x.time))
        : [];
    } catch {
      return [];
    }
  }

  function saveHistory() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(history)
      );
    } catch (error) {
      console.warn('Не удалось сохранить историю:', error);
    }

    renderHistory();
    renderStats();
  }

  function formatTime(milliseconds) {
    return (milliseconds / 1000).toFixed(2);
  }

  // Генерация скрамбла
  function generateScramble() {
    const moves = [];
    let previousFace = '';

    for (let i = 0; i < 20; i++) {
      let face;

      do {
        face = faces[
          Math.floor(Math.random() * faces.length)
        ];
      } while (face === previousFace);

      moves.push(
        face +
        suffixes[
          Math.floor(Math.random() * suffixes.length)
        ]
      );

      previousFace = face;
    }

    $('scramble').textContent = moves.join(' ');
    scrambleNumber++;

    $('scramble-number').textContent =
      `#${scrambleNumber}`;
  }

  // Статистика
  function renderStats() {
    $('count').textContent = history.length;

    $('average').textContent = history.length
      ? `${formatTime(
          history.reduce((sum, item) => sum + item.time, 0)
          / history.length
        )}s`
      : '—';

    $('best').textContent = history.length
      ? `${formatTime(
          Math.min(...history.map(item => item.time))
        )}s`
      : '—';
  }

  // История сборок
  function renderHistory() {
    const container = $('history');

    if (!history.length) {
      container.className = 'history-empty';
      container.textContent =
        'Пока нет сборок. Время появится здесь после первой сборки.';
      return;
    }

    container.className = '';
    container.replaceChildren();

    history.forEach((result, index) => {
      const row = document.createElement('div');
      row.className = 'history-row';

      const number = document.createElement('span');
      number.className = 'history-index';
      number.textContent = `#${history.length - index}`;

      const details = document.createElement('div');

      const time = document.createElement('div');
      time.className = 'result-time';
      time.textContent = `${formatTime(result.time)}s`;

      const date = document.createElement('div');
      date.className = 'result-date';
      date.textContent =
        new Date(result.date).toLocaleString('ru-RU');

      details.append(time, date);

      const remove = document.createElement('button');
      remove.className = 'delete-result';
      remove.type = 'button';
      remove.textContent = '×';

      remove.addEventListener('click', () => {
        history.splice(index, 1);
        saveHistory();
      });

      row.append(number, details, remove);
      container.append(row);
    });
  }

  // Обновление таймера
  function updateClock() {
    if (phase !== 'running') return;

    $('clock').textContent =
      formatTime(performance.now() - startedAt);

    animationFrame = requestAnimationFrame(updateClock);
  }

  // Запуск
  function startTimer() {
    if (phase === 'running') return;

    clearTimeout(holdTimeout);

    phase = 'running';
    startedAt = performance.now();

    $('timer-status').textContent = 'ИДЁТ';
    $('hint').textContent =
      'Сборка выполняется · Пробел — остановить';

    $('start-button').textContent = 'СТОП';
    $('clock').style.color = '';

    updateClock();
  }

  // Остановка и сохранение результата
  function stopTimer() {
    if (phase !== 'running') return;

    const elapsed = performance.now() - startedAt;

    cancelAnimationFrame(animationFrame);

    phase = 'idle';

    history.unshift({
      time: elapsed,
      date: Date.now()
    });

    $('clock').textContent = formatTime(elapsed);

    $('timer-status').textContent = 'ЗАВЕРШЕНО';
    $('hint').textContent = 'Результат сохранён в истории';

    $('start-button').textContent = 'СЛЕДУЮЩАЯ СБОРКА';

    saveHistory();
    generateScramble();
  }

  // Подготовка к старту
  function armTimer() {
    if (phase !== 'idle') return;

    phase = 'armed';
    holdReady = false;

    $('timer-status').textContent = 'ПРИГОТОВЬСЯ';
    $('hint').textContent =
      'Удерживай пробел 0,5 секунды';

    holdTimeout = setTimeout(() => {
      if (phase === 'armed') {
        holdReady = true;

        $('clock').style.color = 'var(--green)';
        $('hint').textContent =
          'Готово! Отпусти пробел, чтобы начать';
      }
    }, 500);
  }

  function disarmTimer() {
    clearTimeout(holdTimeout);

    if (phase !== 'armed') return;

    if (holdReady) {
      startTimer();
    } else {
      phase = 'idle';

      $('timer-status').textContent = 'ГОТОВ';
      $('hint').textContent =
        'Пробел — удержание для старта · Пробел — стоп';

      $('clock').style.color = '';
    }
  }

  // Сброс
  function resetTimer() {
    cancelAnimationFrame(animationFrame);
    clearTimeout(holdTimeout);

    phase = 'idle';
    holdReady = false;

    $('clock').textContent = '0.00';
    $('clock').style.color = '';

    $('timer-status').textContent = 'ГОТОВ';

    $('hint').textContent =
      'Пробел — удержание для старта · Пробел — стоп';

    $('start-button').textContent = 'НАЧАТЬ СБОРКУ';
  }

  // Кнопка запуска и остановки
  $('start-button').addEventListener('click', () => {
    if (phase === 'running') {
      stopTimer();
    } else if (phase === 'idle') {
      startTimer();
    }
  });

  // Новый скрамбл
  $('new-scramble').addEventListener('click', () => {
    if (phase === 'running') return;

    resetTimer();
    generateScramble();
  });

  // Копирование скрамбла
  $('copy-scramble').addEventListener('click', async () => {
    const button = $('copy-scramble');

    try {
      await navigator.clipboard.writeText(
        $('scramble').textContent
      );

      button.textContent = 'Скопировано ✓';
    } catch {
      button.textContent = 'Не удалось скопировать';
    }

    setTimeout(() => {
      button.textContent = 'Копировать';
    }, 1400);
  });

  // Очистка истории
  $('clear-history').addEventListener('click', () => {
    if (!history.length) return;

    if (confirm('Удалить всю историю сборок?')) {
      history = [];
      saveHistory();
    }
  });

  // Управление клавиатурой
  document.addEventListener('keydown', event => {
    if (
      event.code === 'Space' &&
      !event.repeat &&
      !['INPUT', 'TEXTAREA', 'BUTTON'].includes(
        event.target.tagName
      )
    ) {
      event.preventDefault();

      if (phase === 'running') {
        stopTimer();
      } else {
        armTimer();
      }
    }

    if (event.code === 'Escape') {
      resetTimer();
    }
  });

  document.addEventListener('keyup', event => {
    if (event.code === 'Space') {
      event.preventDefault();
      disarmTimer();
    }
  });

  window.addEventListener('blur', () => {
    if (phase === 'armed') {
      disarmTimer();
    }
  });

  // Первоначальная загрузка
  renderStats();
  renderHistory();
  generateScramble();

})();
