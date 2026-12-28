// ============================================================
// KELLY-CARE — MOCK DATA
// ============================================================
// Credenciais de teste:
//   Cliente:      cliente@email.com      / 123456
//   Atendente:    atendente@email.com    / 123456
//   Atendente 2:  carlos@kellysalao.com  / 123456
//   Proprietária: proprietaria@email.com / 123456
// ============================================================

const MOCK_USERS = [
  {
    id: 'u1', name: 'Ana Silva', email: 'cliente@email.com', password: '123456',
    phone: '11999991111', isSystem: false, isMainSystem: false,
    blocked: false, active: true, photo_url: null, created_at: '2026-10-01T10:00:00Z'
  },
  {
    id: 'u2', name: 'Maria Santos', email: 'atendente@email.com', password: '123456',
    phone: '11999992222', isSystem: true, isMainSystem: false,
    blocked: false, active: true, photo_url: null, created_at: '2026-01-15T08:00:00Z'
  },
  {
    id: 'u3', name: 'Carlos Souza', email: 'carlos@kellysalao.com', password: '123456',
    phone: '11999993333', isSystem: true, isMainSystem: false,
    blocked: false, active: true, photo_url: null, created_at: '2026-03-10T08:00:00Z'
  },
  {
    id: 'u4', name: 'Kelly Oliveira', email: 'proprietaria@email.com', password: '123456',
    phone: '11999994444', isSystem: true, isMainSystem: true,
    blocked: false, active: true, photo_url: null, created_at: '2025-06-01T08:00:00Z'
  },
  {
    id: 'u5', name: 'Beatriz Costa', email: 'bia@email.com', password: '123456',
    phone: '11999995555', isSystem: false, isMainSystem: false,
    blocked: true, active: true, photo_url: null, created_at: '2026-09-20T10:00:00Z'
  },
  {
    id: 'u6', name: 'Carla Mendes', email: 'carla@email.com', password: '123456',
    phone: '11999996666', isSystem: false, isMainSystem: false,
    blocked: false, active: true, photo_url: null, created_at: '2026-11-05T10:00:00Z'
  }
];

const MOCK_SERVICES = [
  {
    id: 's1', name: 'Corte Feminino',
    description: 'Corte personalizado para todos os tipos de cabelo, realizado com técnicas modernas e acabamento impecável. Inclui lavagem e secagem.',
    price: 80.00, duration_minutes: 60, status: 'available',
    photos: ['https://images.unsplash.com/photo-1560066984-138dadb4c035?w=600&q=80']
  },
  {
    id: 's2', name: 'Escova Progressiva',
    description: 'Tratamento para alisar e reduzir o volume dos cabelos com durabilidade de até 6 meses. Produto de alta qualidade, sem formol.',
    price: 250.00, duration_minutes: 180, status: 'available',
    photos: ['https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=600&q=80']
  },
  {
    id: 's3', name: 'Coloração',
    description: 'Coloração profissional com tinturas de alta performance. Cobrimos fios brancos ou criamos a cor dos seus sonhos com técnicas modernas.',
    price: 150.00, duration_minutes: 120, status: 'available',
    photos: ['https://images.unsplash.com/photo-1562322140-8baeececf3df?w=600&q=80']
  },
  {
    id: 's4', name: 'Manicure',
    description: 'Cuidado completo para suas unhas: lixamento, cutícula, esmaltação e hidratação das mãos. Escolha o esmalte que preferir.',
    price: 40.00, duration_minutes: 45, status: 'available',
    photos: ['https://images.unsplash.com/photo-1604654894610-df63bc536371?w=600&q=80']
  },
  {
    id: 's5', name: 'Hidratação Profunda',
    description: 'Tratamento intensivo para recuperar a vitalidade e brilho dos cabelos danificados. Inclui máscara especial e selagem.',
    price: 90.00, duration_minutes: 60, status: 'unavailable',
    photos: ['https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=600&q=80']
  }
];

