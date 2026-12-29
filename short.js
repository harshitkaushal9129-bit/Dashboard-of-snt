const tabs = document.getElementById('tabs');
const rows = document.getElementById('rows');
const search = document.getElementById('search');
let data = {}, current = '';

// Table me data dikhana
function show() {
  const q = search.value.toLowerCase();
  const list = (data[current] || []).filter(
    r => r.join(' ').toLowerCase().includes(q));
  rows.innerHTML = '';
  list.forEach((r, i) => {
    const tr = document.createElement('tr');
    [i + 1, r[0], r[1]].forEach(value => {
      const td = document.createElement('td');
      td.textContent = value;
      tr.appendChild(td);
    });
    rows.appendChild(tr);
  });
  document.getElementById('count').textContent =
    current + ': ' + list.length + ' result';
}

// JSON load hone ke baad tabs banana
function start(json) {
  data = json;
  tabs.innerHTML = '';
  Object.keys(data).forEach(name => {
    const b = document.createElement('button');
    b.textContent = name;
    b.onclick = () => {
      current = name;
      [...tabs.children].forEach(x => x.classList.toggle('active', x === b));
      show();
    };
    tabs.appendChild(b);
  });
  tabs.firstChild.click();
}

search.oninput = show;

// Server par fetch chalega; double-click se kholne par file chunni hogi
fetch('data.json')
  .then(r => r.json())
  .then(start)
  .catch(() => document.getElementById('picker').hidden = false);

document.getElementById('file').onchange = e =>
  e.target.files[0].text().then(t => {
    start(JSON.parse(t));
    document.getElementById('picker').hidden = true;
  });
