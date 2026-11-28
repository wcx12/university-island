function textNode(tag, className, value) {
  const node = document.createElement(tag);
  node.className = className;
  if (value !== undefined) node.textContent = value;
  return node;
}

export function createExhibit(id, lang) {
  const t = (en, zh) => lang === 'zh' ? zh : en;
  const section = textNode('section', 'exhibit');
  const titles = {
    campus: t('Partition a graph', '给图上的点分组'),
    fusion: t('Align two scans', '对齐两次扫描'),
    vpr: t('Recognize the street', '认出同一条街'),
    medical: t('Follow the training signal', '看看训练信号来自哪里'),
    major: t('Trace an answer', '追溯一条回答'),
    geometry: t('Move a point on an edge', '沿棱移动点 P'),
    classroom: t('Fill the crossing', '填上交叉格'),
    tiger: t('Open the codebook', '打开第一层码本'),
  };
  if (!Object.hasOwn(titles, id)) return section;
  const figure = textNode('div', 'ex-figure');
  const output = textNode('div', 'ex-caption');
  output.setAttribute('aria-live', 'polite');
  const controls = textNode('div', 'ex-controls');
  const styleLabel = id === 'tiger' ? t('Experiment diagram','实验数据示意') : t('Interactive illustration','互动示意');
  section.append(textNode('small', 'ex-type', styleLabel), textNode('h3', 'ex-title', titles[id]), figure, controls, output);
  const model = {
    t,
    svg: (inner, width = 300, height = 100) => `<svg viewBox="0 0 ${width} ${height}" aria-hidden="true" focusable="false">${inner}</svg>`,
    draw(markup) {
      // All illustrations are authored locally and contain no visitor-supplied text.
      figure.innerHTML = markup;
    },
    state(value) {
      if (output.textContent !== value) output.textContent = value;
    },
    choice(items, active) {
      const row = textNode('div', 'ex-choices');
      const buttons = items.map((item, i) => {
        const button = textNode('button', 'ex-option', item.label);
        button.type = 'button';
        button.setAttribute('aria-pressed', String(i === active));
        button.onclick = () => {
          for (const option of row.children) {
            option.setAttribute('aria-pressed', String(option === button));
          }
          item.run();
        };
        return button;
      });
      row.append(...buttons);
      controls.append(row);
    },
    slider(labelText, min, max, initial, onInput, step = 1) {
      const label = textNode('label', 'ex-range', labelText);
      const input = document.createElement('input');
      input.type = 'range';
      Object.assign(input, {min, max, step, value: initial});
      input.addEventListener('input', () => onInput(input.valueAsNumber));
      label.append(input);
      controls.append(label);
    },
    description(value) {
      figure.setAttribute('role', 'img');
      figure.setAttribute('aria-label', value);
    },
  };
  const renderers = { campus, fusion, vpr, medical, major, geometry, classroom, tiger };
  renderers[id](model);
  return section;
}

function fusion(m) {
  const vertices = [[-26,0,-12],[26,0,-12],[26,0,12],[-26,0,12],[-26,16,-12],[26,16,-12],[26,16,12],[-26,16,12],[-26,26,0],[26,26,0]];
  const edges = [[0,1],[1,2],[2,3],[3,0],[0,4],[1,5],[2,6],[3,7],[4,5],[6,7],[4,8],[7,8],[5,9],[6,9],[8,9]];
  const points = edges.flatMap(([a,b]) => Array.from({length:7},(_,j) => vertices[a].map((v,i) => v+(vertices[b][i]-v)*j/7)));
  function render(percent) {
    const remaining = 1-percent/100;
    function dots(isScan) {
      const angle = isScan ? remaining*.6 : 0;
      return points.map(([x,y,z]) => {
        const px = x*Math.cos(angle)-z*Math.sin(angle);
        const pz = x*Math.sin(angle)+z*Math.cos(angle);
        const cx = 126+px*1.45+pz*.84+(isScan?55*remaining:0);
        const cy = 75-y*1.42+px*.16-pz*.49-(isScan?12*remaining:0);
        return `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${isScan?1.35:2.35}"/>`;
      }).join('');
    }
    m.draw(m.svg(`<path d="M35 87h230" stroke="#97a99c" stroke-dasharray="3 5"/><g fill="none" stroke="#135e59" stroke-width="1.1">${dots(false)}</g><g fill="#b84925">${dots(true)}</g>`));
    m.state(percent===100 ? m.t('The two scans coincide. The correction adjusts both position and heading.','两次扫描已重合，校正同时改变了位置和朝向。') : m.t('Teal rings are the reference scan. Move the orange points into alignment.','青色空心点是参考扫描。拖动滑块，让橙色点与它们重合。'));
  }
  m.slider(m.t('Pose correction','位姿校正'),0,100,0,render);
  render(0);
}

