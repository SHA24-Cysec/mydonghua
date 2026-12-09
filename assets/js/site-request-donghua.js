(function () {
  'use strict';

  var FORM_SELECTOR = '[data-request-form]';
  const FIELD_LABELS = {
    email: 'Email',
    nama: 'Nama atau Username',
    judul_donghua: 'Judul Donghua',
    season_episode: 'Season atau Episode',
    jenis_request: 'Jenis Request',
    resolusi: 'Resolusi',
    catatan: 'Catatan Tambahan'
  };
  const JENIS_REQUEST = new Set([
    'Judul donghua baru',
    'Season baru dari judul yang sudah ada',
    'Episode lanjutan atau batch berikutnya',
    'Lainnya'
  ]);
  const RESOLUSI = new Set(['360p', '480p', '720p', '1080p', '4K jika tersedia']);
  var MAX_CATATAN = 800;
  var COOLDOWN_MS = 30000;
  var TIMEOUT_MS = 30000;
  var STORAGE_KEY = 'donghuabatch:request-donghua:terakhir';

  var MESSAGES = {
    namaKosong: 'Nama atau username wajib diisi.',
    namaPendek: 'Nama atau username minimal 2 karakter.',
    seasonKosong: 'Season atau episode wajib diisi. Contoh: Season 2 episode 5 sampai 12.',
    jenisKosong: 'Pilih jenis request terlebih dahulu.',
    resolusiKosong: 'Pilih resolusi terlebih dahulu.',
    judulKosong: 'Judul donghua wajib diisi supaya requestnya bisa ditindaklanjuti.',
    judulPendek: 'Judul donghua minimal 2 karakter.',
    catatanPanjang: 'Catatan maksimal ' + MAX_CATATAN + ' karakter.',
    emailKosong: 'Email wajib diisi supaya request kami bisa dibalas.',
    emailFormat: 'Format email belum benar. Contoh: nama@gmail.com.',
    ringkas: 'Lengkapi kolom yang ditandai merah, lalu kirim lagi.'
  };

  var isSending = false;

  function trimText(value) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  }

  function getValue(form, name) {
    var field = form.elements[name];
    if (!field) return '';
    return String(field.value == null ? '' : field.value);
  }

  function getParam(name) {
    try {
      var params = new URLSearchParams(window.location.search);
      return params.get(name) || '';
    } catch (error) {
      return '';
    }
  }

  function prefersReducedMotion() {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (error) {
      return false;
    }
  }

  function showStatus(form, type, title, lines = [], scroll = true) {
    const box = form.querySelector('[data-request-status]');
    delete box.dataset.invalidFields;
    const body = box.querySelector('.request-status-body');
    body.replaceChildren();
    box.className = type ? 'request-status request-status--' + type : 'sr-only';
    box.querySelector('[data-request-announcement]').textContent = type ? [title, ...lines].join(' ') : '';
    if (!type) return;

    const icon = box.querySelector('i');
    icon.className = type === 'success'
      ? 'fa-solid fa-circle-check'
      : type === 'warning'
        ? 'fa-solid fa-circle-info'
        : 'fa-solid fa-triangle-exclamation';

    if (title) {
      var strong = document.createElement('strong');
      strong.textContent = title;
      body.appendChild(strong);
    }

    lines.forEach(function (line) {
      var p = document.createElement('p');
      p.textContent = line;
      body.appendChild(p);
    });

    if (scroll && typeof box.scrollIntoView === 'function') {
      try {
        box.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
      } catch (error) {
        try {
          box.scrollIntoView();
        } catch (error2) {}
      }
    }
  }

  function showFieldSummary(form, names) {
    if (!names.length) {
      showStatus(form, null);
      return;
    }
    showStatus(form, 'error', 'Ada kolom yang belum lengkap.', [
      'Periksa: ' + names.map(name => FIELD_LABELS[name]).join(', ') + '.',
      MESSAGES.ringkas
    ], false);
    form.querySelector('[data-request-status]').dataset.invalidFields = names.join(' ');
  }

  function setFieldError(form, name, message) {
    var field = form.elements[name];
    if (field) {
      if (name === 'email') form.__emailGuard?.clear();
      field.classList.add('is-invalid');
      field.setAttribute('aria-invalid', 'true');
    }
    var box = form.querySelector('[data-request-error="' + name + '"]');
    if (box) {
      if (name === 'email') box.classList.add('form-email-feedback--error');
      box.textContent = message;
      box.hidden = false;
    }
  }

  function clearFieldError(form, name) {
    var field = form.elements[name];
    if (field) {
      field.classList.remove('is-invalid');
      field.removeAttribute('aria-invalid');
    }
    var box = form.querySelector('[data-request-error="' + name + '"]');
    if (box) {
      if (name === 'email') box.classList.remove('form-email-feedback--error');
      box.hidden = true;
      box.textContent = '';
    }
  }

  function fokuskanKolomSalah(form) {
    form.querySelector('[name][aria-invalid="true"]')?.focus();
  }

  function tandaiTerisi(input) {
    input.classList.add('is-prefilled');
    window.setTimeout(function () {
      input.classList.remove('is-prefilled');
    }, 2200);
  }

  function applyPrefill(form) {
    var judul = trimText(getParam('judul')).slice(0, 160);
    var judulInput = form.elements.judul_donghua;

    if (judulInput && judul && !judulInput.value) {
      judulInput.value = judul;
      tandaiTerisi(judulInput);
    }
  }

  function bindCounter(form) {
    var textarea = form.elements.catatan;
    var counter = form.querySelector('[data-request-counter]');
    if (!textarea || !counter) return;

    var update = function () {
      counter.textContent = String(String(textarea.value || '').length);
    };
    textarea.addEventListener('input', update);
    update();
  }

  function bindFieldBehaviour(form) {
    function onEdit(event) {
      const field = event.target;
      if (!Object.hasOwn(FIELD_LABELS, field.name)) return;
      if (field.classList.contains('is-invalid') && (field.name !== 'email' || !form.__emailGuard)) {
        clearFieldError(form, field.name);
      }
      const status = form.querySelector('[data-request-status]');
      const names = status.dataset.invalidFields?.split(' ');
      if (names?.includes(field.name) && !field.classList.contains('is-invalid')) {
        showFieldSummary(form, names.filter(name => name !== field.name));
      }
    }
    form.addEventListener('input', onEdit);
    form.addEventListener('change', onEdit);
  }

  async function validateEmail(form, guard) {
    const field = form.elements.email;
    if (!guard) {
      const message = !trimText(field.value) ? MESSAGES.emailKosong
        : field.validity.typeMismatch ? MESSAGES.emailFormat
        : 'Pemeriksaan email belum tersedia. Muat ulang halaman, lalu coba lagi.';
      setFieldError(form, 'email', message);
      return false;
    }

    let value, valid;
    do {
      value = field.value;
      valid = await guard.validate(true);
    } while (value !== field.value || (!valid && !guard.isInvalid()));
    return valid;
  }

  async function validateForm(form, guard) {
    const emailValid = await validateEmail(form, guard);
    const invalid = emailValid ? [] : ['email'];
    const nama = trimText(getValue(form, 'nama'));
    const judul = trimText(getValue(form, 'judul_donghua'));
    const season = trimText(getValue(form, 'season_episode'));
    const errors = {
      nama: !nama ? MESSAGES.namaKosong : nama.length < 2 ? MESSAGES.namaPendek : '',
      judul_donghua: !judul ? MESSAGES.judulKosong : judul.length < 2 ? MESSAGES.judulPendek : '',
      season_episode: !season && MESSAGES.seasonKosong,
      jenis_request: !JENIS_REQUEST.has(getValue(form, 'jenis_request')) && MESSAGES.jenisKosong,
      resolusi: !RESOLUSI.has(getValue(form, 'resolusi')) && MESSAGES.resolusiKosong,
      catatan: getValue(form, 'catatan').length > MAX_CATATAN && MESSAGES.catatanPanjang
    };
    for (const [name, message] of Object.entries(errors)) {
      if (message) {
        setFieldError(form, name, message);
        invalid.push(name);
      } else {
        clearFieldError(form, name);
      }
    }
    showFieldSummary(form, invalid);
    return !invalid.length;
  }

  function sidikRequest(form) {
    var teks = [
      trimText(getValue(form, 'judul_donghua')),
      trimText(getValue(form, 'email')).toLowerCase(),
      trimText(getValue(form, 'season_episode')),
      trimText(getValue(form, 'jenis_request')),
      trimText(getValue(form, 'resolusi')),
      trimText(getValue(form, 'catatan'))
    ].join('\u0001');

    var hash = 0;
    for (var i = 0; i < teks.length; i += 1) {
      hash = (hash * 31 + teks.charCodeAt(i)) | 0;
    }
    return String(hash);
  }

  function simpanSidik(sidik) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        t: Date.now(),
        s: sidik
      }));
    } catch (error) {}
  }

  function sisaTahan(sidik) {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return 0;

      var data = JSON.parse(raw);
      if (!data || typeof data.t !== 'number') return 0;
      if (data.s !== sidik) return 0;

      var sisa = COOLDOWN_MS - (Date.now() - data.t);
      return sisa > 0 ? Math.ceil(sisa / 1000) : 0;
    } catch (error) {
      return 0;
    }
  }

  function setBusy(form, busy, busyLabel = 'Mengirim request...') {
    var button = form.querySelector('[data-request-submit]') || form.querySelector('button[type="submit"]');
    var label = form.querySelector('[data-request-submit-label]');
    if (button) {
      button.disabled = busy;
      button.setAttribute('aria-busy', busy ? 'true' : 'false');
    }
    if (label) {
      label.textContent = busy ? busyLabel : 'Kirim Request';
    }
  }

  function normalizeValues(form) {
    var judul = form.elements.judul_donghua;
    var nama = form.elements.nama;
    var season = form.elements.season_episode;
    var catatan = form.elements.catatan;

    if (judul) judul.value = trimText(judul.value).slice(0, 160);
    if (nama) nama.value = trimText(nama.value).slice(0, 80);
    if (season) season.value = trimText(season.value).slice(0, 120);
    if (catatan) catatan.value = String(catatan.value || '').trim().slice(0, MAX_CATATAN);
  }

  function handleSuccess(form, judul, sidik) {
    simpanSidik(sidik);
    form.reset();
    for (const name of Object.keys(FIELD_LABELS)) clearFieldError(form, name);
    form.__emailGuard?.clear();
    const counter = form.querySelector('[data-request-counter]');
    if (counter) counter.textContent = '0';

    showStatus(form, 'success', 'Request terkirim. Terima kasih!', [
      'Requestmu sudah masuk antrean dan akan kami baca bergantian.',
      judul ? 'Admin akan menindaklanjuti request "' + judul + '".' : 'Admin akan menindaklanjuti request kamu.',
      'Mohon bersabar ya, setiap request kami baca bergantian.'
    ]);
  }

  function handleFailure(form, payload, httpStatus) {
    var errors = payload && Array.isArray(payload.errors) ? payload.errors : [];
    var lines = [];
    var adaErrorKolom = false;

    errors.forEach(function (item) {
      var field = item && item.field ? String(item.field) : '';
      var message = item && item.message ? String(item.message) : '';

      if (message && Object.hasOwn(FIELD_LABELS, field)) {
        setFieldError(form, field, message);
        adaErrorKolom = true;
        lines.push(FIELD_LABELS[field] + ': ' + message);
        return;
      }

      if (message) lines.push(message);
    });

    if (!lines.length) {
      lines.push(httpStatus === 429
        ? 'Terlalu banyak request dalam waktu singkat. Coba lagi beberapa menit lagi.'
        : 'Server menolak request ini. Coba lagi sebentar lagi atau kirim lewat halaman Kontak.');
    }

    showStatus(form, 'error', 'Request gagal dikirim.', lines, !adaErrorKolom);
    if (adaErrorKolom) fokuskanKolomSalah(form);
  }

  async function submitRequest(form, guard) {
    if (isSending) return;
    isSending = true;
    let timer;
    try {
      setBusy(form, true, 'Memeriksa isian...');
      if (!await validateForm(form, guard)) {
        fokuskanKolomSalah(form);
        return;
      }

      normalizeValues(form);
      const sidik = sidikRequest(form);
      const sisa = sisaTahan(sidik);
      if (sisa > 0) {
        showStatus(form, 'warning', 'Request ini baru saja dikirim.', [
          'Isi request masih sama dengan kiriman sebelumnya. Ubah sedikit isinya atau coba lagi dalam ' + sisa + ' detik.'
        ]);
        return;
      }

      const judul = getValue(form, 'judul_donghua');
      setBusy(form, true);
      const controller = new AbortController();
      timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
      const response = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
        signal: controller.signal
      });
      const payload = await response.json().catch(() => null);
      if (response.ok) handleSuccess(form, judul, sidik);
      else handleFailure(form, payload, response.status);
    } catch (error) {
      const aborted = error.name === 'AbortError';
      showStatus(form, 'error', aborted ? 'Pengiriman terlalu lama.' : 'Request gagal dikirim.', [
        aborted
          ? 'Jaringan terputus saat mengirim. Coba lagi ya.'
          : 'Periksa koneksi internet, lalu kirim ulang requestnya.'
      ]);
    } finally {
      window.clearTimeout(timer);
      isSending = false;
      setBusy(form, false);
    }
  }

  function initForm(form) {
    if (!form || form.__requestForm) return;
    form.__requestForm = true;
    form.noValidate = true;

    const guard = window.SiteEmailGuard?.attach?.(form, { emailOptional: false, bindSubmit: false });
    bindCounter(form);
    bindFieldBehaviour(form);
    applyPrefill(form);

    form.addEventListener('submit', event => {
      event.preventDefault();
      submitRequest(form, guard);
    });
  }

  function init() {
    var forms = document.querySelectorAll(FORM_SELECTOR);
    Array.prototype.forEach.call(forms, function (form) {
      initForm(form);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