const MOCK_SERVICE_ATTENDANTS = [
  { service_id: 's1', attendant_id: 'u2' },
  { service_id: 's1', attendant_id: 'u4' },
  { service_id: 's2', attendant_id: 'u2' },
  { service_id: 's2', attendant_id: 'u4' },
  { service_id: 's3', attendant_id: 'u2' },
  { service_id: 's3', attendant_id: 'u3' },
  { service_id: 's3', attendant_id: 'u4' },
  { service_id: 's4', attendant_id: 'u3' },
  { service_id: 's5', attendant_id: 'u2' },
  { service_id: 's5', attendant_id: 'u4' }
];

const MOCK_SCHEDULES = [
  { attendant_id: 'u2', day_of_week: 1, is_available: true, start_time: '08:00', end_time: '18:00', break_start: '12:00', break_end: '13:00' },
  { attendant_id: 'u2', day_of_week: 2, is_available: true, start_time: '08:00', end_time: '18:00', break_start: '12:00', break_end: '13:00' },
  { attendant_id: 'u2', day_of_week: 3, is_available: true, start_time: '08:00', end_time: '18:00', break_start: '12:00', break_end: '13:00' },
  { attendant_id: 'u2', day_of_week: 4, is_available: true, start_time: '08:00', end_time: '18:00', break_start: '12:00', break_end: '13:00' },
  { attendant_id: 'u2', day_of_week: 5, is_available: true, start_time: '08:00', end_time: '18:00', break_start: '12:00', break_end: '13:00' },
  { attendant_id: 'u2', day_of_week: 6, is_available: true, start_time: '08:00', end_time: '14:00', break_start: null, break_end: null },
  { attendant_id: 'u3', day_of_week: 2, is_available: true, start_time: '09:00', end_time: '18:00', break_start: '12:30', break_end: '13:30' },
  { attendant_id: 'u3', day_of_week: 3, is_available: true, start_time: '09:00', end_time: '18:00', break_start: '12:30', break_end: '13:30' },
  { attendant_id: 'u3', day_of_week: 4, is_available: true, start_time: '09:00', end_time: '18:00', break_start: '12:30', break_end: '13:30' },
  { attendant_id: 'u3', day_of_week: 5, is_available: true, start_time: '09:00', end_time: '18:00', break_start: '12:30', break_end: '13:30' },
  { attendant_id: 'u3', day_of_week: 6, is_available: true, start_time: '09:00', end_time: '14:00', break_start: null, break_end: null },
  { attendant_id: 'u4', day_of_week: 1, is_available: true, start_time: '09:00', end_time: '17:00', break_start: '12:00', break_end: '13:00' },
  { attendant_id: 'u4', day_of_week: 2, is_available: true, start_time: '09:00', end_time: '17:00', break_start: '12:00', break_end: '13:00' },
  { attendant_id: 'u4', day_of_week: 3, is_available: true, start_time: '09:00', end_time: '17:00', break_start: '12:00', break_end: '13:00' },
  { attendant_id: 'u4', day_of_week: 4, is_available: true, start_time: '09:00', end_time: '17:00', break_start: '12:00', break_end: '13:00' },
  { attendant_id: 'u4', day_of_week: 5, is_available: true, start_time: '09:00', end_time: '17:00', break_start: '12:00', break_end: '13:00' }
];