function vpr(m) {
  const { t } = m;
  function street(x, label, night, same, query = false) {
    const sky = night ? '#394a60' : '#a7d6cb';
    const wall = night ? '#a49a88' : '#e4cba6';
    const lit = night ? '#f7d56b' : '#416866';
    const roof = night ? '#774e4d' : '#c45e44';
    const origin = same ? 13 : 47;
    const lean = query ? 0 : -5;
    return `<g transform="translate(${x} 0)"><text x="44" y="11" text-anchor="middle" fill="#23463d" font-size="9" font-weight="bold">${label}</text><svg x="0" y="17" width="88" height="66" viewBox="0 0 88 66"><rect width="88" height="66" rx="4" fill="${sky}"/><circle cx="72" cy="10" r="5" fill="${night ? '#fff0b9' : '#fff2b4'}"/><path d="M0 49 14 38 28 45 46 33 67 44 88 36V66H0Z" fill="${night ? '#465856' : '#85a794'}"/><g transform="translate(${lean} 0)"><path d="M0 58h94v8H0Z" fill="#8d8271"/><rect x="5" y="37" width="80" height="21" fill="${wall}"/><path d="m3 38 8-9h67l9 9Z" fill="${roof}"/><rect x="${origin}" y="19" width="13" height="39" fill="${wall}"/><path d="m${origin-3} 21 9.5-13 9.5 13Z" fill="${roof}"/><circle cx="${origin+6.5}" cy="26" r="2.6" fill="${lit}"/>${(same ? [37,49,61] : [11,25]).map(a=>`<path d="M${a} 58v-9a4 4 0 0 1 8 0v9Z" fill="${lit}"/>`).join('')}<path d="M0 59h94" stroke="#f2d6a5" stroke-width="2"/></g></svg></g>`;
  }
  m.draw(m.svg(street(6,t('Reference','参考图'),false,true,true)+street(106,'A',true,false)+street(206,'B',true,true),300,88));
  m.description(t('Reference: tower on left, three arches. A: tower on right, two arches. B: tower on left, three arches.','参考图中钟楼在左，旁边有三座拱门。A 的钟楼在右，有两座拱门。B 的钟楼在左，有三座拱门。'));
  m.state(t('Which evening view shows the same street?','哪一张傍晚街景拍的是同一个地方？'));
  m.choice(['A','B'].map((label,i)=>({label,run:()=>m.state(i ? t('Match. The clock tower still stands left of the three arches.','匹配成功。钟楼仍在三座拱门的左边。') : t('Try again. Compare the tower’s position and count the arches.','再看看钟楼的位置和拱门的数量。'))})));
}

function medical(m) {
  const { t } = m;
  const sample = '<ellipse cx="0" cy="0" rx="18" ry="21" fill="#9baea7"/><ellipse cx="0" cy="1" rx="13" ry="17" fill="#586f68"/><path d="M-9-7q3-6 7-5l-1 11-7 4q-3-4 1-10m18 0q-3-6-7-5l1 11 7 4q3-4-1-10" fill="#d6d6ba"/><ellipse cy="7" rx="4" ry="6" fill="#c2c7ad"/>';
  function tile(x, augmented, label) {
    return `<g transform="translate(${x} 0)"><rect width="59" height="52" rx="5" fill="#263e37"/><g transform="translate(29 26) ${augmented?'rotate(16) scale(.89)':''}">${sample}</g><text x="29" y="65" text-anchor="middle" fill="#22443a" font-size="8">${label}</text></g>`;
  }
  function show(pair) {
    const boxes = tile(9,false,t('View 1','视图 1')) + (pair ? tile(228,true,t('Augmented view','增强视图')) : `<rect x="226" y="9" width="63" height="33" rx="5" fill="#f5d69b"/><text x="257" y="30" text-anchor="middle" fill="#4f422c" font-size="10">${t('Label y','标签 y')}</text>`);
    const legend = pair ? t('Agreement','一致性') : t('Cross-entropy','交叉熵');
    const svg = boxes + `<path d="M74 26h30m92 0h25m-120-3 3 3-3 3m98-6-3 3 3 3" fill="none" stroke="#497c6b" stroke-width="2"/><rect x="106" y="11" width="88" height="30" rx="6" fill="#d3e7da"/><text x="150" y="29" text-anchor="middle" fill="#234b3e" font-size="10">${legend}</text>`;
    m.draw(m.svg(svg,300,70));
    m.state(pair ? t('Two augmented views of one sample encourage consistent predictions.','同一样本经过不同增强，两种视图的预测应尽量一致。') : t('For a labeled image, cross-entropy compares its prediction with the known class.','对带标签图像，交叉熵衡量预测与已知类别之间的差异。'));
  }
  show(false);
  m.choice([{label:t('Label supervision','标签监督'),run:()=>show(false)},{label:t('View consistency','视图一致性'),run:()=>show(true)}],0);
}

