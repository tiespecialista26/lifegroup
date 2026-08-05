const STORAGE_KEYS = {
  users: 'lifegroup_users',
  members: 'lifegroup_members',
  attendance: 'lifegroup_attendance',
  session: 'lifegroup_session',
};

const DEFAULT_ADMINS = [
  {
    name: 'Matheus Amorim Pereira',
    email: 'matheussamorimpereira@gmail.com',
    password: 'admin123',
    forcePasswordChange: false,
    role: 'Administrador / Desenvolvedor',
    permissions: ['Todos os encontros do Life Group'],
  },
  {
    name: 'Sarah Amorim Pereira',
    email: 'sarahamorimpereira@gmail.com',
    password: 'admin123',
    forcePasswordChange: false,
    role: 'Administradora',
    permissions: ['Todos os encontros do Life Group'],
  },
];

const ENCOUNTERS = [
  { day: 'quarta', label: 'Quarta-feira', time: '20h30', place: 'Parque São Lucas', whatsapp: 'Sarah / Matheus' },
  { day: 'quinta', label: 'Quinta-feira', time: '20h15', place: 'Jardim Imperador', whatsapp: 'Sarah / Matheus' },
];

const memberDialog = document.getElementById('member-dialog');
const passwordDialog = document.getElementById('password-dialog');
const loginScreen = document.getElementById('login-screen');
const dashboardScreen = document.getElementById('dashboard-screen');
const loginForm = document.getElementById('login-form');
const loginMessage = document.getElementById('login-message');
const navButtons = document.querySelectorAll('.nav-btn');
const views = document.querySelectorAll('.view');
const userName = document.getElementById('user-name');
const membersTableWrap = document.getElementById('members-table-wrap');
const birthdayList = document.getElementById('birthday-list');
const visitorsList = document.getElementById('visitors-list');
const frequencyGrid = document.getElementById('frequency-grid');
const addMemberBtn = document.getElementById('add-member-btn');
const memberForm = document.getElementById('member-form');

let members = [];
let users = [];
let currentUser = null;
let editingMemberId = null;

function init() {
  seedDefaults();
  bindEvents();
  restoreSession();
  renderAll();
  window.addEventListener('online', () => {
    members = safeRead(STORAGE_KEYS.members, []);
    renderAll();
  });
}

function safeRead(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function seedDefaults() {
  const storedUsers = safeRead(STORAGE_KEYS.users, []);
  const storedMembers = safeRead(STORAGE_KEYS.members, []);

  const normalizedUsers = DEFAULT_ADMINS.map((admin) => ({
    name: admin.name,
    email: admin.email,
    password: admin.password,
    forcePasswordChange: false,
    role: admin.role,
    permissions: admin.permissions,
  }));

  const mergedUsers = [
    ...normalizedUsers,
    ...storedUsers.filter((item) => !DEFAULT_ADMINS.some((admin) => admin.email.toLowerCase() === item.email.toLowerCase())),
  ];

  localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(mergedUsers));

  if (!storedMembers) {
    localStorage.setItem(STORAGE_KEYS.members, JSON.stringify([]));
  }
  if (!localStorage.getItem(STORAGE_KEYS.attendance)) {
    localStorage.setItem(STORAGE_KEYS.attendance, JSON.stringify({}));
  }

  users = safeRead(STORAGE_KEYS.users, []);
  members = safeRead(STORAGE_KEYS.members, []);
}

function bindEvents() {
  loginForm.addEventListener('submit', onLogin);
  document.getElementById('logout-btn').addEventListener('click', logout);
  navButtons.forEach((button) => button.addEventListener('click', () => switchView(button.dataset.view)));
  addMemberBtn.addEventListener('click', openMemberDialog);
  document.getElementById('cancel-member-btn').addEventListener('click', () => memberDialog.close());
  document.getElementById('cancel-password-btn').addEventListener('click', () => passwordDialog.close());
  memberForm.addEventListener('submit', saveMember);
}

function onLogin(event) {
  event.preventDefault();
  const email = document.getElementById('login-email').value.trim().toLowerCase();
  const password = document.getElementById('login-password').value;
  const user = users.find((item) => item.email.toLowerCase() === email);
  if (!user) {
    loginMessage.textContent = 'Credenciais inválidas.';
    return;
  }
  if (user.password !== password) {
    loginMessage.textContent = 'Senha incorreta.';
    return;
  }
  currentUser = user;
  localStorage.setItem(STORAGE_KEYS.session, JSON.stringify({ email: user.email }));

  if (user.forcePasswordChange) {
    loginMessage.textContent = 'Primeiro login detectado. Defina sua nova senha.';
    passwordDialog.showModal();
    return;
  }

  showDashboard();
  renderAll();
}