// Agendamentos — hoje: 2026-12-22 (Terça-feira)
const MOCK_APPOINTMENTS = [
  { id: 'a1', user_id: 'u1', service_id: 's1', attendant_id: 'u2',
    date: '2026-12-23', time: '09:00', status: 'pending',
    is_ghost: false, ghost_client_name: null, price_at_booking: 80.00,
    cancelled_at: null, created_at: '2026-12-22T08:00:00Z' },

  { id: 'a2', user_id: 'u1', service_id: 's2', attendant_id: 'u4',
    date: '2026-12-25', time: '10:00', status: 'scheduled',
    is_ghost: false, ghost_client_name: null, price_at_booking: 250.00,
    cancelled_at: null, created_at: '2026-12-20T14:00:00Z' },

  { id: 'a3', user_id: 'u1', service_id: 's3', attendant_id: 'u2',
    date: '2026-12-10', time: '14:00', status: 'concluded',
    is_ghost: false, ghost_client_name: null, price_at_booking: 150.00,
    cancelled_at: null, created_at: '2026-12-09T10:00:00Z' },

  { id: 'a4', user_id: 'u1', service_id: 's4', attendant_id: 'u3',
    date: '2026-12-05', time: '11:00', status: 'concluded',
    is_ghost: false, ghost_client_name: null, price_at_booking: 40.00,
    cancelled_at: null, created_at: '2026-12-04T09:00:00Z' },

  { id: 'a5', user_id: 'u1', service_id: 's1', attendant_id: 'u2',
    date: '2026-12-01', time: '09:00', status: 'cancelled',
    is_ghost: false, ghost_client_name: null, price_at_booking: 80.00,
    cancelled_at: '2026-11-30T20:00:00Z', created_at: '2026-11-28T10:00:00Z' },

  { id: 'a6', user_id: 'u1', service_id: 's5', attendant_id: null,
    date: '2026-12-15', time: '10:00', status: 'slot_unavailable',
    is_ghost: false, ghost_client_name: null, price_at_booking: 90.00,
    cancelled_at: null, created_at: '2026-12-14T10:00:00Z' },

  { id: 'a7', user_id: 'u6', service_id: 's1', attendant_id: null,
    date: '2026-12-23', time: '11:00', status: 'pending',
    is_ghost: false, ghost_client_name: null, price_at_booking: 80.00,
    cancelled_at: null, created_at: '2026-12-22T07:00:00Z' },

  { id: 'a8', user_id: 'u6', service_id: 's3', attendant_id: 'u3',
    date: '2026-12-24', time: '14:00', status: 'pending',
    is_ghost: false, ghost_client_name: null, price_at_booking: 150.00,
    cancelled_at: null, created_at: '2026-12-22T09:00:00Z' },

  { id: 'a9', user_id: null, service_id: 's1', attendant_id: 'u2',
    date: '2026-12-23', time: '11:00', status: 'scheduled',
    is_ghost: true, ghost_client_name: 'Cliente Externo', price_at_booking: 80.00,
    cancelled_at: null, created_at: '2026-12-22T10:00:00Z' },

  { id: 'a10', user_id: 'u5', service_id: 's4', attendant_id: 'u3',
    date: '2026-12-23', time: '09:00', status: 'pending',
    is_ghost: false, ghost_client_name: null, price_at_booking: 40.00,
    cancelled_at: null, created_at: '2026-12-22T06:00:00Z' }
];

const MOCK_REVIEWS = [
  { id: 'r1', service_id: 's4', appointment_id: 'a4', user_id: 'u1',
    rating: 5, comment: 'Atendimento impecável! Carlos é muito detalhista e cuidadoso. Adorei o resultado!',
    created_at: '2026-12-06T10:00:00Z' },

  { id: 'r2', service_id: 's1', appointment_id: 'rext1', user_id: 'u6',
    rating: 4, comment: 'Corte ficou lindo, Maria tem muita habilidade. Voltarei com certeza!',
    created_at: '2026-12-18T14:00:00Z' },

  { id: 'r3', service_id: 's3', appointment_id: 'rext2', user_id: 'u5',
    rating: 5, comment: 'Ficou exatamente como eu queria! Recomendo muito.',
    created_at: '2026-12-15T16:00:00Z' },

  { id: 'r4', service_id: 's2', appointment_id: 'rext3', user_id: 'u6',
    rating: 3, comment: 'O resultado ficou bom mas demorou mais do que esperava.',
    created_at: '2026-12-12T11:00:00Z' },

  { id: 'r5', service_id: 's1', appointment_id: 'rext4', user_id: 'u5',
    rating: 5, comment: 'Melhor corte que já fiz! Kelly é incrível.',
    created_at: '2026-12-20T15:00:00Z' }
];

// ---- Dados do salão (estáticos) ----
const SALON_INFO = {
  name: 'Kelly-Care',
  tagline: 'Beleza que transforma, cuidado que inspira',
  address: 'Rua das Flores, 123 — Pinheiros, São Paulo - SP',
  phone: '(11) 99999-0000',
  email: 'contato@kellysalao.com.br',
  business_hours: [
    { day: 'Segunda a Sexta', hours: '08:00 – 18:00' },
    { day: 'Sábado', hours: '08:00 – 14:00' },
    { day: 'Domingo', hours: 'Fechado' }
  ]
};