function geometry(m) {
  const a=[128,12], b=[73,85], c=[227,89], d=[186,55];
  function render(percent) {
    const proportion=percent/100;
    const p=[b[0]+(c[0]-b[0])*proportion,b[1]+(c[1]-b[1])*proportion];
    const labels=[[a,'A',-10,-3],[b,'B',-13,5],[c,'C',6,5],[d,'D',5,0],[p,'P',-3,-6]].map(([v,s,dx,dy])=>`<text x="${v[0]+dx}" y="${v[1]+dy}" fill="${s==='P'?'#a43c21':'#244e49'}">${s}</text>`).join('');
    m.draw(m.svg(`<g stroke-linejoin="round"><path d="M${a}L${c}L${d}Z" fill="#c8ddd0" stroke="#267268"/><path d="M${a}L${b}L${c}Z" fill="#e8e4d3" stroke="#267268" stroke-width="1.6"/><path d="M${b}L${d}" fill="none" stroke="#789589" stroke-dasharray="4 3"/><path d="M${a}L${p}L${b}Z" fill="#edb996" opacity=".65"/><path d="M${a}L${p}" stroke="#b04729"/><path d="M${b}L${p}" stroke="#b04729" stroke-width="3.5"/><circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="#b04729" stroke="#fff8eb"/><g font-size="10" font-weight="bold">${labels}</g></g>`));
    m.state(m.t(`BP / BC = ${percent}%. Triangles ABP and ABC share an altitude, so their area ratio is also ${percent}%.`,`BP 占 BC 的 ${percent}%。三角形 ABP 和 ABC 共用同一条高，因此面积比也是 ${percent}%。`));
  }
  m.slider(m.t('Move P along edge BC','沿棱 BC 移动点 P'),10,90,40,render,5);
  render(40);
}

function campus(m) {
  const points = [[34,58],[58,43],[52,83],[78,65],[89,33],[108,51],[100,81],[118,66],
    [168,59],[186,32],[193,69],[205,48],[215,80],[232,52],[248,72],[250,35]];
  const edges = [[0,1],[0,2],[1,3],[1,4],[2,3],[3,4],[3,5],[3,6],[4,5],[5,7],[6,7],[8,9],[8,10],[8,11],[9,11],[10,11],[10,12],[11,13],[12,14],[13,14],[13,15],[14,15]];
  function show(groups) {
    const cloud = points.map(([x,y], i) => `<circle cx="${x}" cy="${y}" r="5.2" fill="${groups && i>=8?'#d65f3d':'#276e65'}" stroke="#fcf9ef" stroke-width="1.4"/>`).join('');
    const lines = edges.map(([a,b])=>`M${points[a]}L${points[b]}`).join(' ');
    m.draw(m.svg(`<path d="${lines}" fill="none" stroke="#83ac98" stroke-width="2"/><path d="M${points[7]}L${points[8]}" fill="none" stroke="#a67e5c" stroke-dasharray="4 4"/>${cloud}`));
    m.state(groups ? m.t('One weak bridge links two densely connected neighborhoods. The colors show one possible partition.', '两块连接密集的区域之间只有一条弱连接。颜色标出了这个例子的一种划分。') : m.t('Each point is a sample. Lines link similar samples; the dashed link is weaker.', '每个点是一条样本。实线连接相似样本，虚线表示较弱的连接。'));
  }
  m.choice([{label:m.t('Connections','查看连接'),run:()=>show(false)}, {label:m.t('Show clusters','显示分组'),run:()=>show(true)}],0);
  show(false);
}

