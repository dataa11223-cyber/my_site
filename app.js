// 화면에서 쓸 것들을 찾아 둔다
const form = document.getElementById('checkForm');
const list = document.getElementById('list');
const empty = document.getElementById('empty');
const message = document.getElementById('message');
const button = form.querySelector('button');
const TABLE = 'machine_check'; // Supabase에 만든 표 이름

// 주소와 키가 들어 있으면 Supabase에 연결한다
const hasKeys = typeof SUPABASE_URL !== 'undefined' && typeof SUPABASE_KEY !== 'undefined'
  && !SUPABASE_URL.startsWith('여기에_') && !SUPABASE_KEY.startsWith('여기에_');
let db = null;
try {
  if (hasKeys) db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
} catch (error) { console.error(error); }

// 연결이 안 됐을 때 무엇을 해야 하는지 알려 준다
function notConnected() {
  empty.hidden = true;
  if (hasKeys) message.textContent = '잠시 뒤 다시 시도해 주세요';
  else if (location.protocol === 'file:') message.textContent = 'config.js에 주소와 키를 넣어 주세요';
  else message.textContent = 'Vercel에 주소와 키를 넣어 주세요. 넣은 뒤에는 다시 배포(Redeploy)해야 합니다';
}

// 점검 날짜에 오늘을 미리 넣는다
const now = new Date();
document.getElementById('checkDate').value =
  new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

// 목록에 한 줄을 만든다
function makeRow(row) {
  const li = document.createElement('li');
  for (const key of ['check_date', 'machine', 'status', 'memo']) {
    const cell = document.createElement('span');
    cell.textContent = row[key];
    li.append(cell);
  }
  if (row.status === '이상') li.classList.add('bad'); // 이상은 빨간색
  return li;
}

// 표에서 최근 50개를 읽어 와 보여 준다
async function load() {
  if (!db) return notConnected();
  const { data, error } = await db.from(TABLE).select('*').order('id', { ascending: false }).limit(50);
  if (error) {
    console.error(error);
    empty.hidden = true;
    message.textContent = '잠시 뒤 다시 시도해 주세요';
    return;
  }
  // 다 읽은 뒤에만 '없습니다'를 보여 준다
  empty.textContent = '아직 등록한 점검이 없습니다.';
  list.replaceChildren(...data.map(makeRow));
  empty.hidden = data.length > 0;
}

// [등록]을 누르면 표에 한 줄을 저장하고 다시 읽어 온다
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!db) return notConnected();
  button.disabled = true;
  const { error } = await db.from(TABLE).insert({
    check_date: document.getElementById('checkDate').value,
    machine: document.getElementById('machine').value.trim(),
    status: document.getElementById('status').value,
    memo: document.getElementById('memo').value.trim(),
  });
  button.disabled = false;
  if (error) {
    console.error(error);
    message.textContent = '잠시 뒤 다시 시도해 주세요';
    return;
  }
  message.textContent = '저장했습니다';
  document.getElementById('machine').value = '';
  document.getElementById('memo').value = '';
  load();
});

load();