// ---- Funções auxiliares de acesso aos dados (simulam queries) ----

function db_getUsers() {
  return JSON.parse(localStorage.getItem('kc_users') || JSON.stringify(MOCK_USERS));
}
function db_saveUsers(users) {
  localStorage.setItem('kc_users', JSON.stringify(users));
}

function db_getAppointments() {
  return JSON.parse(localStorage.getItem('kc_appointments') || JSON.stringify(MOCK_APPOINTMENTS));
}
function db_saveAppointments(apts) {
  localStorage.setItem('kc_appointments', JSON.stringify(apts));
}

function db_getReviews() {
  return JSON.parse(localStorage.getItem('kc_reviews') || JSON.stringify(MOCK_REVIEWS));
}
function db_saveReviews(reviews) {
  localStorage.setItem('kc_reviews', JSON.stringify(reviews));
}

function db_getServices() {
  return JSON.parse(localStorage.getItem('kc_services') || JSON.stringify(MOCK_SERVICES));
}
function db_saveServices(services) {
  localStorage.setItem('kc_services', JSON.stringify(services));
}

function db_getSchedules() {
  return JSON.parse(localStorage.getItem('kc_schedules') || JSON.stringify(MOCK_SCHEDULES));
}
function db_saveSchedules(schedules) {
  localStorage.setItem('kc_schedules', JSON.stringify(schedules));
}

function db_reset() {
  localStorage.removeItem('kc_users');
  localStorage.removeItem('kc_appointments');
  localStorage.removeItem('kc_reviews');
  localStorage.removeItem('kc_services');
  localStorage.removeItem('kc_schedules');
}

function generateId() {
  return 'id_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
}

// Slot calculation (simulates server RPC get_available_slots)
function parseTime(timeStr) {
  if (!timeStr) return null;
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}
function formatTime(mins) {
  const h = Math.floor(mins / 60).toString().padStart(2, '0');
  const m = (mins % 60).toString().padStart(2, '0');
  return h + ':' + m;
}

function getAvailableSlots(serviceId, attendantId, date) {
  const services = db_getServices();
  const appointments = db_getAppointments();
  const service = services.find(s => s.id === serviceId);
  if (!service) return [];

  const dateObj = new Date(date + 'T00:00:00');
  const dayOfWeek = dateObj.getDay();
  const duration = service.duration_minutes;

  const attendants = attendantId
    ? MOCK_USERS.filter(u => u.id === attendantId && (u.isSystem || u.isMainSystem))
    : MOCK_SERVICE_ATTENDANTS
        .filter(sa => sa.service_id === serviceId)
        .map(sa => MOCK_USERS.find(u => u.id === sa.attendant_id))
        .filter(Boolean);

  const results = [];

  for (const att of attendants) {
    const schedule = db_getSchedules().find(
      s => s.attendant_id === att.id && s.day_of_week === dayOfWeek
    );
    if (!schedule || !schedule.is_available) continue;

    const startMins = parseTime(schedule.start_time);
    const endMins = parseTime(schedule.end_time);

    const blockedApts = appointments.filter(a =>
      a.attendant_id === att.id &&
      a.date === date &&
      (a.status === 'pending' || a.status === 'scheduled' || a.is_ghost)
    );

    const slots = [];
    let cur = startMins;
    while (cur + duration <= endMins) {
      const slotEnd = cur + duration;
      const hasConflict = blockedApts.some(a => {
        const aStart = parseTime(a.time);
        const aDur = (services.find(s => s.id === a.service_id) || { duration_minutes: 60 }).duration_minutes;
        const aEnd = aStart + aDur;
        return cur < aEnd && slotEnd > aStart;
      });
      slots.push({ start: formatTime(cur), end: formatTime(slotEnd), available: !hasConflict });
      cur += duration;
    }

    if (slots.length > 0) {
      results.push({
        attendant_id: att.id,
        attendant_name: att.name,
        attendant_photo: att.photo_url,
        slots
      });
    }
  }

  return results;
}
