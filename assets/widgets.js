/* widgets.js — 12 интерактивных SVG-виджетов для зачёта 8 класса.
 *
 * Каждый виджет ищется по data-widget="<id>" и инициализируется.
 * KaTeX-формулы внутри обновляются через katex.render().
 *
 * Архитектура: одна drag-база (makeDraggable) на pointer events
 * (унифицированы mouse и touch). Каждый виджет — функция,
 * принимающая корневой элемент.
 */

(function() {
  'use strict';

  // ====================================================================
  // Утилиты
  // ====================================================================

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function svgEl(name, attrs) {
    const el = document.createElementNS(SVG_NS, name);
    if (attrs) for (const k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }

  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }

  function dist(p, q) {
    const dx = p.x - q.x, dy = p.y - q.y;
    return Math.sqrt(dx*dx + dy*dy);
  }

  // Координаты события в SVG-системе
  function svgPoint(svg, evt) {
    const pt = svg.createSVGPoint();
    pt.x = evt.clientX;
    pt.y = evt.clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const local = pt.matrixTransform(ctm.inverse());
    return { x: local.x, y: local.y };
  }

  // Drag-обработчик. handle — SVG-элемент (обычно circle с классом drag-handle).
  // onMove(pt) вызывается с новой позицией в SVG-координатах.
  // constrain(pt) — опциональная функция ограничения координат.
  function makeDraggable(svg, handle, onMove, constrain) {
    let dragging = false;
    let pointerId = null;

    function onDown(evt) {
      evt.preventDefault();
      dragging = true;
      pointerId = evt.pointerId;
      handle.setPointerCapture(pointerId);
    }

    function onMoveEv(evt) {
      if (!dragging) return;
      evt.preventDefault();
      let pt = svgPoint(svg, evt);
      if (constrain) pt = constrain(pt);
      onMove(pt);
    }

    function onUp(evt) {
      if (!dragging) return;
      dragging = false;
      try { handle.releasePointerCapture(pointerId); } catch(e) {}
      pointerId = null;
    }

    handle.addEventListener('pointerdown', onDown);
    handle.addEventListener('pointermove', onMoveEv);
    handle.addEventListener('pointerup', onUp);
    handle.addEventListener('pointercancel', onUp);
  }

  // KaTeX-рендер в элемент (если KaTeX подгружен)
  function rk(el, tex) {
    if (!el) return;
    if (window.katex) {
      try {
        katex.render(tex, el, { throwOnError: false, displayMode: false });
        return;
      } catch(e) {}
    }
    el.textContent = tex;
  }

  // Форматирование чисел
  function fmt(x, d=2) {
    if (Math.abs(x) < 1e-9) return '0';
    return x.toFixed(d).replace(/\.?0+$/, '');
  }

  // Преобразование радиан в градусы и обратно
  const RAD = Math.PI / 180;
  const DEG = 180 / Math.PI;

  // ====================================================================
  // 1. w-parallelogram-drag — параллелограмм с перетаскиваемыми вершинами
  // ====================================================================
  function initParallelogram(root) {
    const svg = root.querySelector('svg');
    const W = 560, H = 360;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    // Начальные вершины параллелограмма
    // A,B,C,D по часовой стрелке; D = A + (C - B) для параллелограмма
    let A = { x: 120, y: 280 };
    let B = { x: 200, y: 100 };
    let C = { x: 440, y: 100 };
    // D вычисляется чтобы был параллелограммом
    let D = { x: C.x + (A.x - B.x), y: C.y + (A.y - B.y) };

    // Группа для сторон и диагоналей
    const sides = svgEl('polygon', { class: 'svg-fill', points: '' });
    const diag1 = svgEl('line', { class: 'svg-dashed' });
    const diag2 = svgEl('line', { class: 'svg-dashed' });
    const center = svgEl('circle', { r: 4, fill: '#1a3a8e' });
    svg.appendChild(sides);
    svg.appendChild(diag1);
    svg.appendChild(diag2);
    svg.appendChild(center);

    // Метки вершин
    const labels = {};
    ['A','B','C','D'].forEach(n => {
      labels[n] = svgEl('text', { class: 'svg-label-accent' });
      labels[n].textContent = n;
      svg.appendChild(labels[n]);
    });

    // Drag-handles только для A, B, C (D вычисляется).
    // Возвращает функцию обновления позиции handle, чтобы update() мог его двигать.
    const handleRefs = {};
    function makeHandle(name, p, onChg) {
      const h = svgEl('circle', { class: 'drag-handle', cx: p.x, cy: p.y, r: 8 });
      svg.appendChild(h);
      handleRefs[name] = h;
      makeDraggable(svg, h, (pt) => {
        const cp = { x: clamp(pt.x, 40, W - 40), y: clamp(pt.y, 40, H - 40) };
        h.setAttribute('cx', cp.x);
        h.setAttribute('cy', cp.y);
        onChg(cp);
      });
      return h;
    }

    const readout = root.querySelector('.widget-readout');
    const readAB = readout.querySelector('[data-r="AB"]');
    const readBC = readout.querySelector('[data-r="BC"]');
    const readAC = readout.querySelector('[data-r="AC"]');
    const readBD = readout.querySelector('[data-r="BD"]');

    function update() {
      D = { x: C.x + (A.x - B.x), y: C.y + (A.y - B.y) };
      sides.setAttribute('points', `${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y} ${D.x},${D.y}`);
      diag1.setAttribute('x1', A.x); diag1.setAttribute('y1', A.y);
      diag1.setAttribute('x2', C.x); diag1.setAttribute('y2', C.y);
      diag2.setAttribute('x1', B.x); diag2.setAttribute('y1', B.y);
      diag2.setAttribute('x2', D.x); diag2.setAttribute('y2', D.y);
      // Центр (точка пересечения диагоналей)
      const cx = (A.x + C.x) / 2, cy = (A.y + C.y) / 2;
      center.setAttribute('cx', cx);
      center.setAttribute('cy', cy);
      // Метки — с большим отступом от точек, чтобы не наезжали и не обрезались
      labels.A.setAttribute('x', A.x - 22); labels.A.setAttribute('y', A.y + 16);
      labels.B.setAttribute('x', B.x - 18); labels.B.setAttribute('y', B.y - 10);
      labels.C.setAttribute('x', C.x + 14); labels.C.setAttribute('y', C.y - 10);
      labels.D.setAttribute('x', D.x + 14); labels.D.setAttribute('y', D.y + 18);
      // Расчёты — в условных единицах (1 ед = 40 пикселей)
      const ab = dist(A, B) / 40;
      const bc = dist(B, C) / 40;
      const ac = dist(A, C) / 40;
      const bd = dist(B, D) / 40;
      rk(readAB, `|AB| = ${fmt(ab)}`);
      rk(readBC, `|BC| = ${fmt(bc)}`);
      rk(readAC, `|AC| = ${fmt(ac)}`);
      rk(readBD, `|BD| = ${fmt(bd)}`);
    }

    makeHandle('A', A, (p) => { A = p; update(); });
    makeHandle('B', B, (p) => { B = p; update(); });
    makeHandle('C', C, (p) => { C = p; update(); });
    update();
  }

  // ====================================================================
  // 2. w-trapezoid-midline — равнобедренная трапеция со средней линией
  // ====================================================================
  function initTrapezoid(root) {
    const svg = root.querySelector('svg');
    const W = 560, H = 320;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    const sliderA = root.querySelector('[data-slider="a"]');
    const sliderB = root.querySelector('[data-slider="b"]');
    const sliderH = root.querySelector('[data-slider="h"]');

    const trapShape = svgEl('polygon', { class: 'svg-fill' });
    const midline = svgEl('line', { class: 'svg-accent', 'stroke-width': 3 });
    const heightLine = svgEl('line', { class: 'svg-dashed' });
    svg.appendChild(trapShape);
    svg.appendChild(midline);
    svg.appendChild(heightLine);

    const labelA = svgEl('text', { class: 'svg-label' });
    const labelB = svgEl('text', { class: 'svg-label' });
    const labelM = svgEl('text', { class: 'svg-label-accent' });
    const labelH = svgEl('text', { class: 'svg-label' });
    svg.appendChild(labelA);
    svg.appendChild(labelB);
    svg.appendChild(labelM);
    svg.appendChild(labelH);

    const readM = root.querySelector('[data-r="m"]');
    const readS = root.querySelector('[data-r="s"]');

    function update() {
      const a = +sliderA.value;  // нижнее основание, ед
      const b = +sliderB.value;  // верхнее основание, ед
      const h = +sliderH.value;  // высота, ед
      const k = 35;              // пикселей на единицу
      const cx = W / 2;
      const yBase = H - 50;
      const yTop = yBase - h * k;
      const aW = a * k, bW = b * k;
      const A = { x: cx - aW/2, y: yBase };
      const Bp = { x: cx + aW/2, y: yBase };
      const C = { x: cx + bW/2, y: yTop };
      const Dp = { x: cx - bW/2, y: yTop };
      trapShape.setAttribute('points', `${A.x},${A.y} ${Bp.x},${Bp.y} ${C.x},${C.y} ${Dp.x},${Dp.y}`);
      // Средняя линия
      const my = (yBase + yTop) / 2;
      const mW = ((a + b) / 2) * k;
      midline.setAttribute('x1', cx - mW/2); midline.setAttribute('y1', my);
      midline.setAttribute('x2', cx + mW/2); midline.setAttribute('y2', my);
      // Высота
      heightLine.setAttribute('x1', cx); heightLine.setAttribute('y1', yBase);
      heightLine.setAttribute('x2', cx); heightLine.setAttribute('y2', yTop);
      // Метки
      labelA.setAttribute('x', cx); labelA.setAttribute('y', yBase + 22);
      labelA.setAttribute('text-anchor', 'middle');
      labelA.textContent = `a = ${a}`;
      labelB.setAttribute('x', cx); labelB.setAttribute('y', yTop - 8);
      labelB.setAttribute('text-anchor', 'middle');
      labelB.textContent = `b = ${b}`;
      labelM.setAttribute('x', cx + mW/2 + 8); labelM.setAttribute('y', my + 5);
      labelM.textContent = `m = ${fmt((a+b)/2)}`;
      // Подпись высоты — в нижней половине, между средней линией и основанием,
      // чтобы не наезжать на m
      labelH.setAttribute('x', cx + 8);
      labelH.setAttribute('y', yBase - (h * k) / 4);
      labelH.textContent = `h = ${h}`;
      // Формулы
      rk(readM, `m = \\frac{a+b}{2} = \\frac{${a}+${b}}{2} = ${fmt((a+b)/2)}`);
      rk(readS, `S = \\frac{(a+b)\\,h}{2} = ${fmt((a+b)*h/2)}`);
    }

    [sliderA, sliderB, sliderH].forEach(s => s.addEventListener('input', update));
    update();
  }

  // ====================================================================
  // 3. w-rhombus-area-diagonals — ромб через диагонали
  // ====================================================================
  function initRhombus(root) {
    const svg = root.querySelector('svg');
    const W = 480, H = 360;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    const cx = W / 2, cy = H / 2;
    let d1Half = 100;  // половина горизонтальной диагонали
    let d2Half = 130;  // половина вертикальной диагонали

    const rhombus = svgEl('polygon', { class: 'svg-fill' });
    const diag1 = svgEl('line', { class: 'svg-dashed' });
    const diag2 = svgEl('line', { class: 'svg-dashed' });
    svg.appendChild(rhombus);
    svg.appendChild(diag1);
    svg.appendChild(diag2);

    const h1 = svgEl('circle', { class: 'drag-handle', r: 8 });
    const h2 = svgEl('circle', { class: 'drag-handle', r: 8 });
    svg.appendChild(h1);
    svg.appendChild(h2);

    const labelD1 = svgEl('text', { class: 'svg-label-accent' });
    const labelD2 = svgEl('text', { class: 'svg-label-accent' });
    svg.appendChild(labelD1);
    svg.appendChild(labelD2);

    const readD1 = root.querySelector('[data-r="d1"]');
    const readD2 = root.querySelector('[data-r="d2"]');
    const readS = root.querySelector('[data-r="s"]');

    function update() {
      rhombus.setAttribute('points',
        `${cx-d1Half},${cy} ${cx},${cy-d2Half} ${cx+d1Half},${cy} ${cx},${cy+d2Half}`);
      diag1.setAttribute('x1', cx-d1Half); diag1.setAttribute('y1', cy);
      diag1.setAttribute('x2', cx+d1Half); diag1.setAttribute('y2', cy);
      diag2.setAttribute('x1', cx); diag2.setAttribute('y1', cy-d2Half);
      diag2.setAttribute('x2', cx); diag2.setAttribute('y2', cy+d2Half);
      h1.setAttribute('cx', cx+d1Half); h1.setAttribute('cy', cy);
      h2.setAttribute('cx', cx); h2.setAttribute('cy', cy-d2Half);
      labelD1.setAttribute('x', cx+d1Half+10); labelD1.setAttribute('y', cy+5);
      labelD1.textContent = 'd₁/2';
      labelD2.setAttribute('x', cx+6); labelD2.setAttribute('y', cy-d2Half-6);
      labelD2.textContent = 'd₂/2';

      const d1 = (d1Half * 2) / 30;  // 30 пикс/ед
      const d2 = (d2Half * 2) / 30;
      rk(readD1, `d_1 = ${fmt(d1)}`);
      rk(readD2, `d_2 = ${fmt(d2)}`);
      rk(readS, `S = \\frac{1}{2}\\,d_1 d_2 = ${fmt(d1*d2/2)}`);
    }

    makeDraggable(svg, h1, (pt) => {
      d1Half = clamp(pt.x - cx, 20, W/2 - 20);
      update();
    });
    makeDraggable(svg, h2, (pt) => {
      d2Half = clamp(cy - pt.y, 20, H/2 - 20);
      update();
    });
    update();
  }

  // ====================================================================
  // 4. w-pythagoras-proof — три квадрата на сторонах прямоугольного треугольника
  // ====================================================================
  function initPythagoras(root) {
    const svg = root.querySelector('svg');
    const W = 560, H = 440;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    const sliderA = root.querySelector('[data-slider="a"]');
    const sliderB = root.querySelector('[data-slider="b"]');
    const k = 22;  // пикс/ед

    // Прямой угол P1 (правый нижний угол треугольника).
    // Катет a — вертикальный, идёт вверх от P1 до P2.
    // Катет b — горизонтальный, идёт влево от P1 до P3.
    // Гипотенуза от P2 до P3.
    // P1 расположен так, чтобы при максимальных a=b=6 всё уместилось в [0,W]x[0,H].

    // Цвета: a² — светло-синий, b² — синий, c² — насыщенный синий с лёгкой обводкой.
    const sqA = svgEl('rect', { fill: '#cdd9f0', stroke: '#1a3a8e', 'stroke-width': 1.5 });
    const sqB = svgEl('rect', { fill: '#a3b8e0', stroke: '#1a3a8e', 'stroke-width': 1.5 });
    const sqC = svgEl('polygon', { fill: '#6f8bcc', stroke: '#1a3a8e', 'stroke-width': 1.5 });
    const triangle = svgEl('polygon', { fill: '#ffffff', stroke: '#111', 'stroke-width': 1.5 });
    svg.appendChild(sqA);
    svg.appendChild(sqB);
    svg.appendChild(sqC);
    svg.appendChild(triangle);

    // Маркер прямого угла (квадратик в углу)
    const rightAngleMark = svgEl('path', { fill: 'none', stroke: '#111', 'stroke-width': 1.2 });
    svg.appendChild(rightAngleMark);

    function mkLabel() {
      const t = svgEl('text', { 'text-anchor': 'middle', class: 'svg-label-accent', 'font-size': 16, fill: '#0d1b3d' });
      svg.appendChild(t);
      return t;
    }
    const labelA = mkLabel();
    const labelB = mkLabel();
    const labelC = mkLabel();

    const readA = root.querySelector('[data-r="a"]');
    const readB = root.querySelector('[data-r="b"]');
    const readC = root.querySelector('[data-r="c"]');
    const readSum = root.querySelector('[data-r="sum"]');

    function update() {
      const a = +sliderA.value;
      const b = +sliderB.value;
      const aP = a * k, bP = b * k;
      const c2 = a*a + b*b;
      const c = Math.sqrt(c2);
      const cP = c * k;

      // Центрируем композицию вокруг точки (380, 280)
      const P1 = { x: 380, y: 280 };               // прямой угол
      const P2 = { x: P1.x, y: P1.y - aP };        // верхняя вершина (конец катета a)
      const P3 = { x: P1.x - bP, y: P1.y };        // левая вершина (конец катета b)

      triangle.setAttribute('points', `${P1.x},${P1.y} ${P2.x},${P2.y} ${P3.x},${P3.y}`);

      // Квадрат на катете a — справа от вертикального катета
      sqA.setAttribute('x', P1.x);
      sqA.setAttribute('y', P2.y);
      sqA.setAttribute('width', aP);
      sqA.setAttribute('height', aP);

      // Квадрат на катете b — снизу от горизонтального катета
      sqB.setAttribute('x', P3.x);
      sqB.setAttribute('y', P1.y);
      sqB.setAttribute('width', bP);
      sqB.setAttribute('height', bP);

      // Квадрат на гипотенузе — наружу от треугольника (влево-вверх).
      // Вектор гипотенузы v = (dx, dy) уже длиной cP пикселей.
      // Перпендикуляр такой же длины: (-dy, dx) указывает наружу (противоположно P1).
      const dx = P3.x - P2.x;  // = -bP
      const dy = P3.y - P2.y;  // = +aP
      const P4 = { x: P2.x - dy, y: P2.y + dx };
      const P5 = { x: P3.x - dy, y: P3.y + dx };
      sqC.setAttribute('points', `${P2.x},${P2.y} ${P3.x},${P3.y} ${P5.x},${P5.y} ${P4.x},${P4.y}`);

      // Маркер прямого угла
      const mSize = 12;
      rightAngleMark.setAttribute('d',
        `M ${P1.x - mSize} ${P1.y} L ${P1.x - mSize} ${P1.y - mSize} L ${P1.x} ${P1.y - mSize}`);

      // Метки на квадратах (в центре каждого)
      labelA.setAttribute('x', P1.x + aP/2);
      labelA.setAttribute('y', P2.y + aP/2 + 5);
      labelA.textContent = `a² = ${a*a}`;
      labelB.setAttribute('x', P3.x + bP/2);
      labelB.setAttribute('y', P1.y + bP/2 + 5);
      labelB.textContent = `b² = ${b*b}`;
      const cCx = (P2.x + P3.x + P5.x + P4.x) / 4;
      const cCy = (P2.y + P3.y + P5.y + P4.y) / 4;
      labelC.setAttribute('x', cCx);
      labelC.setAttribute('y', cCy + 5);
      labelC.textContent = `c² = ${c2}`;

      // Формулы
      rk(readA, `a^2 = ${a*a}`);
      rk(readB, `b^2 = ${b*b}`);
      rk(readC, `c^2 = ${c2}`);
      rk(readSum, `a^2 + b^2 = ${a*a} + ${b*b} = ${c2} = c^2`);
    }

    [sliderA, sliderB].forEach(s => s.addEventListener('input', update));
    update();
  }

  // ====================================================================
  // 5. w-similarity-coefficient — подобие и отношение площадей
  // ====================================================================
  function initSimilarity(root) {
    const svg = root.querySelector('svg');
    const W = 560, H = 320;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    const sliderK = root.querySelector('[data-slider="k"]');

    const triSmall = svgEl('polygon', { class: 'svg-stroke', fill: '#e8edf8', 'fill-opacity': 0.6 });
    const triBig = svgEl('polygon', { class: 'svg-accent', fill: '#1a3a8e', 'fill-opacity': 0.15 });
    svg.appendChild(triBig);
    svg.appendChild(triSmall);

    const labelSmall = svgEl('text', { class: 'svg-label', 'text-anchor': 'middle' });
    const labelBig = svgEl('text', { class: 'svg-label-accent', 'text-anchor': 'middle' });
    svg.appendChild(labelSmall);
    svg.appendChild(labelBig);

    const readK = root.querySelector('[data-r="k"]');
    const readSides = root.querySelector('[data-r="sides"]');
    const readArea = root.querySelector('[data-r="area"]');

    function update() {
      const k = +sliderK.value;
      // Маленький треугольник: фиксированный, в левой части
      const baseSize = 60;
      const sx = 80, sy = 220;
      const small = [
        { x: sx, y: sy },
        { x: sx + baseSize, y: sy },
        { x: sx + baseSize*0.6, y: sy - baseSize*0.9 }
      ];
      // Большой: правая часть, масштаб k
      const bx = 280, by = 290;
      const big = small.map(p => ({
        x: bx + (p.x - sx) * k,
        y: by + (p.y - sy) * k
      }));
      triSmall.setAttribute('points', small.map(p => `${p.x},${p.y}`).join(' '));
      triBig.setAttribute('points', big.map(p => `${p.x},${p.y}`).join(' '));
      labelSmall.setAttribute('x', sx + baseSize/2); labelSmall.setAttribute('y', sy + 18);
      labelSmall.textContent = 'a';
      labelBig.setAttribute('x', bx + baseSize*k/2); labelBig.setAttribute('y', by + 18);
      labelBig.textContent = `k·a`;
      rk(readK, `k = ${fmt(k)}`);
      rk(readSides, `\\frac{a_2}{a_1} = k = ${fmt(k)}`);
      rk(readArea, `\\frac{S_2}{S_1} = k^2 = ${fmt(k*k)}`);
    }

    sliderK.addEventListener('input', update);
    update();
  }

  // ====================================================================
  // 6. w-medians-centroid — три медианы, центроид 2:1
  // ====================================================================
  function initMedians(root) {
    const svg = root.querySelector('svg');
    const W = 540, H = 360;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    let A = { x: 120, y: 300 };
    let B = { x: 440, y: 320 };
    let C = { x: 260, y: 60 };

    const triangle = svgEl('polygon', { class: 'svg-stroke', fill: '#fafbff' });
    svg.appendChild(triangle);

    const medians = [
      svgEl('line', { class: 'svg-accent', 'stroke-width': 1.5 }),
      svgEl('line', { class: 'svg-accent', 'stroke-width': 1.5 }),
      svgEl('line', { class: 'svg-accent', 'stroke-width': 1.5 }),
    ];
    medians.forEach(m => svg.appendChild(m));

    const midpoints = [
      svgEl('circle', { r: 3, fill: '#1a3a8e' }),
      svgEl('circle', { r: 3, fill: '#1a3a8e' }),
      svgEl('circle', { r: 3, fill: '#1a3a8e' }),
    ];
    midpoints.forEach(m => svg.appendChild(m));

    const centroidEl = svgEl('circle', { r: 6, fill: '#1a3a8e', stroke: 'white', 'stroke-width': 2 });
    svg.appendChild(centroidEl);

    const centroidLabel = svgEl('text', { class: 'svg-label-accent' });
    centroidLabel.textContent = 'M (центроид)';
    svg.appendChild(centroidLabel);

    const handles = {};
    ['A','B','C'].forEach(n => {
      handles[n] = svgEl('circle', { class: 'drag-handle', r: 8 });
      svg.appendChild(handles[n]);
    });

    const readRatio = root.querySelector('[data-r="ratio"]');

    function update() {
      triangle.setAttribute('points', `${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y}`);
      // Середины сторон
      const Ma = { x: (B.x + C.x) / 2, y: (B.y + C.y) / 2 };
      const Mb = { x: (A.x + C.x) / 2, y: (A.y + C.y) / 2 };
      const Mc = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
      // Медианы
      medians[0].setAttribute('x1', A.x); medians[0].setAttribute('y1', A.y);
      medians[0].setAttribute('x2', Ma.x); medians[0].setAttribute('y2', Ma.y);
      medians[1].setAttribute('x1', B.x); medians[1].setAttribute('y1', B.y);
      medians[1].setAttribute('x2', Mb.x); medians[1].setAttribute('y2', Mb.y);
      medians[2].setAttribute('x1', C.x); medians[2].setAttribute('y1', C.y);
      medians[2].setAttribute('x2', Mc.x); medians[2].setAttribute('y2', Mc.y);
      midpoints[0].setAttribute('cx', Ma.x); midpoints[0].setAttribute('cy', Ma.y);
      midpoints[1].setAttribute('cx', Mb.x); midpoints[1].setAttribute('cy', Mb.y);
      midpoints[2].setAttribute('cx', Mc.x); midpoints[2].setAttribute('cy', Mc.y);
      // Центроид (среднее арифметическое вершин)
      const M = { x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 };
      centroidEl.setAttribute('cx', M.x);
      centroidEl.setAttribute('cy', M.y);
      centroidLabel.setAttribute('x', M.x + 10);
      centroidLabel.setAttribute('y', M.y - 8);
      // Handles
      handles.A.setAttribute('cx', A.x); handles.A.setAttribute('cy', A.y);
      handles.B.setAttribute('cx', B.x); handles.B.setAttribute('cy', B.y);
      handles.C.setAttribute('cx', C.x); handles.C.setAttribute('cy', C.y);
      // Проверка отношения
      const AM = dist(A, M);
      const MMa = dist(M, Ma);
      const ratio = AM / MMa;
      rk(readRatio, `\\frac{AM}{MM_a} = ${fmt(ratio)}\\ \\approx\\ 2:1`);
    }

    function bindHandle(name, getP, setP) {
      makeDraggable(svg, handles[name], (pt) => {
        const cp = { x: clamp(pt.x, 20, W-20), y: clamp(pt.y, 20, H-20) };
        setP(cp);
        update();
      });
    }
    bindHandle('A', () => A, (p) => A = p);
    bindHandle('B', () => B, (p) => B = p);
    bindHandle('C', () => C, (p) => C = p);
    update();
  }

  // ====================================================================
  // 7. w-trig-unit-triangle — sin/cos/tg при перетаскивании угла
  // ====================================================================
  function initTrig(root) {
    const svg = root.querySelector('svg');
    const W = 480, H = 360;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    const O = { x: 80, y: 300 };   // вершина прямого угла (низ-лево)
    const R = 240;                  // длина гипотенузы

    let alpha = 30 * RAD;

    const triangle = svgEl('polygon', { class: 'svg-stroke', fill: '#fafbff' });
    svg.appendChild(triangle);

    // Дуга угла
    const arc = svgEl('path', { class: 'svg-accent', 'stroke-width': 1.5, fill: 'none' });
    svg.appendChild(arc);

    const labelAlpha = svgEl('text', { class: 'svg-label-accent' });
    svg.appendChild(labelAlpha);
    const labelA = svgEl('text', { class: 'svg-label' });
    svg.appendChild(labelA);
    const labelB = svgEl('text', { class: 'svg-label' });
    svg.appendChild(labelB);
    const labelC = svgEl('text', { class: 'svg-label' });
    svg.appendChild(labelC);

    const handle = svgEl('circle', { class: 'drag-handle', r: 9 });
    svg.appendChild(handle);

    const readAlpha = root.querySelector('[data-r="alpha"]');
    const readSin = root.querySelector('[data-r="sin"]');
    const readCos = root.querySelector('[data-r="cos"]');
    const readTg = root.querySelector('[data-r="tg"]');
    const readId = root.querySelector('[data-r="id"]');

    function update() {
      // Вершина с углом α — это O. Прилежащий катет — горизонтальный.
      // Противолежащий катет — вертикальный.
      const C = { x: O.x + R * Math.cos(alpha), y: O.y - R * Math.sin(alpha) };
      const B = { x: C.x, y: O.y };  // вершина прямого угла
      triangle.setAttribute('points', `${O.x},${O.y} ${B.x},${B.y} ${C.x},${C.y}`);
      // Дуга для угла α
      const ar = 38;
      const arcEnd = { x: O.x + ar * Math.cos(alpha), y: O.y - ar * Math.sin(alpha) };
      arc.setAttribute('d', `M ${O.x + ar} ${O.y} A ${ar} ${ar} 0 0 0 ${arcEnd.x} ${arcEnd.y}`);
      // Метки
      labelAlpha.setAttribute('x', O.x + ar + 6);
      labelAlpha.setAttribute('y', O.y - 10);
      labelAlpha.textContent = `α = ${fmt(alpha * DEG, 1)}°`;
      labelA.setAttribute('x', (O.x + B.x) / 2);
      labelA.setAttribute('y', O.y + 18);
      labelA.setAttribute('text-anchor', 'middle');
      labelA.textContent = 'прилежащий (cos α)';
      labelB.setAttribute('x', B.x + 8);
      labelB.setAttribute('y', (O.y + C.y) / 2);
      labelB.textContent = 'противолежащий (sin α)';
      labelC.setAttribute('x', (O.x + C.x) / 2 - 30);
      labelC.setAttribute('y', (O.y + C.y) / 2 - 8);
      labelC.textContent = '';
      // Handle на гипотенузе (точка C)
      handle.setAttribute('cx', C.x);
      handle.setAttribute('cy', C.y);
      // Значения
      const s = Math.sin(alpha), c = Math.cos(alpha), t = Math.tan(alpha);
      rk(readAlpha, `\\alpha = ${fmt(alpha * DEG, 1)}°`);
      rk(readSin, `\\sin\\alpha = ${fmt(s, 3)}`);
      rk(readCos, `\\cos\\alpha = ${fmt(c, 3)}`);
      rk(readTg, `\\operatorname{tg}\\alpha = ${fmt(t, 3)}`);
      rk(readId, `\\sin^2\\alpha + \\cos^2\\alpha = ${fmt(s*s + c*c, 4)}\\ \\checkmark`);
    }

    makeDraggable(svg, handle, (pt) => {
      const dx = pt.x - O.x;
      const dy = O.y - pt.y;
      let a = Math.atan2(dy, dx);
      a = clamp(a, 1 * RAD, 89 * RAD);  // только острые углы
      alpha = a;
      update();
    });
    update();
  }

  // ====================================================================
  // 8. w-inscribed-angle — вписанный угол = половина центрального
  // ====================================================================
  function initInscribedAngle(root) {
    const svg = root.querySelector('svg');
    const W = 480, H = 360;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    const O = { x: 240, y: 180 };
    const R = 140;

    // Точки A и B на окружности — концы хорды (фиксированные)
    let aAngle = 200 * RAD;
    let bAngle = -20 * RAD;
    // Вершина V вписанного угла — на дуге не между A и B
    let vAngle = 90 * RAD;

    const circle = svgEl('circle', { class: 'svg-stroke', fill: 'none', cx: O.x, cy: O.y, r: R });
    svg.appendChild(circle);

    const centerDot = svgEl('circle', { r: 3, fill: '#1a3a8e', cx: O.x, cy: O.y });
    svg.appendChild(centerDot);

    // Центральный угол: OA, OB
    const oa = svgEl('line', { class: 'svg-dashed' });
    const ob = svgEl('line', { class: 'svg-dashed' });
    svg.appendChild(oa); svg.appendChild(ob);

    // Вписанный угол: VA, VB
    const va = svgEl('line', { class: 'svg-accent', 'stroke-width': 2 });
    const vb = svgEl('line', { class: 'svg-accent', 'stroke-width': 2 });
    svg.appendChild(va); svg.appendChild(vb);

    // Хорда AB
    const ab = svgEl('line', { class: 'svg-stroke', 'stroke-width': 1, stroke: '#999' });
    svg.appendChild(ab);

    const labelV = svgEl('text', { class: 'svg-label-accent' });
    labelV.textContent = 'V';
    svg.appendChild(labelV);
    const labelA = svgEl('text', { class: 'svg-label' });
    labelA.textContent = 'A';
    svg.appendChild(labelA);
    const labelB = svgEl('text', { class: 'svg-label' });
    labelB.textContent = 'B';
    svg.appendChild(labelB);

    const handle = svgEl('circle', { class: 'drag-handle', r: 9 });
    svg.appendChild(handle);

    const readCentral = root.querySelector('[data-r="central"]');
    const readInscribed = root.querySelector('[data-r="inscribed"]');
    const readRel = root.querySelector('[data-r="rel"]');

    function pt(angle) {
      return { x: O.x + R * Math.cos(angle), y: O.y - R * Math.sin(angle) };
    }

    function update() {
      const A = pt(aAngle);
      const B = pt(bAngle);
      const V = pt(vAngle);
      oa.setAttribute('x1', O.x); oa.setAttribute('y1', O.y);
      oa.setAttribute('x2', A.x); oa.setAttribute('y2', A.y);
      ob.setAttribute('x1', O.x); ob.setAttribute('y1', O.y);
      ob.setAttribute('x2', B.x); ob.setAttribute('y2', B.y);
      va.setAttribute('x1', V.x); va.setAttribute('y1', V.y);
      va.setAttribute('x2', A.x); va.setAttribute('y2', A.y);
      vb.setAttribute('x1', V.x); vb.setAttribute('y1', V.y);
      vb.setAttribute('x2', B.x); vb.setAttribute('y2', B.y);
      ab.setAttribute('x1', A.x); ab.setAttribute('y1', A.y);
      ab.setAttribute('x2', B.x); ab.setAttribute('y2', B.y);
      handle.setAttribute('cx', V.x);
      handle.setAttribute('cy', V.y);
      labelV.setAttribute('x', V.x + 10);
      labelV.setAttribute('y', V.y - 4);
      labelA.setAttribute('x', A.x - 16);
      labelA.setAttribute('y', A.y + 16);
      labelB.setAttribute('x', B.x + 10);
      labelB.setAttribute('y', B.y + 4);
      // Углы
      // Центральный угол — угол AOB, измеряем дугу AB не содержащую V
      // Для простоты — берём абсолютную дельту, выбирая дугу не содержащую V
      let central = Math.abs(aAngle - bAngle);
      while (central > Math.PI*2) central -= Math.PI*2;
      while (central < 0) central += Math.PI*2;
      // V должен быть на ДОЛЬШЕЙ дуге, если центральный угол < π,
      // или на МЕНЬШЕЙ если > π. Для нашей конфигурации V наверху, A-B внизу.
      // Считаем центральный угол как угол по короткой дуге (≤ π)
      let cAngle = Math.min(central, 2*Math.PI - central);
      // Вписанный угол — угол при V между VA и VB
      const v1 = { x: A.x - V.x, y: A.y - V.y };
      const v2 = { x: B.x - V.x, y: B.y - V.y };
      const dot = v1.x*v2.x + v1.y*v2.y;
      const m1 = Math.sqrt(v1.x*v1.x + v1.y*v1.y);
      const m2 = Math.sqrt(v2.x*v2.x + v2.y*v2.y);
      const inscribed = Math.acos(clamp(dot / (m1*m2), -1, 1));
      rk(readCentral, `\\angle AOB = ${fmt(cAngle * DEG, 1)}°`);
      rk(readInscribed, `\\angle AVB = ${fmt(inscribed * DEG, 1)}°`);
      rk(readRel, `\\frac{\\angle AOB}{\\angle AVB} = ${fmt(cAngle / inscribed, 2)}`);
    }

    makeDraggable(svg, handle, (pt) => {
      const dx = pt.x - O.x;
      const dy = O.y - pt.y;
      let a = Math.atan2(dy, dx);
      // Ограничиваем V на верхнюю дугу (между aAngle и bAngle на длинной дуге, для нашего случая — верх)
      // aAngle = 200°, bAngle = -20° (или 340°). Длинная дуга — через 90°. Ограничиваем V в [bAngle+10°, aAngle-10°] (верхняя дуга, обходящая 90°)
      // Это значит: a в диапазоне (-20°+5°, 200°-5°) = (-15°, 195°), но проходить через 90°
      let aDeg = a * DEG;
      if (aDeg < -10) aDeg = -10;
      if (aDeg > 190) aDeg = 190;
      vAngle = aDeg * RAD;
      update();
    });
    update();
  }

  // ====================================================================
  // 9. w-chord-products — AP·PB = CP·PD
  // ====================================================================
  function initChordProducts(root) {
    const svg = root.querySelector('svg');
    const W = 480, H = 380;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    const O = { x: 240, y: 190 };
    const R = 150;

    // Две хорды: AB и CD, пересекающиеся в точке P
    let aAngle = 160 * RAD;
    let bAngle = -30 * RAD;
    let cAngle = 80 * RAD;
    let dAngle = -120 * RAD;

    const circle = svgEl('circle', { class: 'svg-stroke', fill: 'none', cx: O.x, cy: O.y, r: R });
    svg.appendChild(circle);

    const chord1 = svgEl('line', { class: 'svg-stroke', 'stroke-width': 2 });
    const chord2 = svgEl('line', { class: 'svg-stroke', 'stroke-width': 2 });
    svg.appendChild(chord1); svg.appendChild(chord2);

    const intersect = svgEl('circle', { r: 4, fill: '#1a3a8e' });
    svg.appendChild(intersect);

    const labels = {};
    ['A','B','C','D','P'].forEach(n => {
      labels[n] = svgEl('text', { class: 'svg-label-accent' });
      labels[n].textContent = n;
      svg.appendChild(labels[n]);
    });

    const handles = {};
    ['A','B','C','D'].forEach(n => {
      handles[n] = svgEl('circle', { class: 'drag-handle', r: 8 });
      svg.appendChild(handles[n]);
    });

    const readAP = root.querySelector('[data-r="ap_pb"]');
    const readCP = root.querySelector('[data-r="cp_pd"]');
    const readEq = root.querySelector('[data-r="eq"]');

    function pt(angle) {
      return { x: O.x + R * Math.cos(angle), y: O.y - R * Math.sin(angle) };
    }

    function intersection(p1, p2, p3, p4) {
      const x1 = p1.x, y1 = p1.y, x2 = p2.x, y2 = p2.y;
      const x3 = p3.x, y3 = p3.y, x4 = p4.x, y4 = p4.y;
      const denom = (x1-x2)*(y3-y4) - (y1-y2)*(x3-x4);
      if (Math.abs(denom) < 1e-9) return null;
      const t = ((x1-x3)*(y3-y4) - (y1-y3)*(x3-x4)) / denom;
      return { x: x1 + t*(x2-x1), y: y1 + t*(y2-y1) };
    }

    function update() {
      const A = pt(aAngle), B = pt(bAngle), C = pt(cAngle), D = pt(dAngle);
      chord1.setAttribute('x1', A.x); chord1.setAttribute('y1', A.y);
      chord1.setAttribute('x2', B.x); chord1.setAttribute('y2', B.y);
      chord2.setAttribute('x1', C.x); chord2.setAttribute('y1', C.y);
      chord2.setAttribute('x2', D.x); chord2.setAttribute('y2', D.y);
      handles.A.setAttribute('cx', A.x); handles.A.setAttribute('cy', A.y);
      handles.B.setAttribute('cx', B.x); handles.B.setAttribute('cy', B.y);
      handles.C.setAttribute('cx', C.x); handles.C.setAttribute('cy', C.y);
      handles.D.setAttribute('cx', D.x); handles.D.setAttribute('cy', D.y);
      labels.A.setAttribute('x', A.x - 18); labels.A.setAttribute('y', A.y);
      labels.B.setAttribute('x', B.x + 10); labels.B.setAttribute('y', B.y);
      labels.C.setAttribute('x', C.x); labels.C.setAttribute('y', C.y - 10);
      labels.D.setAttribute('x', D.x - 6); labels.D.setAttribute('y', D.y + 18);
      const P = intersection(A, B, C, D);
      if (P) {
        intersect.setAttribute('cx', P.x);
        intersect.setAttribute('cy', P.y);
        labels.P.setAttribute('x', P.x + 8); labels.P.setAttribute('y', P.y - 8);
        const ap = dist(A, P) / 30;
        const pb = dist(P, B) / 30;
        const cp = dist(C, P) / 30;
        const pd = dist(P, D) / 30;
        rk(readAP, `AP \\cdot PB = ${fmt(ap)} \\cdot ${fmt(pb)} = ${fmt(ap*pb, 2)}`);
        rk(readCP, `CP \\cdot PD = ${fmt(cp)} \\cdot ${fmt(pd)} = ${fmt(cp*pd, 2)}`);
        rk(readEq, `\\frac{AP \\cdot PB}{CP \\cdot PD} = ${fmt((ap*pb)/(cp*pd), 2)}`);
      }
    }

    function bindAngle(name, getA, setA) {
      makeDraggable(svg, handles[name], (p) => {
        const dx = p.x - O.x, dy = O.y - p.y;
        setA(Math.atan2(dy, dx));
        update();
      });
    }
    bindAngle('A', () => aAngle, (a) => aAngle = a);
    bindAngle('B', () => bAngle, (a) => bAngle = a);
    bindAngle('C', () => cAngle, (a) => cAngle = a);
    bindAngle('D', () => dAngle, (a) => dAngle = a);
    update();
  }

  // ====================================================================
  // 10. w-tangent-segments — равенство отрезков касательных
  // ====================================================================
  function initTangentSegments(root) {
    const svg = root.querySelector('svg');
    const W = 480, H = 340;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    const O = { x: 160, y: 170 };
    const R = 80;
    let P = { x: 380, y: 170 };

    const circle = svgEl('circle', { class: 'svg-stroke', fill: 'none', cx: O.x, cy: O.y, r: R });
    svg.appendChild(circle);

    const centerDot = svgEl('circle', { r: 3, fill: '#1a3a8e', cx: O.x, cy: O.y });
    svg.appendChild(centerDot);

    // Касательная — это прямая. Рисуем три сегмента на каждую:
    // 1) faded-продолжение «до» точки касания (за точку P в обратную сторону)
    // 2) основной отрезок от P до точки касания (плотный)
    // 3) faded-продолжение «после» точки касания (для эффекта прямой)
    const t1Pre  = svgEl('line', { stroke: '#1a3a8e', 'stroke-width': 1, 'stroke-opacity': 0.25 });
    const t1Main = svgEl('line', { stroke: '#1a3a8e', 'stroke-width': 2 });
    const t1Post = svgEl('line', { stroke: '#1a3a8e', 'stroke-width': 1, 'stroke-opacity': 0.25 });
    const t2Pre  = svgEl('line', { stroke: '#1a3a8e', 'stroke-width': 1, 'stroke-opacity': 0.25 });
    const t2Main = svgEl('line', { stroke: '#1a3a8e', 'stroke-width': 2 });
    const t2Post = svgEl('line', { stroke: '#1a3a8e', 'stroke-width': 1, 'stroke-opacity': 0.25 });
    const op = svgEl('line', { class: 'svg-dashed' });
    svg.appendChild(t1Pre); svg.appendChild(t1Post); svg.appendChild(t1Main);
    svg.appendChild(t2Pre); svg.appendChild(t2Post); svg.appendChild(t2Main);
    svg.appendChild(op);

    const tangentA = svgEl('circle', { r: 4, fill: '#1a3a8e' });
    const tangentB = svgEl('circle', { r: 4, fill: '#1a3a8e' });
    svg.appendChild(tangentA); svg.appendChild(tangentB);

    const handle = svgEl('circle', { class: 'drag-handle', r: 9 });
    svg.appendChild(handle);

    const labelP = svgEl('text', { class: 'svg-label-accent' });
    labelP.textContent = 'P';
    svg.appendChild(labelP);
    const labelA = svgEl('text', { class: 'svg-label-accent' });
    labelA.textContent = 'A';
    svg.appendChild(labelA);
    const labelB = svgEl('text', { class: 'svg-label-accent' });
    labelB.textContent = 'B';
    svg.appendChild(labelB);
    const labelO = svgEl('text', { class: 'svg-label' });
    labelO.textContent = 'O';
    svg.appendChild(labelO);
    labelO.setAttribute('x', O.x - 16);
    labelO.setAttribute('y', O.y + 5);

    const readPA = root.querySelector('[data-r="pa"]');
    const readPB = root.querySelector('[data-r="pb"]');
    const readEq = root.querySelector('[data-r="eq"]');

    function update() {
      const d = dist(O, P);
      if (d <= R + 5) {
        // Слишком близко — отодвигаем
        const ang = Math.atan2(P.y - O.y, P.x - O.x);
        P = { x: O.x + (R + 6) * Math.cos(ang), y: O.y + (R + 6) * Math.sin(ang) };
      }
      const dd = dist(O, P);
      // Точки касания: используем формулу
      const a = Math.acos(R / dd);  // угол между OP и радиусом к точке касания
      const baseAngle = Math.atan2(P.y - O.y, P.x - O.x);
      const A = { x: O.x + R * Math.cos(baseAngle + a), y: O.y + R * Math.sin(baseAngle + a) };
      const B = { x: O.x + R * Math.cos(baseAngle - a), y: O.y + R * Math.sin(baseAngle - a) };

      // Основные сегменты P → точка касания
      t1Main.setAttribute('x1', P.x); t1Main.setAttribute('y1', P.y);
      t1Main.setAttribute('x2', A.x); t1Main.setAttribute('y2', A.y);
      t2Main.setAttribute('x1', P.x); t2Main.setAttribute('y1', P.y);
      t2Main.setAttribute('x2', B.x); t2Main.setAttribute('y2', B.y);

      // Продолжение касательных за точки A и B (на длину PA вперёд) — затухание
      const extend = 0.7;  // продлеваем на 70% длины PA для каждой стороны
      const vAx = A.x - P.x, vAy = A.y - P.y;
      const vBx = B.x - P.x, vBy = B.y - P.y;
      // Post — за точку касания (продолжение наружу от P)
      t1Post.setAttribute('x1', A.x); t1Post.setAttribute('y1', A.y);
      t1Post.setAttribute('x2', A.x + vAx * extend); t1Post.setAttribute('y2', A.y + vAy * extend);
      t2Post.setAttribute('x1', B.x); t2Post.setAttribute('y1', B.y);
      t2Post.setAttribute('x2', B.x + vBx * extend); t2Post.setAttribute('y2', B.y + vBy * extend);
      // Pre — за точку P (в обратную сторону), короткий
      t1Pre.setAttribute('x1', P.x); t1Pre.setAttribute('y1', P.y);
      t1Pre.setAttribute('x2', P.x - vAx * 0.15); t1Pre.setAttribute('y2', P.y - vAy * 0.15);
      t2Pre.setAttribute('x1', P.x); t2Pre.setAttribute('y1', P.y);
      t2Pre.setAttribute('x2', P.x - vBx * 0.15); t2Pre.setAttribute('y2', P.y - vBy * 0.15);

      op.setAttribute('x1', O.x); op.setAttribute('y1', O.y);
      op.setAttribute('x2', P.x); op.setAttribute('y2', P.y);
      tangentA.setAttribute('cx', A.x); tangentA.setAttribute('cy', A.y);
      tangentB.setAttribute('cx', B.x); tangentB.setAttribute('cy', B.y);
      handle.setAttribute('cx', P.x); handle.setAttribute('cy', P.y);

      // Метки A и B — наружу окружности (вдоль радиуса от центра)
      const aOffset = 18;
      const angA = Math.atan2(A.y - O.y, A.x - O.x);
      const angB = Math.atan2(B.y - O.y, B.x - O.x);
      labelA.setAttribute('x', A.x + Math.cos(angA) * aOffset);
      labelA.setAttribute('y', A.y + Math.sin(angA) * aOffset + 4);
      labelB.setAttribute('x', B.x + Math.cos(angB) * aOffset);
      labelB.setAttribute('y', B.y + Math.sin(angB) * aOffset + 4);
      labelP.setAttribute('x', P.x + 14); labelP.setAttribute('y', P.y + 5);

      const pa = dist(P, A) / 30;
      const pb = dist(P, B) / 30;
      rk(readPA, `PA = ${fmt(pa, 3)}`);
      rk(readPB, `PB = ${fmt(pb, 3)}`);
      rk(readEq, `PA - PB = ${fmt(pa - pb, 4)}\\ \\Rightarrow\\ PA = PB`);
    }

    makeDraggable(svg, handle, (pt) => {
      P = { x: clamp(pt.x, 20, W-20), y: clamp(pt.y, 20, H-20) };
      update();
    });
    update();
  }

  // ====================================================================
  // 11. w-fsu-square-sum — геометрическое доказательство (a+b)² = a² + 2ab + b²
  // ====================================================================
  function initFsuSquareSum(root) {
    const svg = root.querySelector('svg');
    const W = 540, H = 400;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    const sliderA = root.querySelector('[data-slider="a"]');
    const sliderB = root.querySelector('[data-slider="b"]');

    const readA = root.querySelector('[data-r="a2"]');
    const readAB = root.querySelector('[data-r="ab"]');
    const readB = root.querySelector('[data-r="b2"]');
    const readSum = root.querySelector('[data-r="sum"]');

    function update() {
      while (svg.firstChild) svg.removeChild(svg.firstChild);

      const a = +sliderA.value;
      const b = +sliderB.value;
      // Подбираем k так, чтобы (a+b) всегда занимала ~80% высоты
      const k = Math.min(34, Math.floor(320 / (a + b)));
      const aP = a * k, bP = b * k;
      const side = aP + bP;
      const ox = (W - side) / 2;
      const oy = (H - side - 30) / 2 + 10;

      // Цвета: a² — насыщенный, b² — светлый, ab — два средних оттенка
      const COL = {
        a2: '#1a3a8e',
        ab: '#7a92c8',
        b2: '#dde4f3',
      };

      function rect(x, y, w, h, fill, stroke) {
        const r = svgEl('rect', {
          x, y, width: w, height: h,
          fill, stroke: stroke || '#0d1b3d', 'stroke-width': 1.5, 'fill-opacity': 0.85
        });
        svg.appendChild(r);
      }
      function text(x, y, content, color) {
        const t = svgEl('text', {
          x, y, 'text-anchor': 'middle',
          'font-family': "'KaTeX_Main', serif",
          'font-size': 16, fill: color || '#fff', 'font-weight': 'bold'
        });
        t.textContent = content;
        svg.appendChild(t);
      }

      // a² — левый верх
      rect(ox, oy, aP, aP, COL.a2);
      // ab (правый верх) — ширина b, высота a
      rect(ox + aP, oy, bP, aP, COL.ab);
      // ab (левый низ) — ширина a, высота b
      rect(ox, oy + aP, aP, bP, COL.ab);
      // b² — правый низ
      rect(ox + aP, oy + aP, bP, bP, COL.b2);

      // Подписи в центре каждой части
      text(ox + aP/2, oy + aP/2 + 5, `a² = ${a*a}`);
      text(ox + aP + bP/2, oy + aP/2 + 5, `ab = ${a*b}`);
      text(ox + aP/2, oy + aP + bP/2 + 5, `ab = ${a*b}`);
      text(ox + aP + bP/2, oy + aP + bP/2 + 5, `b² = ${b*b}`, '#0d1b3d');

      // Внешние размеры (a, b слева; общая сторона a+b снизу)
      const lblStyle = { 'font-family': 'Inter, sans-serif', 'font-size': 13, fill: '#555' };
      function lbl(x, y, content, anchor) {
        const t = svgEl('text', { x, y, 'text-anchor': anchor || 'middle', ...lblStyle });
        t.textContent = content;
        svg.appendChild(t);
      }
      // Метки сторон слева
      lbl(ox - 8, oy + aP/2 + 5, `a = ${a}`, 'end');
      lbl(ox - 8, oy + aP + bP/2 + 5, `b = ${b}`, 'end');
      // Метки снизу
      lbl(ox + aP/2, oy + side + 18, `a = ${a}`);
      lbl(ox + aP + bP/2, oy + side + 18, `b = ${b}`);
      // Общая подпись (a+b) под всем квадратом
      lbl(ox + side/2, oy + side + 38, `сторона большого квадрата = a + b = ${a + b}`);

      // Формулы
      rk(readA, `a^2 = ${a*a}`);
      rk(readAB, `2ab = ${2*a*b}`);
      rk(readB, `b^2 = ${b*b}`);
      rk(readSum, `(a+b)^2 = a^2 + 2ab + b^2 = ${a*a} + ${2*a*b} + ${b*b} = ${(a+b)*(a+b)}`);
    }

    [sliderA, sliderB].forEach(s => s.addEventListener('input', update));
    update();
  }

  // ====================================================================
  // 12. w-discriminant-parabola — парабола и дискриминант
  // ====================================================================
  function initDiscriminant(root) {
    const svg = root.querySelector('svg');
    const W = 560, H = 360;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    const sliderA = root.querySelector('[data-slider="a"]');
    const sliderB = root.querySelector('[data-slider="b"]');
    const sliderC = root.querySelector('[data-slider="c"]');

    const readD = root.querySelector('[data-r="D"]');
    const readX = root.querySelector('[data-r="x"]');
    const readCase = root.querySelector('[data-r="case"]');

    const cx = W / 2, cy = H / 2;
    const scale = 25;

    function plotX(x) { return cx + x * scale; }
    function plotY(y) { return cy - y * scale; }
    function fromX(px) { return (px - cx) / scale; }

    function update() {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      const a = +sliderA.value;
      const b = +sliderB.value;
      const c = +sliderC.value;

      // Оси
      const axisX = svgEl('line', { x1: 0, y1: cy, x2: W, y2: cy, stroke: '#aaa', 'stroke-width': 1 });
      const axisY = svgEl('line', { x1: cx, y1: 0, x2: cx, y2: H, stroke: '#aaa', 'stroke-width': 1 });
      svg.appendChild(axisX);
      svg.appendChild(axisY);

      // Сетка и тики
      for (let i = -10; i <= 10; i++) {
        if (i === 0) continue;
        const tx = plotX(i);
        const tick = svgEl('line', { x1: tx, y1: cy-3, x2: tx, y2: cy+3, stroke: '#aaa' });
        svg.appendChild(tick);
        if (i % 2 === 0) {
          const lbl = svgEl('text', { x: tx, y: cy + 14, 'text-anchor': 'middle', class: 'svg-label', 'font-size': 11 });
          lbl.textContent = i;
          svg.appendChild(lbl);
        }
      }
      for (let i = -6; i <= 6; i++) {
        if (i === 0) continue;
        const ty = plotY(i);
        const tick = svgEl('line', { x1: cx-3, y1: ty, x2: cx+3, y2: ty, stroke: '#aaa' });
        svg.appendChild(tick);
        if (i % 2 === 0) {
          const lbl = svgEl('text', { x: cx + 6, y: ty + 4, class: 'svg-label', 'font-size': 11 });
          lbl.textContent = i;
          svg.appendChild(lbl);
        }
      }

      // Парабола
      if (Math.abs(a) > 1e-9) {
        const points = [];
        for (let px = 0; px <= W; px += 2) {
          const x = fromX(px);
          const y = a*x*x + b*x + c;
          const py = plotY(y);
          if (py >= -50 && py <= H + 50) {
            points.push(`${px},${py}`);
          }
        }
        const parabola = svgEl('polyline', {
          points: points.join(' '),
          fill: 'none',
          stroke: '#1a3a8e',
          'stroke-width': 2.5
        });
        svg.appendChild(parabola);
      } else {
        // a=0 — прямая y=bx+c
        const y1 = b * fromX(0) + c;
        const y2 = b * fromX(W) + c;
        const line = svgEl('line', {
          x1: 0, y1: plotY(y1), x2: W, y2: plotY(y2),
          stroke: '#1a3a8e', 'stroke-width': 2.5
        });
        svg.appendChild(line);
      }

      // Корни
      let D, roots = [], caseText;
      if (Math.abs(a) < 1e-9) {
        // линейное уравнение
        if (Math.abs(b) < 1e-9) {
          caseText = c === 0 ? 'a = 0, b = 0: бесконечно решений' : 'a = 0, b = 0, c ≠ 0: решений нет';
        } else {
          const x = -c / b;
          roots = [x];
          caseText = `a = 0 — уравнение линейное, один корень x = ${fmt(x)}`;
        }
        D = null;
      } else {
        D = b*b - 4*a*c;
        if (D > 1e-9) {
          const sq = Math.sqrt(D);
          roots = [(-b - sq) / (2*a), (-b + sq) / (2*a)];
          caseText = 'D > 0 — два различных корня';
        } else if (D > -1e-9) {
          roots = [-b / (2*a)];
          caseText = 'D = 0 — один корень (двойной)';
        } else {
          roots = [];
          caseText = 'D < 0 — корней нет (парабола не пересекает ось X)';
        }
      }

      // Отрисовываем корни
      roots.forEach(x => {
        const px = plotX(x);
        const pt = svgEl('circle', { cx: px, cy: cy, r: 6, fill: '#1a3a8e', stroke: 'white', 'stroke-width': 2 });
        svg.appendChild(pt);
      });

      // Формулы (внутри readouts только KaTeX)
      if (D !== null) {
        rk(readD, `D = b^2 - 4ac = ${fmt(D)}`);
        if (roots.length === 2) {
          rk(readX, `x_1 = ${fmt(roots[0])},\\quad x_2 = ${fmt(roots[1])}`);
        } else if (roots.length === 1) {
          rk(readX, `x = ${fmt(roots[0])}`);
        } else {
          // визуально пустой div вместо «корней нет» в формуле
          readX.innerHTML = '<span style="color:#777">корней нет</span>';
        }
      } else {
        readD.innerHTML = '<span style="color:#777">D не определён (a = 0)</span>';
        if (roots.length) {
          rk(readX, `x = ${fmt(roots[0])}`);
        } else {
          readX.innerHTML = '<span style="color:#777">—</span>';
        }
      }
      // case-текст — обычный HTML, не KaTeX
      if (readCase) readCase.textContent = caseText;
    }

    [sliderA, sliderB, sliderC].forEach(s => s.addEventListener('input', update));
    update();
  }

  // ====================================================================
  // Реестр виджетов и автоинициализация
  // ====================================================================
  const REGISTRY = {
    'parallelogram': initParallelogram,
    'trapezoid-midline': initTrapezoid,
    'rhombus': initRhombus,
    'pythagoras': initPythagoras,
    'similarity': initSimilarity,
    'medians-centroid': initMedians,
    'trig-triangle': initTrig,
    'inscribed-angle': initInscribedAngle,
    'chord-products': initChordProducts,
    'tangent-segments': initTangentSegments,
    'fsu-square-sum': initFsuSquareSum,
    'discriminant-parabola': initDiscriminant,
  };

  function bootstrap() {
    document.querySelectorAll('[data-widget]').forEach(el => {
      const name = el.dataset.widget;
      const init = REGISTRY[name];
      if (init) {
        try { init(el); }
        catch (e) { console.error(`Widget ${name} failed:`, e); }
      } else {
        console.warn(`Unknown widget: ${name}`);
      }
    });
  }

  // ====================================================================
  // KaTeX-рендер всех элементов с data-tex
  // ====================================================================
  function renderAllKatex() {
    document.querySelectorAll('[data-tex]').forEach(el => {
      const tex = el.dataset.tex;
      const display = el.dataset.display === 'true';
      if (window.katex) {
        try {
          katex.render(tex, el, { throwOnError: false, displayMode: display });
        } catch(e) { el.textContent = tex; }
      } else {
        el.textContent = tex;
      }
    });
  }

  // ====================================================================
  // Прогресс-чекбоксы (localStorage)
  // ====================================================================
  function setupProgress() {
    const checkboxes = document.querySelectorAll('.topics-grid input[type="checkbox"]');
    if (!checkboxes.length) return;
    const STORAGE_KEY = 'asyuta-zachet-progress';
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');

    function updateStats() {
      const total = checkboxes.length;
      const done = Array.from(checkboxes).filter(cb => cb.checked).length;
      const pct = total ? Math.round(done / total * 100) : 0;
      const stat = document.querySelector('[data-progress-stat]');
      if (stat) stat.textContent = `${done} / ${total} (${pct}%)`;
      const bar = document.querySelector('.progress-bar-fill');
      if (bar) bar.style.width = pct + '%';
    }

    checkboxes.forEach(cb => {
      const id = cb.dataset.topic;
      if (saved[id]) {
        cb.checked = true;
        cb.closest('li')?.classList.add('done');
      }
      cb.addEventListener('change', () => {
        saved[id] = cb.checked;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
        cb.closest('li')?.classList.toggle('done', cb.checked);
        updateStats();
      });
    });
    updateStats();
  }

  // ====================================================================
  // Active nav highlighting on scroll (для скролл-сайта с якорями)
  // ====================================================================
  function setupActiveNav() {
    const sections = document.querySelectorAll('.topic[id]');
    const navLinks = document.querySelectorAll('.nav a[href^="#"]');
    if (!sections.length) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const id = entry.target.id;
          navLinks.forEach(a => {
            a.classList.toggle('active', a.getAttribute('href') === '#' + id);
          });
        }
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    sections.forEach(s => observer.observe(s));
  }

  // ====================================================================
  // Ползунки: добавляем редактируемое числовое значение справа от каждого range
  // ====================================================================
  function setupSliderNumbers() {
    document.querySelectorAll('.widget input[type="range"]').forEach(range => {
      if (range.dataset.numberLinked === '1') return;
      range.dataset.numberLinked = '1';
      const min = range.min === '' ? -Infinity : +range.min;
      const max = range.max === '' ? +Infinity : +range.max;
      const step = range.step === '' ? 1 : +range.step;

      // Оборачиваем имя ползунка (текстовый узел до input) в <span>,
      // чтобы CSS-grid в .widget label знал где имя
      const label = range.closest('label');
      if (label && !label.querySelector('span.slider-name')) {
        const nameSpan = document.createElement('span');
        nameSpan.className = 'slider-name';
        const childNodes = Array.from(label.childNodes);
        for (const node of childNodes) {
          if (node.nodeType === Node.TEXT_NODE) {
            nameSpan.appendChild(node);
          } else {
            break;
          }
        }
        // Чистим текст, оставляя только имя (без двоеточия в конце для CSS)
        nameSpan.textContent = nameSpan.textContent.trim().replace(/[:\s]+$/, '');
        label.insertBefore(nameSpan, label.firstChild);
      }

      const num = document.createElement('input');
      num.type = 'number';
      num.value = range.value;
      num.min = range.min;
      num.max = range.max;
      num.step = range.step;
      num.className = 'slider-num';
      // Вставляем сразу после range, в том же label
      range.insertAdjacentElement('afterend', num);
      // Синхронизация
      range.addEventListener('input', () => {
        num.value = range.value;
      });
      num.addEventListener('input', () => {
        let v = parseFloat(num.value);
        if (isNaN(v)) return;
        v = Math.max(min, Math.min(max, v));
        // Округление до шага
        if (step > 0) v = Math.round(v / step) * step;
        range.value = v;
        // Эмулируем input у range, чтобы виджет пересчитался
        range.dispatchEvent(new Event('input', { bubbles: true }));
      });
    });
  }

  // ====================================================================
  // Адаптивные таблицы — оборачиваем все <table> в скролл-контейнер
  // ====================================================================
  function wrapTables() {
    document.querySelectorAll('table').forEach(tbl => {
      if (tbl.parentElement && tbl.parentElement.classList.contains('table-scroll')) return;
      // Не трогаем шпаргалку — там свой layout
      if (tbl.closest('.cheat-block')) return;
      const wrap = document.createElement('div');
      wrap.className = 'table-scroll';
      tbl.parentNode.insertBefore(wrap, tbl);
      wrap.appendChild(tbl);
    });
  }

  // ====================================================================
  // Boot
  // ====================================================================
  function init() {
    renderAllKatex();
    wrapTables();
    bootstrap();
    setupProgress();
    setupActiveNav();
    setupSliderNumbers();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