function major(m) {
  const {t} = m;
  const names = [t('Query','提问'),t('Lookup','查询'),t('Evidence','证据')];
  const notes = [
    t('Example question: “Does example program A teach linear algebra and offer evening classes?”','示例问题：示例专业 A 是否开设线性代数？有晚班吗？'),
    t('The example lookup returns one course record for program A. Its source is a fictional course catalog.','按专业查询课程表，返回一条“线性代数”记录。示例来源为虚构的课程目录。'),
    t('The course record supports “linear algebra”. The schedule field is empty, so the evening-class question remains open.','课程记录支持“开设线性代数”。排课字段为空，是否开设晚班仍缺少证据。'),
  ];
  const stamps = ['?', 'SQL', '∅'];
  function show(active) {
    const path = '<path d="M51 48h197" stroke="#91aa95" stroke-width="2" stroke-dasharray="3 3"/>';
    const nodes = names.map((name,i) => {
      const x = 44 + i*106;
      const selected = i===active;
      return `<g transform="translate(${x} 48)"><rect x="-26" y="-19" width="52" height="36" rx="6" fill="${selected?'#28675d':'#e4e8d9'}" stroke="${selected?'#275649':'#a1b7a3'}"/><text text-anchor="middle" y="5" font-family="monospace" font-weight="bold" font-size="15" fill="${selected?'#fff8df':'#567367'}">${stamps[i]}</text><text text-anchor="middle" y="34" fill="#355b4d" font-size="9">${name}</text></g>`;
    }).join('');
    m.draw(m.svg(path+nodes));
    m.state(notes[active]);
  }
  m.choice(names.map((label,i)=>({label,run:()=>show(i)})),0);
  show(0);
}

function classroom(m) {
  const {t} = m;
  const across=t('BIRD','画龙点睛');
  const down=t('IRON','龙马精神');
  const choices=t(['A','I','E'],['北','马','龙']);
  const answer=across[1];
  function cell(x,y,letter,active) {
    const color = active ? '#216459' : '#fcf8e6';
    return `<rect x="${x}" y="${y}" width="20" height="20" rx="2" fill="${color}" stroke="#7e9b88"/><text x="${x+10}" y="${y+14.5}" text-anchor="middle" fill="${active?'#fff5cf':'#284e42'}" font-size="12" font-weight="bold">${letter}</text>`;
  }
  function show(selected) {
    const acrossCells = [...across].map((ch,i) => cell(105+i*22,4,i===1?(selected||'?'):ch,i===1));
    const downCells = [...down].slice(1).map((ch,i)=>cell(127,26+i*22,ch,false));
    m.draw(m.svg(acrossCells.join('')+downCells.join(''),300,96));
    if (!selected) {
      m.state(t('Across: B _ R D. Down: _ R O N. Which letter completes both words?', '横向“画□点睛”，纵向“□马精神”。哪一个字能同时补全两个成语？'));
      return;
    }
    m.state(selected===answer
      ? t('Correct. BIRD and IRON share the letter I. A crossing must satisfy both words.', '填对了。“画龙点睛”和“龙马精神”共用一个“龙”字，交叉格要同时满足两个词。')
      : t('Try a different letter. Read the word across and then read the one going down.', '再试一个字。先读横向成语，然后检查纵向的词是否也成立。'));
  }
  m.choice(choices.map(letter=>({label:letter,run:()=>show(letter)})));
  show('');
}

function tiger(m) {
  const {t} = m;
  function show(retrained) {
    const active = retrained ? 252 : 1;
    const cells = [];
    for (let i=0;i<256;i++){
      // Permuting the cells displays occupancy without implying known codeword identities.
      const used = ((i*37+11) % 256) < active;
      const x = 15 + (i%16)*5.6;
      const y = 5 + Math.floor(i/16)*5.6;
      cells.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="4.3" height="4.3" rx=".75" fill="${used?'#bd512c':'#bcd1c2'}"/>`);
    }
    const title = t('Active L0 codewords','首层活跃码字');
    m.draw(m.svg(cells.join('') + `<g fill="#224e44"><text x="130" y="40" font-family="monospace" font-size="12">SPORTS · L0</text><text x="129" y="65" font-size="24" font-weight="bold">${active} / 256</text><text x="131" y="82" font-size="10">${title}</text></g>`));
    m.state(retrained
      ? t('The 100k-step equal-width hard-ST run used 252 first-layer codewords. Dot positions are illustrative.', '在 100k 步的等宽 hard-ST 训练中，首层活跃码字为 252 个。图中位置为示意。')
      : t('In the Sports baseline, only one first-layer codeword was used. Each square represents one available entry.', 'Sports 基线的首层只用到了一个码字。每格代表一个可用位置，位置为示意。'));
  }
  m.choice([{label:t('Sports baseline','Sports 基线'),run:()=>show(false)}, {label:'hard-ST · 100k',run:()=>show(true)}],0);
  show(false);
}