function restoreSession() {
  const session = safeRead(STORAGE_KEYS.session, null);
  if (!session) return;
  const user = users.find((item) => item.email.toLowerCase() === session.email.toLowerCase());
  if (user) {
    currentUser = user;
    showDashboard();
    userName.textContent = user.name;
  }
}

function showDashboard() {
  document.body.classList.add('dashboard-active');
  loginScreen.classList.add('hidden');
  loginScreen.classList.remove('active');
  dashboardScreen.classList.add('active');
  userName.textContent = currentUser?.name || 'Usuário';
  loginMessage.textContent = '';
  window.scrollTo(0, 0);
}

function showLogin() {
  document.body.classList.remove('dashboard-active');
  currentUser = null;
  loginScreen.classList.remove('hidden');
  loginScreen.classList.add('active');
  dashboardScreen.classList.remove('active');
  loginForm.reset();
  loginMessage.textContent = '';
  window.scrollTo(0, 0);
}

function logout() {
  localStorage.removeItem(STORAGE_KEYS.session);
  showLogin();
}

function switchView(viewName) {
  navButtons.forEach((button) => button.classList.toggle('active', button.dataset.view === viewName));
  views.forEach((view) => view.classList.toggle('active', view.id === `${viewName}-view`));
}

function openMemberDialog() {
  editingMemberId = null;
  memberForm.reset();
  document.getElementById('member-form-title').textContent = 'Cadastro de membro';
  memberDialog.showModal();
}

function saveMember(event) {
  event.preventDefault();
  const payload = {
    id: editingMemberId || crypto.randomUUID(),
    name: document.getElementById('field-name').value.trim(),
    phone: document.getElementById('field-phone').value.trim(),
    email: document.getElementById('field-email').value.trim().toLowerCase(),
    birth: document.getElementById('field-birth').value,
    role: document.getElementById('field-role').value,
    meetingDay: document.getElementById('field-meeting-day').value,
    visitor: document.getElementById('field-visitor').value === 'true',
  };

  if (!payload.name || !payload.phone) return;

  if (editingMemberId) {
    members = members.map((item) => item.id === editingMemberId ? payload : item);
  } else {
    members.push(payload);
  }

  if (payload.role) {
    ensureTeamLogin(payload);
  }

  try {
    localStorage.setItem(STORAGE_KEYS.members, JSON.stringify(members));
  } catch {
    alert('Não foi possível salvar no navegador neste momento. Verifique o espaço disponível ou tente novamente.');
    return;
  }

  members = safeRead(STORAGE_KEYS.members, []);
  renderAll();
  memberDialog.close();
}

function ensureTeamLogin(member) {
  const baseEmail = member.email || `${member.phone}@paz.church`;
  const userObj = {
    name: member.name,
    email: baseEmail,
    password: 'paz12345',
    forcePasswordChange: true,
    role: member.role,
    permissions: ['Acesso ao sistema'],
  };

  const existingUser = users.find((item) => item.email.toLowerCase() === baseEmail.toLowerCase());
  if (!existingUser) {
    users.push(userObj);
    localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
  } else {
    existingUser.name = member.name;
    existingUser.role = member.role;
    existingUser.permissions = ['Acesso ao sistema'];
    localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
  }
}

function editMember(id) {
  editingMemberId = id;
  const member = members.find((item) => item.id === id);
  if (!member) return;
  document.getElementById('field-name').value = member.name;
  document.getElementById('field-phone').value = member.phone;
  document.getElementById('field-email').value = member.email;
  document.getElementById('field-birth').value = member.birth;
  document.getElementById('field-role').value = member.role || '';
  document.getElementById('field-meeting-day').value = member.meetingDay || '';
  document.getElementById('field-visitor').value = String(Boolean(member.visitor));
  document.getElementById('member-form-title').textContent = 'Editar membro';
  memberDialog.showModal();
}

function deleteMember(id) {
  members = members.filter((item) => item.id !== id);
  localStorage.setItem(STORAGE_KEYS.members, JSON.stringify(members));
  members = safeRead(STORAGE_KEYS.members, []);
  renderAll();
}

function renderAll() {
  members = safeRead(STORAGE_KEYS.members, []);
  users = safeRead(STORAGE_KEYS.users, []);
  renderMembersTable();
  renderFrequency();
  renderBirthdays();
  renderVisitors();
}

function renderMembersTable() {
  if (members.length === 0) {
    membersTableWrap.innerHTML = '<p>Nenhum membro cadastrado. Use o botão acima para adicionar o primeiro registro.</p>';
    return;
  }

  membersTableWrap.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Nome</th>
          <th>Telefone</th>
          <th>E-mail</th>
          <th>Função</th>
          <th>Encontro</th>
          <th>Aniversário</th>
          <th>Ações</th>
        </tr>
      </thead>
      <tbody>
        ${members.map((member) => `
          <tr>
            <td>${member.name}</td>
            <td>${member.phone}</td>
            <td>${member.email || '—'}</td>
            <td>${member.role ? `<span class="tag">${member.role}</span>` : 'Sem função'}</td>
            <td>${member.meetingDay === 'ambas' ? 'Quarta e Quinta' : member.meetingDay === 'quarta' ? 'Quarta' : member.meetingDay === 'quinta' ? 'Quinta' : '—'}</td>
            <td>${member.birth || '—'}</td>
            <td>
              <button class="action-btn edit" data-edit="${member.id}">Editar</button>
              <button class="action-btn del" data-delete="${member.id}">Excluir</button>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;

  membersTableWrap.querySelectorAll('[data-edit]').forEach((button) => {
    button.addEventListener('click', () => editMember(button.dataset.edit));
  });
  membersTableWrap.querySelectorAll('[data-delete]').forEach((button) => {
    button.addEventListener('click', () => deleteMember(button.dataset.delete));
  });
}

function renderFrequency() {
  const attendance = safeRead(STORAGE_KEYS.attendance, {});
  const allMembers = safeRead(STORAGE_KEYS.members, []);

  if (allMembers.length === 0) {
    frequencyGrid.innerHTML = '<p>Cadastre membros antes de registrar a frequência.</p>';
    return;
  }

  frequencyGrid.innerHTML = ENCOUNTERS.map((encounter) => {
    const list = attendance[encounter.day] || [];
    const filteredMembers = allMembers.filter((member) => {
      if (!member.meetingDay) return false;
      return member.meetingDay === encounter.day || member.meetingDay === 'ambas';
    });

    const memberRows = filteredMembers.map((member) => {
      const checked = list.includes(member.id) ? 'checked' : '';
      return `
        <label class="presence-row">
          <input type="checkbox" data-day="${encounter.day}" data-member-id="${member.id}" ${checked} />
          <span>${member.name}</span>
        </label>
      `;
    }).join('');

    return `
      <div class="frequency-card">
        <h4>${encounter.label}</h4>
        <p>${encounter.time} • ${encounter.place}</p>
        <p>Responsável: ${encounter.whatsapp}</p>
        <small>${list.length} presença(s)</small>
        <div class="presence-list">${memberRows || '<span>Nenhum membro vinculado a este encontro.</span>'}</div>
      </div>
    `;
  }).join('');

  frequencyGrid.querySelectorAll('input[type="checkbox"]').forEach((checkbox) => {
    checkbox.addEventListener('change', () => toggleAttendance(checkbox.dataset.day, checkbox.dataset.memberId));
  });
}

function toggleAttendance(dayKey, memberId) {
  const attendance = safeRead(STORAGE_KEYS.attendance, {});
  const current = attendance[dayKey] || [];
  const memberIndex = current.indexOf(memberId);

  if (memberIndex >= 0) {
    current.splice(memberIndex, 1);
  } else {
    current.push(memberId);
  }

  attendance[dayKey] = current;
  localStorage.setItem(STORAGE_KEYS.attendance, JSON.stringify(attendance));
  renderFrequency();
}

function renderBirthdays() {
  const list = members.filter((member) => member.birth)
    .map((member) => ({ ...member, monthDay: member.birth.slice(5) }))
    .sort((a, b) => a.monthDay.localeCompare(b.monthDay));

  birthdayList.innerHTML = list.length
    ? list.map((member) => `<div class="list-item">${member.name} — ${member.birth}</div>`).join('')
    : '<p>Nenhum aniversário cadastrado.</p>';
}

function renderVisitors() {
  const visitors = members.filter((member) => member.visitor);
  visitorsList.innerHTML = visitors.length
    ? visitors.map((member) => `<div class="list-item">${member.name} — ${member.phone}</div>`).join('')
    : '<p>Nenhum visitante cadastrado.</p>';
}

function onPasswordSubmit(event) {
  event.preventDefault();
  const newPassword = document.getElementById('new-password').value;
  const confirmPassword = document.getElementById('confirm-password').value;
  if (newPassword.length < 6 || newPassword !== confirmPassword) {
    alert('A senha deve ter pelo menos 6 caracteres e a confirmação deve coincidir.');
    return;
  }
  if (currentUser) {
    currentUser.password = newPassword;
    currentUser.forcePasswordChange = false;
    users = users.map((item) => item.email.toLowerCase() === currentUser.email.toLowerCase() ? currentUser : item);
    localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
    localStorage.setItem(STORAGE_KEYS.session, JSON.stringify({ email: currentUser.email }));
    passwordDialog.close();
    loginScreen.classList.remove('active');
    dashboardScreen.classList.add('active');
    userName.textContent = currentUser.name;
    renderAll();
  }
}

document.getElementById('password-form').addEventListener('submit', onPasswordSubmit);

init();
